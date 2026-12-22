import { modifier } from "ember-modifier";
import { apiInitializer } from "discourse/lib/api";
import { picker } from "../lib/picker.js";
import { decorate, mount } from "../lib/render.js";
import { fields, publisher, validHost } from "../lib/rules.js";

export default apiInitializer((api) => {
  const host = validHost(settings.plandalf_host);
  const who = settings.publishers;
  const edited = settings.show_in_edited_posts;
  const mode = settings.default_mode;
  if (!host) {
    return;
  }
  api.decorateCookedElement(
    (root, helper) => decorate(root, helper.model, { host, who, edited, mode }),
    { onlyStream: true }
  );
  api.decorateCookedElement((root) => {
    if (root.classList.contains("d-editor-preview")) {
      for (const block of root.querySelectorAll(
        '.d-wrap[data-wrap="plandalf"]'
      )) {
        const name = {
          button: "Buy button",
          checkout: "Checkout",
          timer: "Deadline timer",
        }[block.dataset.kind];
        block.textContent =
          "Plandalf preview • " +
          (name || "Element") +
          " • " +
          (block.dataset.id || "");
      }
    }
  });
  if (publisher(api.getCurrentUser(), who)) {
    api.onToolbarCreate((toolbar) =>
      toolbar.addButton({
        id: "plandalf",
        group: "extras",
        icon: "cart-shopping",
        title: themePrefix("insert_plandalf"),
        perform: (event) => picker(event, host),
      })
    );
  }
  const banner = fields(
    { kind: "timer", id: settings.banner_timer, frame: "inline" },
    host,
    mode
  );
  if (banner) {
    const showTimer = modifier((element) => mount(element, banner, host));
    api.renderInOutlet(
      "before-topic-list",
      <template>
        <div class="pd-banner" {{showTimer}}></div>
      </template>
    );
  }
});
