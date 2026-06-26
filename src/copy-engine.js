(function initCopyEngine(globalScope) {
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
    const value = options || {};

    return {
      mode: value.mode === "full" ? "full" : "clean",
      includeChildren: value.includeChildren !== false,
      stripClasses: value.stripClasses === true,
      removeFixedDimensions: value.removeFixedDimensions === true,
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

  const api = {
    CLEAN_STYLE_PROPERTIES,
    buildCopySnippet,
    normalizeOptions,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }

  globalScope.ElementCopyEngine = api;
})(typeof globalThis !== "undefined" ? globalThis : window);
