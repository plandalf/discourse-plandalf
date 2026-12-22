import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import MarkdownIt from "markdown-it";
import QUnit from "qunit";
import { markup } from "../javascripts/discourse/lib/rules.js";
import { decorate } from "../javascripts/discourse/lib/render.js";

function parser(ref) {
  const dir = mkdtempSync(join(tmpdir(), "plandalf-"));
  const read = (file) =>
    execFileSync(
      "git",
      ["-C", process.argv[2], "show", ref + ":frontend/" + file],
      { encoding: "utf8" }
    );
  return (async () => {
    try {
      const md = new MarkdownIt();
      for (const parserPart of [md.block, md.inline]) {
        const tags = new Map();
        parserPart.bbcode = {
          ruler: {
            push(name, rule) {
              tags.set(rule.tag, { name, rule });
            },
            getRuleForTag: (tag) => tags.get(tag),
          },
        };
      }
      writeFileSync(
        join(dir, "case.mjs"),
        read("discourse/app/lib/case-converter.js")
      );
      for (const name of ["bbcode-block", "bbcode-inline", "d-wrap"]) {
        const path = join(dir, name + ".js");
        writeFileSync(
          path,
          read("discourse-markdown-it/src/features/" + name + ".js").replace(
            "discourse/lib/case-converter",
            "./case.mjs"
          )
        );
        (await import(path)).setup({
          allowList() {},
          registerOptions() {},
          registerPlugin: (fn) => fn(md),
        });
      }
      return md;
    } finally {
      rmSync(dir, { recursive: true });
    }
  })();
}

for (const ref of ["v2026.11.0", "HEAD"]) {
  QUnit.test("Discourse Markdown " + ref, async (assert) => {
    const md = await parser(ref);
    const host = "school.plandalf.dev";
    const root = document.createElement("div");
    document.body.append(root);
    const post = {
      staff: true,
      version: 1,
      wiki: false,
    };
    const config = { host, mode: "test", who: "staff", edited: true };
    const raw = ["button", "checkout", "timer"]
      .map((kind) =>
        markup(
          {
            kind,
            id: kind === "timer" ? "sale" : "course",
            label: "Join for $249",
          },
          host
        )
      )
      .join("");
    root.innerHTML = md.render(raw);
    const fallback = root.innerHTML;
    assert.ok(
      root.querySelector('a[href="https://school.plandalf.dev/o/course"]')
    );
    decorate(root, { ...post, staff: false }, config);
    assert.strictEqual(root.innerHTML, fallback);
    const remove = decorate(root, post, config);
    console.log(root.innerHTML);
    assert.strictEqual(
      root.querySelector("button").textContent,
      "Join for $249"
    );
    assert.ok(root.querySelector("[data-plandalf-mount]"));
    assert.ok(root.querySelector("[data-plandalf-promo]"));
    assert.strictEqual(
      document.querySelectorAll("script[async],script[src]").length,
      1
    );
    assert.true(document.querySelector("script").async);
    remove();
    assert.strictEqual(root.innerHTML, fallback);
    root.innerHTML = md.render(
      "[wrap=other plandalf-mount=course]\nHello\n[/wrap]"
    );
    assert.ok(root.querySelector("[data-plandalf-mount]"));
    await Promise.resolve();
    assert.notOk(root.querySelector("[data-plandalf-mount]"));
    root.remove();
  });
}
