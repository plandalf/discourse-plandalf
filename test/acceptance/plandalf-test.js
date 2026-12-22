import { module, test } from "qunit";
import { decorate, mount } from "../../discourse/lib/render.js";
import {
  eligible,
  fields,
  markup,
  slugFrom,
  validHost,
} from "../../discourse/lib/rules.js";

const host = "school.plandalf.dev";
const config = { host, who: "staff", edited: true, mode: "test" };
const staff = {
  staff: true,
  version: 1,
  wiki: false,
};

module("Plandalf", function () {
  test("shop hosts only", function (assert) {
    for (const bad of [
      "https://school.plandalf.dev",
      "-x.plandalf.dev",
      "x.plandalf.dev.evil",
      "x.plandalf.dev:80",
      "x.plandalf.dev/",
      "x@shop.plandalf.dev",
      "plandalf.dev",
    ]) {
      assert.strictEqual(validHost(bad), null);
    }
    assert.strictEqual(validHost(" ADMIN.PLANDALF.DEV "), "admin.plandalf.dev");
  });
  test("slug from a pasted link", function (assert) {
    for (const value of [
      "Course-ZJq",
      " https://school.plandalf.dev/o/Course-ZJq ",
      "https://school.plandalf.dev/o/Course-ZJq/?utm=a/b#x",
    ]) {
      assert.strictEqual(slugFrom(value), "Course-ZJq");
    }
  });
  test("whose posts qualify", function (assert) {
    const admin = { ...staff, admin: true };
    assert.true(eligible(staff, config));
    assert.false(eligible(staff, { ...config, who: "admins" }));
    assert.true(eligible(admin, { ...config, who: "admins" }));
    assert.true(eligible({ ...staff, version: 2 }, config));
    assert.false(
      eligible({ ...staff, version: 2 }, { ...config, edited: false })
    );
    assert.true(eligible(staff, { ...config, edited: false }));
    for (const change of [{ wiki: true }, { wiki: null }, { staff: false }]) {
      assert.false(eligible({ ...staff, ...change }, config));
    }
    assert.false(eligible(undefined, config));
    assert.false(eligible(staff, { ...config, who: "everyone" }));
  });
  test("unsafe attributes", function (assert) {
    const options = { id: "course", kind: "button" };
    for (const key of ["id", "kind", "frame", "size", "timer"]) {
      assert.strictEqual(
        fields({ ...options, [key]: 'x" onclick="alert(1)' }, host, "live"),
        undefined
      );
    }
    assert.strictEqual(
      fields({ kind: "timer", id: "sale" }, "admin.plandalf.dev", "live"),
      undefined
    );
    assert.strictEqual(
      markup({ ...options, label: "ok\n[/wrap]" }, host),
      undefined
    );
    assert.false(
      markup({ ...options, label: "[x](bad)<img>" }, host).includes("[x]")
    );
  });
  test("member content cannot supply SDK hooks", function (assert) {
    const root = document.createElement("div");
    for (const key of [
      "present",
      "mount",
      "promo",
      "apply-promo",
      "referral",
      "countdown",
    ]) {
      const block = document.createElement("div");
      block.className = "d-wrap";
      block.dataset.wrap = "plandalf";
      block.dataset.kind = "button";
      block.dataset.id = "course";
      block.setAttribute("data-plandalf-" + key, "sale");
      block.textContent = "Buy now";
      root.append(block);
    }
    decorate(root, { ...staff, staff: false }, config, () =>
      assert.true(false)
    );
    assert.false(root.innerHTML.includes("data-plandalf-"));
    assert.strictEqual(root.querySelector("button"), null);
    assert.strictEqual(root.firstChild.textContent, "Buy now");
  });
  test("three elements and teardown", function (assert) {
    const root = document.createElement("div");
    for (const kind of ["button", "checkout", "timer"]) {
      const block = document.createElement("div");
      block.className = "d-wrap";
      Object.assign(block.dataset, { kind, wrap: "plandalf", id: "course" });
      block.textContent = "<img> Join";
      root.append(block);
    }
    const before = root.innerHTML;
    const remove = decorate(root, staff, config, () => {});
    assert.strictEqual(
      root.querySelector("button.btn-primary").textContent,
      "<img> Join"
    );
    assert.strictEqual(root.querySelector("img"), null);
    assert.notStrictEqual(
      root.querySelector(
        '[data-plandalf-mount="course"][data-plandalf-mode="test"]'
      ),
      null
    );
    assert.notStrictEqual(
      root.querySelector(
        '[data-plandalf-promo="course"][data-plandalf-frame="inline"]'
      ),
      null
    );
    remove();
    assert.strictEqual(root.innerHTML, before);
  });

  test("late timer cleanup and shared monitor", async function (assert) {
    const previous = window.plandalf;
    let closed = 0;
    let destroyed = 0;
    const sdk = { countdown: async () => ({ destroy: () => destroyed++ }) };
    try {
      window.plandalf = {
        getInstance: () => sdk,
        promo: () => ({ close: () => closed++ }),
      };
      const create = () =>
        mount(
          document.createElement("div"),
          { promo: "sale", frame: "bar" },
          host,
          () => {}
        );
      const first = create();
      const second = create();
      first();
      assert.strictEqual(closed, 0);
      await Promise.resolve();
      assert.strictEqual(destroyed, 1);
      second();
      assert.strictEqual(destroyed, 2);
      assert.strictEqual(closed, 1);
    } finally {
      window.plandalf = previous;
    }
  });
});
