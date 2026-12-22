import { registerHooks } from "node:module";
import { JSDOM } from "jsdom";
import QUnit from "qunit";

const dom = new JSDOM();
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.Node = dom.window.Node;
globalThis.MutationObserver = dom.window.MutationObserver;

// Match the module paths Discourse assigns to a theme's test files.
registerHooks({
  resolve(specifier, context, next) {
    return next(
      specifier.replace("../../discourse/", "../../javascripts/discourse/"),
      context
    );
  },
});
QUnit.on("testEnd", ({ name, status, errors }) =>
  console.log(status, name, errors)
);
QUnit.on("runEnd", ({ testCounts }) => {
  console.log(testCounts);
  process.exitCode = testCounts.failed ? 1 : 0;
});
await import("../test/acceptance/plandalf-test.js");
if (process.argv[2]) {
  await import("./markdown.mjs");
}
QUnit.start();
