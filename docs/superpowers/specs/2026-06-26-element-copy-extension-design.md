# Element Copy Extension Design

Date: 2026-06-26

## Goal

Build a local Chrome/Chromium DevTools extension that copies the currently selected Elements panel node as HTML with inline styles.

The extension should preserve the two workflows that proved useful in the browser console:

- Full styled copy: clone the selected element, all children, and all computed styles.
- Clean styled copy: clone the selected element and children, but keep only portable, meaningful CSS properties.

The first version is for local unpacked use. Publishing to the Chrome Web Store is out of scope.

## User Workflow

1. Open a page in Chrome or a Chromium-based browser.
2. Open DevTools.
3. Select an element in the Elements panel.
4. Open the extension's DevTools panel.
5. Click either Copy Full or Copy Clean.
6. Paste the generated HTML wherever needed.

The panel should also show a preview of the generated HTML so the user can inspect it before or after copying.

## Architecture

The extension will use Manifest V3 and a DevTools panel.

Files:

- `manifest.json`: declares the extension, DevTools page, and minimal permissions.
- `devtools.html`: loads the DevTools registration script.
- `devtools.js`: registers the panel with `chrome.devtools.panels.create`.
- `panel.html`: defines the panel UI.
- `panel.css`: styles the panel UI.
- `panel.js`: handles button clicks, options, preview rendering, clipboard writes, and status messages.
- `copy-engine.js`: builds the JavaScript snippets evaluated against the inspected page.

The panel will use `chrome.devtools.inspectedWindow.eval` to run copy logic in the inspected page context. The selected element will be addressed as `$0`, matching the DevTools console behavior.

## Copy Modes

### Full Styled Copy

Full mode clones `$0` with `cloneNode(true)`, walks the original and cloned trees in parallel, reads `getComputedStyle(source)` for every element, and writes every computed CSS property to the clone's inline `style`.

This mode intentionally produces large HTML. It exists for maximum visual fidelity when portability and size are secondary.

### Clean Styled Copy

Clean mode clones `$0` with `cloneNode(true)`, walks the original and cloned trees in parallel, and writes only an allowlist of useful properties.

Initial allowlist:

- Layout: `display`, `flex`, `flex-direction`, `flex-grow`, `flex-shrink`, `align-items`, `justify-content`, `gap`, `box-sizing`
- Sizing: `width`, `min-width`, `max-width`, `height`, `min-height`, `max-height`
- Spacing: `padding`, `margin`
- Visuals: `background`, `background-color`, `border`, `border-radius`, `box-shadow`, `color`, `opacity`
- Typography: `font-family`, `font-size`, `font-weight`, `font-style`, `line-height`, `text-align`, `white-space`

Clean mode should be the default recommendation in the UI because it usually produces more reusable markup.

## Options

V1 will include these options:

- Strip classes: removes `class` attributes from the cloned tree.
- Remove fixed dimensions: omits `width` and `height` while preserving min/max sizing properties.
- Include children: enabled by default. If disabled, copy only the selected node without descendants.

## User Interface

The panel should be compact and utilitarian:

- Header with the extension name: Element Copy.
- Primary buttons: Copy Clean, Copy Full.
- Secondary button: Refresh Preview.
- Checkboxes for options.
- Read-only textarea containing generated HTML.
- Status line for success and error states.

The first screen should be the working tool, not a landing page or explainer.

## Data Flow

1. User clicks a copy or preview button.
2. `panel.js` builds a mode/options payload.
3. `panel.js` asks `copy-engine.js` for an evaluation snippet.
4. The snippet runs in the inspected page through `chrome.devtools.inspectedWindow.eval`.
5. The snippet returns generated HTML as a string.
6. `panel.js` writes the string to the preview textarea.
7. For copy actions, `panel.js` writes the same string to the clipboard.

Clipboard writes should use the panel page's `navigator.clipboard.writeText` when available. If it fails, the panel should select the preview text and show a clear manual-copy fallback status.

## Error Handling

The extension should handle:

- No selected element: show "Select an element in the Elements panel first."
- Selected object is not an element: show "Selected target is not an HTML element."
- Eval failure: show the DevTools eval error message when available.
- Clipboard failure: keep the preview populated and instruct the user to copy from the textarea.

Errors should not clear the previous preview unless the new operation successfully produced no output.

## Non-Goals

V1 will not:

- Copy pseudo-elements such as `::before` and `::after`.
- Copy canvas pixels or iframe contents.
- Recreate JavaScript behavior, event listeners, animations, or page state.
- Publish to any extension store.
- Inject a page overlay picker.
- Add a right-click context menu.
- Convert copied styles to Tailwind, CSS modules, or React components.

These can be considered after the DevTools panel is working.

## Testing

Manual verification is sufficient for V1:

- Load the unpacked extension through `chrome://extensions`.
- Open DevTools on a local or public page.
- Select a simple element and verify Copy Clean returns compact inline HTML.
- Select a nested element and verify children are copied with styles.
- Verify Copy Full returns significantly more CSS than Copy Clean.
- Verify Strip classes removes class attributes.
- Verify Remove fixed dimensions omits `width` and `height`.
- Verify no selected element shows a clear error.

If implementation introduces pure helper functions for style serialization, those helpers should have small automated tests.

## Implementation Notes

The extension name is Element Copy.

The exact clean-style allowlist may be adjusted after trying it on real examples, but the V1 behavior must remain allowlist-based.
