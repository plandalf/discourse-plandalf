import { frames, markup, slugFrom } from "./rules.js";

const frameNames = {
  modal: "Centred box",
  slideout: "Panel from the side",
  bottom: "Sheet from the bottom",
  fullscreen: "Full screen",
  inline: "In the post",
  bar: "Floating bar",
  banner: "Strip at the top of the page",
};
const slugNames = {
  button: "Checkout link or slug",
  checkout: "Checkout link or slug",
  timer: "Deadline timer slug",
};

export function picker(editor, host) {
  const dialog = document.createElement("dialog");
  dialog.className = "pd-picker";
  dialog.setAttribute("aria-label", "Insert a Plandalf element");
  const form = document.createElement("form");
  dialog.append(form);
  function field(name, choices) {
    const label = document.createElement("label");
    const caption = document.createElement("span");
    caption.textContent = name;
    const input = document.createElement(choices ? "select" : "input");
    for (const [key, text] of Object.entries(choices || {})) {
      input.add(new Option(text, key));
    }
    label.append(caption, input);
    form.append(label);
    return input;
  }
  const kind = field("Element", {
    button: "Buy button: opens the checkout on click",
    checkout: "Checkout: sits in the post",
    timer: "Deadline timer: shows a countdown",
  });
  const id = field("Checkout link or slug");
  id.required = true;
  const label = field("Button text");
  label.value = "Buy now";
  const frame = field("Opens as", {});
  const timer = field("Use a Deadline timer’s price (optional slug)");
  function refresh() {
    for (const input of [label, timer]) {
      input.parentElement.hidden = kind.value !== "button";
    }
    frame.parentElement.hidden = kind.value === "checkout";
    id.previousSibling.textContent = slugNames[kind.value];
    frame.previousSibling.textContent =
      kind.value === "timer" ? "Shows as" : "Opens as";
    hint.hidden = kind.value !== "timer" || host !== "admin.plandalf.dev";
    frame.replaceChildren(
      ...frames[kind.value].map((value) => new Option(frameNames[value], value))
    );
  }
  const hint = document.createElement("p");
  hint.textContent =
    "Deadline timers need your shop’s own address. Change the Plandalf host in the component’s settings first.";
  kind.onchange = refresh;
  refresh();
  const error = document.createElement("p");
  error.setAttribute("role", "alert");
  const insert = document.createElement("button");
  insert.type = "submit";
  insert.textContent = "Insert";
  insert.className = "btn btn-primary";
  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.className = "btn";
  cancel.textContent = "Cancel";
  cancel.onclick = () => dialog.close();
  const actions = document.createElement("div");
  actions.className = "pd-picker-actions";
  actions.append(insert, cancel);
  form.append(hint, error, actions);
  form.onsubmit = (event) => {
    event.preventDefault();
    const button = kind.value === "button";
    const text = markup(
      {
        kind: kind.value,
        id: slugFrom(id.value),
        frame: frame.value,
        label: label.value,
        timer: button ? timer.value.trim() : "",
      },
      host
    );
    if (!text) {
      error.textContent = hint.hidden
        ? "Check the slug. It’s the last part of the link, made of letters, numbers, hyphens and underscores."
        : "";
      return;
    }
    dialog.close();
    editor.addText(text);
  };
  dialog.onclose = () => dialog.remove();
  document.body.append(dialog);
  dialog.showModal();
}
