(function initPanel() {
  const status = document.querySelector("#status");
  const preview = document.querySelector("#preview");
  const stripClasses = document.querySelector("#strip-classes");
  const removeFixedDimensions = document.querySelector("#remove-fixed-dimensions");
  const includeChildren = document.querySelector("#include-children");
  const copyClean = document.querySelector("#copy-clean");
  const copyFull = document.querySelector("#copy-full");
  const refreshPreview = document.querySelector("#refresh-preview");

  function setStatus(message, kind) {
    status.textContent = message;
    status.className = kind ? "status " + kind : "status";
  }

  function optionsFor(mode) {
    return {
      mode,
      includeChildren: includeChildren.checked,
      stripClasses: stripClasses.checked,
      removeFixedDimensions: removeFixedDimensions.checked,
    };
  }

  function formatEvalError(error) {
    if (!error) {
      return "DevTools evaluation failed.";
    }

    if (error.isException && error.value) {
      return "JavaScript error: " + error.value;
    }

    if (error.isError && error.code) {
      return "DevTools error: " + error.code;
    }

    if (error.message) {
      return error.message;
    }

    return "DevTools evaluation failed.";
  }

  function evaluateInInspectedWindow(snippet) {
    if (globalThis.browser && browser.devtools && browser.devtools.inspectedWindow) {
      return browser.devtools.inspectedWindow.eval(snippet).then(([result, exceptionInfo]) => {
        if (exceptionInfo) {
          throw new Error(formatEvalError(exceptionInfo));
        }

        return result;
      });
    }

    if (globalThis.chrome && chrome.devtools && chrome.devtools.inspectedWindow) {
      return new Promise((resolve, reject) => {
        chrome.devtools.inspectedWindow.eval(snippet, (result, exceptionInfo) => {
          if (exceptionInfo) {
            reject(new Error(formatEvalError(exceptionInfo)));
            return;
          }

          resolve(result);
        });
      });
    }

    return Promise.reject(new Error("DevTools API is not available."));
  }

  async function generateHtml(mode) {
    const snippet = ElementCopyEngine.buildCopySnippet(optionsFor(mode));
    const result = await evaluateInInspectedWindow(snippet);

    if (!result || result.ok !== true) {
      throw new Error(result && result.error ? result.error : "No HTML was generated.");
    }

    preview.value = result.html;
    return result.html;
  }

  function selectPreviewForManualCopy() {
    preview.focus();
    preview.select();
  }

  async function writeClipboard(html) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(html);
      return true;
    }

    selectPreviewForManualCopy();
    return document.execCommand("copy");
  }

  async function copy(mode) {
    try {
      setStatus("Generating HTML...");
      const html = await generateHtml(mode);

      try {
        const copied = await writeClipboard(html);
        if (copied) {
          setStatus(mode === "full" ? "Copied full HTML." : "Copied clean HTML.", "success");
          return;
        }
      } catch (error) {
        selectPreviewForManualCopy();
        setStatus("Preview generated. Clipboard write failed; copy from the textarea.", "error");
        return;
      }

      selectPreviewForManualCopy();
      setStatus("Preview generated. Copy from the textarea.", "error");
    } catch (error) {
      setStatus(error.message, "error");
    }
  }

  async function refresh() {
    try {
      setStatus("Refreshing preview...");
      await generateHtml("clean");
      setStatus("Preview refreshed.", "success");
    } catch (error) {
      setStatus(error.message, "error");
    }
  }

  copyClean.addEventListener("click", () => copy("clean"));
  copyFull.addEventListener("click", () => copy("full"));
  refreshPreview.addEventListener("click", refresh);
})();
