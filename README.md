# Element Copy

Element Copy is a local DevTools extension for copying the currently selected Inspector or Elements node as inline-styled HTML.

It has two copy modes:

- Copy Clean: copies the selected element and children with a curated set of useful inline styles.
- Copy Full: copies the selected element and children with every computed style.

## Firefox

1. Open Firefox.
2. Go to `about:debugging#/runtime/this-firefox`.
3. Click `Load Temporary Add-on...`.
4. Select this file:

   ```text
   /Users/robi/element-copy-extension/manifest.json
   ```

5. Open or reload the page you want to inspect.
6. Open DevTools.
7. Select an element in the Inspector.
8. Open the `Element Copy` DevTools panel.
9. Click `Copy Clean` or `Copy Full`.

Temporary add-ons are removed when Firefox restarts. Load `manifest.json` again after restart.

## Chrome and Chromium

1. Open `chrome://extensions`.
2. Enable `Developer mode`.
3. Click `Load unpacked`.
4. Select this folder:

   ```text
   /Users/robi/element-copy-extension
   ```

5. Open DevTools, select an element in the Elements panel, then use the `Element Copy` panel.

## Options

- Strip classes: removes `class` attributes from the copied HTML.
- Remove fixed width/height: omits `width` and `height` from clean/full inline styles.
- Include children: copies descendants when enabled.

## Development

Run the test suite:

```bash
npm test
```

Validate the manifest:

```bash
node -e 'JSON.parse(require("fs").readFileSync("manifest.json", "utf8")); console.log("manifest ok")'
```
