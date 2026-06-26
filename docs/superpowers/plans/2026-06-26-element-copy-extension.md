# Element Copy Extension Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a loadable Firefox/Chromium DevTools extension that copies the currently selected Inspector/Elements node as full or clean inline-styled HTML.

**Architecture:** The extension is a small WebExtension DevTools panel. `manifest.json` registers `devtools.html`, `devtools.js` registers the panel, `panel.js` drives the UI and clipboard, and `copy-engine.js` generates the inspected-page JavaScript snippets. Pure snippet generation is covered by Node's built-in test runner.

**Tech Stack:** WebExtension Manifest V3, Firefox/Chromium DevTools APIs, plain HTML/CSS/JavaScript, Node `node:test`.

---

### Task 1: Testable Copy Engine

**Files:**
- Create: `src/copy-engine.js`
- Create: `test/copy-engine.test.js`
- Create: `package.json`

- [ ] **Step 1: Write failing copy-engine tests**

Create `test/copy-engine.test.js`:

```js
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
```

- [ ] **Step 2: Run tests and verify failure**

Run:

```bash
npm test
```

Expected: FAIL because `package.json` and `src/copy-engine.js` do not exist yet.

- [ ] **Step 3: Implement package and copy engine**

Create `package.json`:

```json
{
  "name": "element-copy-extension",
  "version": "0.1.0",
  "private": true,
  "description": "DevTools extension for copying selected elements with inline styles.",
  "scripts": {
    "test": "node --test"
  },
  "devDependencies": {}
}
```

Create `src/copy-engine.js`:

```js
const CLEAN_STYLE_PROPERTIES = [
  "display",
  "flex",
  "flex-direction",
  "flex-grow",
  "flex-shrink",
  "align-items",
  "justify-content",
  "gap",
  "box-sizing",
  "width",
  "min-width",
  "max-width",
  "height",
  "min-height",
  "max-height",
  "padding",
  "margin",
  "background",
  "background-color",
  "border",
  "border-radius",
  "box-shadow",
  "color",
  "opacity",
  "font-family",
  "font-size",
  "font-weight",
  "font-style",
  "line-height",
  "text-align",
  "white-space",
];

function normalizeOptions(options) {
  return {
    mode: options.mode === "full" ? "full" : "clean",
    includeChildren: options.includeChildren !== false,
    stripClasses: options.stripClasses === true,
    removeFixedDimensions: options.removeFixedDimensions === true,
  };
}

function buildCopySnippet(options) {
  const normalized = normalizeOptions(options);

  return `(() => {
    const mode = ${JSON.stringify(normalized.mode)};
    const includeChildren = ${JSON.stringify(normalized.includeChildren)};
    const stripClasses = ${JSON.stringify(normalized.stripClasses)};
    const removeFixedDimensions = ${JSON.stringify(normalized.removeFixedDimensions)};
    const CLEAN_STYLE_PROPERTIES = ${JSON.stringify(CLEAN_STYLE_PROPERTIES)};
    const root = $0;

    if (!root) {
      return { ok: false, error: "Select an element in the Elements panel first." };
    }

    if (!(root instanceof Element)) {
      return { ok: false, error: "Selected target is not an HTML element." };
    }

    const clone = root.cloneNode(includeChildren);

    function selectedProperties() {
      if (!removeFixedDimensions) {
        return CLEAN_STYLE_PROPERTIES;
      }

      return CLEAN_STYLE_PROPERTIES.filter((property) => property !== "width" && property !== "height");
    }

    function cleanStyleValue(value) {
      return String(value || "").replace(/\\s+/g, " ").trim();
    }

    function styleText(source) {
      const styles = getComputedStyle(source);
      const properties = mode === "full" ? Array.from(styles) : selectedProperties();

      return properties
        .map((property) => {
          const value = cleanStyleValue(styles.getPropertyValue(property));
          return value ? property + ": " + value + ";" : "";
        })
        .filter(Boolean)
        .join(" ");
    }

    function apply(source, target) {
      target.setAttribute("style", styleText(source));

      if (stripClasses) {
        target.removeAttribute("class");
      }

      if (!includeChildren) {
        return;
      }

      Array.from(source.children).forEach((child, index) => {
        if (target.children[index]) {
          apply(child, target.children[index]);
        }
      });
    }

    apply(root, clone);
    return { ok: true, html: clone.outerHTML };
  })();`;
}

if (typeof module !== "undefined") {
  module.exports = {
    CLEAN_STYLE_PROPERTIES,
    buildCopySnippet,
    normalizeOptions,
  };
}
```

- [ ] **Step 4: Run tests and verify pass**

Run:

```bash
npm test
```

Expected: PASS.

### Task 2: DevTools Extension Shell

**Files:**
- Create: `manifest.json`
- Create: `devtools.html`
- Create: `devtools.js`
- Create: `panel.html`
- Create: `panel.css`
- Create: `panel.js`
- Modify: `src/copy-engine.js`

- [ ] **Step 1: Create the manifest and DevTools registration**

Create `manifest.json`:

```json
{
  "manifest_version": 3,
  "name": "Element Copy",
  "version": "0.1.0",
  "description": "Copy the selected DevTools element as inline-styled HTML.",
  "devtools_page": "devtools.html",
  "browser_specific_settings": {
    "gecko": {
      "id": "element-copy@khnzh.local",
      "strict_min_version": "109.0"
    }
  }
}
```

Create `devtools.html`:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <script src="devtools.js"></script>
  </head>
  <body></body>
</html>
```

Create `devtools.js`:

```js
chrome.devtools.panels.create("Element Copy", "", "panel.html");
```

- [ ] **Step 2: Create the panel UI**

Create `panel.html`:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Element Copy</title>
    <link rel="stylesheet" href="panel.css">
  </head>
  <body>
    <main class="panel">
      <header class="header">
        <h1>Element Copy</h1>
        <p id="status" class="status">Select an element, then copy.</p>
      </header>

      <section class="actions" aria-label="Copy actions">
        <button id="copy-clean" class="primary" type="button">Copy Clean</button>
        <button id="copy-full" type="button">Copy Full</button>
        <button id="refresh-preview" type="button">Refresh Preview</button>
      </section>

      <section class="options" aria-label="Copy options">
        <label><input id="strip-classes" type="checkbox"> Strip classes</label>
        <label><input id="remove-fixed-dimensions" type="checkbox"> Remove fixed width/height</label>
        <label><input id="include-children" type="checkbox" checked> Include children</label>
      </section>

      <textarea id="preview" readonly spellcheck="false" aria-label="Generated HTML preview"></textarea>
    </main>

    <script src="src/copy-engine.js"></script>
    <script src="panel.js"></script>
  </body>
</html>
```

Create `panel.css` with compact DevTools-style layout.

- [ ] **Step 3: Create panel behavior**

Create `panel.js` to read options, call `chrome.devtools.inspectedWindow.eval(buildCopySnippet(options))`, populate the textarea, and write copied HTML with `navigator.clipboard.writeText`.

- [ ] **Step 4: Validate extension files**

Run:

```bash
node -e 'JSON.parse(require("fs").readFileSync("manifest.json", "utf8")); console.log("manifest ok")'
npm test
```

Expected: `manifest ok` and PASS.

### Task 3: Browser Smoke Instructions and Commit

**Files:**
- Create: `README.md`
- Create: `.gitignore`

- [ ] **Step 1: Add README with Firefox load steps**

Create `README.md` with the `about:debugging#/runtime/this-firefox` temporary add-on flow and basic usage.

- [ ] **Step 2: Ignore local clutter**

Create `.gitignore`:

```gitignore
.DS_Store
node_modules/
```

- [ ] **Step 3: Run verification**

Run:

```bash
npm test
node -e 'JSON.parse(require("fs").readFileSync("manifest.json", "utf8")); console.log("manifest ok")'
git status --short
```

Expected: tests pass, manifest parses, and only intentional project files are untracked or modified.

- [ ] **Step 4: Commit and push**

Run:

```bash
git add .
git commit -m "Build DevTools element copy extension"
git push
```

Expected: commit succeeds and pushes to `origin/main`.
