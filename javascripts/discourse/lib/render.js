import { eligible, fields } from "./rules.js";

const owned = new WeakSet();
let loaded = false;

// Discourse converts arbitrary wrap attributes into data-* attributes.
// Reserve SDK entry points before the SDK scans or observes the document.
const hooks = [
  "present",
  "mount",
  "promo",
  "apply-promo",
  "countdown",
  "referral",
]
  .map((key) => "[data-plandalf-" + key + "]")
  .join(",");
export function scrub(root) {
  function clean(node) {
    if (!owned.has(node)) {
      for (const name of node.getAttributeNames()) {
        if (name.startsWith("data-plandalf-")) {
          node.removeAttribute(name);
        }
      }
    }
  }
  if (root.matches?.(hooks)) {
    clean(root);
  }
  root.querySelectorAll(hooks).forEach(clean);
}

function load(host) {
  if (loaded) {
    return;
  }
  loaded = true;
  scrub(document);
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (node.nodeType === Node.ELEMENT_NODE) {
          scrub(node);
        }
      }
    }
  });
  observer.observe(document, { childList: true, subtree: true });
  const script = document.createElement("script");
  script.async = true;
  script.src = "https://" + host + "/js/plandalf-sdk.js";
  document.head.append(script);
}

// The declarative timer scan discards the countdown's destroy handle.
// Use the same SDK mount directly so a floating bar cannot outlive its topic.
function ownTimer(item, data) {
  if (!data.promo) {
    return;
  }
  let disposed = false;
  let widget;
  item._plandalfPromo = true;
  const show = async () => {
    const sdk = window.plandalf?.getInstance?.();
    if (!sdk?.countdown) {
      return;
    }
    widget = await sdk.countdown(item, data.promo, { frame: data.frame });
    if (disposed) {
      widget.destroy();
    }
  };
  if (window.plandalf?.getInstance) {
    show();
  } else {
    window.addEventListener("plandalf:loaded", show, { once: true });
  }
  return () => {
    disposed = true;
    window.removeEventListener("plandalf:loaded", show);
    widget?.destroy();
  };
}

const timerUsers = new Map();

export function mount(container, data, host, start = load) {
  const item = document.createElement(data.present ? "button" : "div");
  if (data.present) {
    item.type = "button";
    item.className = "btn btn-primary";
    item.textContent = container.textContent.trim() || "Buy now";
  }
  owned.add(item);
  for (const [key, value] of Object.entries(data)) {
    item.setAttribute("data-plandalf-" + key, value);
  }
  const fallback = [...container.childNodes];
  const timer = data.promo || data["apply-promo"];
  if (timer) {
    timerUsers.set(timer, (timerUsers.get(timer) || 0) + 1);
  }
  const disposeTimer = ownTimer(item, data);
  container.replaceChildren(item);
  start(host);
  return () => {
    disposeTimer?.();
    const handle = window.plandalf?.from?.(item);
    const monitor = timer && window.plandalf?.promo?.(timer);
    if (timer) {
      const remaining = timerUsers.get(timer) - 1;
      if (remaining) {
        timerUsers.set(timer, remaining);
      } else {
        timerUsers.delete(timer);
        monitor?.close();
      }
    }
    if (!data.promo && handle !== monitor) {
      handle?.close();
    }
    container.replaceChildren(...fallback);
  };
}

export function decorate(root, post, config, start) {
  scrub(root);
  if (!eligible(post, config)) {
    return;
  }
  const cleanup = [];
  for (const block of root.querySelectorAll(
    ':scope > div.d-wrap[data-wrap="plandalf"]'
  )) {
    const data = fields(block.dataset, config.host, config.mode);
    if (data) {
      cleanup.push(mount(block, data, config.host, start));
    }
  }
  return () => cleanup.forEach((remove) => remove());
}
