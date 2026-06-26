const test = require("node:test");
const assert = require("node:assert/strict");

const {
  CLEAN_STYLE_PROPERTIES,
  buildCopySnippet,
  normalizeOptions,
} = require("../src/copy-engine");

test("normalizeOptions applies V1 defaults", () => {
  assert.deepEqual(normalizeOptions({}), {
    mode: "clean",
    includeChildren: true,
    stripClasses: false,
    removeFixedDimensions: false,
  });
});

test("clean copy snippet contains allowlist and skips width and height when requested", () => {
  const snippet = buildCopySnippet({
    mode: "clean",
    includeChildren: true,
    stripClasses: true,
    removeFixedDimensions: true,
  });

  assert.match(snippet, /const mode = "clean"/);
  assert.match(snippet, /class/);
  assert.match(snippet, /removeFixedDimensions/);
  assert.match(snippet, /CLEAN_STYLE_PROPERTIES/);
  assert.ok(CLEAN_STYLE_PROPERTIES.includes("font-size"));
});

test("full copy snippet requests all computed styles", () => {
  const snippet = buildCopySnippet({
    mode: "full",
    includeChildren: false,
    stripClasses: false,
    removeFixedDimensions: false,
  });

  assert.match(snippet, /const mode = "full"/);
  assert.match(snippet, /cloneNode\(includeChildren\)/);
  assert.match(snippet, /Array\.from\(styles\)/);
});
