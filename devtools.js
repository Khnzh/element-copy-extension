(function registerPanel() {
  if (globalThis.browser && browser.devtools && browser.devtools.panels) {
    browser.devtools.panels.create("Element Copy", "", "panel.html").catch(console.error);
    return;
  }

  if (globalThis.chrome && chrome.devtools && chrome.devtools.panels) {
    chrome.devtools.panels.create("Element Copy", "", "panel.html");
  }
})();
