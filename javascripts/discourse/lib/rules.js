export const frames = {
  button: ["modal", "slideout", "bottom", "fullscreen"],
  checkout: [],
  timer: ["inline", "bar", "banner"],
};

export function validHost(value) {
  const host = value.trim().toLowerCase();
  return host.length <= 253 &&
    /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+plandalf\.dev$/.test(host)
    ? host
    : null;
}

export function publisher(user, who) {
  return Boolean(
    user &&
    (user.admin === true ||
      (who === "staff" && (user.staff === true || user.moderator === true)))
  );
}

// Discourse sends the author's role with each post, but not who edited it last.
export function eligible(post, { who, edited }) {
  return (
    publisher(post, who) &&
    post.wiki === false &&
    (edited === true || post.version === 1)
  );
}

// Sellers often paste the whole checkout link, so take the last part of it.
export function slugFrom(value) {
  return value.trim().split(/[?#]/)[0].replace(/\/+$/, "").split("/").pop();
}

function slug(value) {
  return (
    typeof value === "string" && /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,127}$/.test(value)
  );
}

export function fields({ kind, id, frame, size, timer }, host, mode) {
  if (
    !host ||
    !slug(id) ||
    !Object.hasOwn(frames, kind) ||
    (frame && !frames[kind].includes(frame)) ||
    (timer && !slug(timer)) ||
    (size && !slug(size))
  ) {
    return;
  }
  if (kind === "timer") {
    if (host !== "admin.plandalf.dev") {
      return { promo: id, frame: frame || "inline" };
    }
    return;
  }
  if (mode !== "live" && mode !== "test") {
    return;
  }
  if (kind === "checkout") {
    return { mount: id, mode };
  }
  return {
    present: id,
    mode,
    frame: frame || "modal",
    ...(size && { size }),
    ...(timer && { "apply-promo": timer }),
  };
}

export function markup(options, host) {
  const { kind, id, frame, size, timer } = options;
  const label = options.label?.trim() || "Buy now";
  if (!fields(options, host, "live") || /[\r\n]/.test(label)) {
    return;
  }
  const attributes = Object.entries({ kind, id, frame, size, timer })
    .filter(([, value]) => value)
    .map(([key, value]) => key + "=" + value)
    .join(" ");
  const escaped = label.replace(
    /[&<>[\]\\*_~`]/g,
    (c) => "&#" + c.charCodeAt(0) + ";"
  );
  // What people see in emails, feeds and when the component is off.
  const url = "https://" + host + "/o/" + id;
  const body = {
    button: "[" + escaped + "](" + url + ")",
    checkout: "[Open the checkout](" + url + ")",
    timer:
      "This post has a countdown. Open it on the forum to see the time left.",
  }[kind];
  return "\n\n[wrap=plandalf " + attributes + "]\n" + body + "\n[/wrap]\n\n";
}
