(() => {
  "use strict";

  const TOGGLE_SELECTOR = 'button[aria-label="Toggle diff contents"]';
  const TEST_FILE_PATTERN = /(?:^|\/)(?:[^/]+\.)?test\.tsx?$/i;
  const processedToggles = new WeakSet();

  function isSupportedRoute(pathname) {
    return (
      /^\/[^/]+\/[^/]+\/compare(?:\/|$)/.test(pathname) ||
      /^\/[^/]+\/[^/]+\/pull\/[^/]+\/files(?:\/|$)/.test(pathname)
    );
  }

  function isTestFilePath(path) {
    return typeof path === "string" && TEST_FILE_PATTERN.test(path);
  }

  function getFilePath(toggle) {
    const header = toggle.closest("[data-path]");
    const headerPath = header?.getAttribute("data-path");
    if (headerPath) return headerPath;

    const file = toggle.closest("[data-tagsearch-path]");
    const filePath = file?.getAttribute("data-tagsearch-path");
    if (filePath) return filePath;

    const fileContainer = toggle.closest(".js-file, copilot-diff-entry");
    const pathElement = fileContainer?.querySelector(
      "[data-path], [data-tagsearch-path]",
    );

    return (
      pathElement?.getAttribute("data-path") ||
      pathElement?.getAttribute("data-tagsearch-path") ||
      null
    );
  }

  function collapseTestDiffs(root = document) {
    if (!isSupportedRoute(window.location.pathname)) return 0;

    let collapsedCount = 0;

    for (const toggle of root.querySelectorAll(TOGGLE_SELECTOR)) {
      if (processedToggles.has(toggle)) continue;

      const filePath = getFilePath(toggle);
      const expanded = toggle.getAttribute("aria-expanded");

      // GitHub can insert the button before hydrating its path/state. Leave it
      // eligible for a later MutationObserver pass until both are available.
      if (!filePath || (expanded !== "true" && expanded !== "false")) continue;
      if (!isTestFilePath(filePath)) continue;

      processedToggles.add(toggle);

      if (expanded === "true") {
        toggle.click();
        collapsedCount += 1;
      }
    }

    return collapsedCount;
  }

  function start() {
    let scanScheduled = false;

    const scheduleScan = () => {
      if (scanScheduled) return;
      scanScheduled = true;

      queueMicrotask(() => {
        scanScheduled = false;
        collapseTestDiffs();
      });
    };

    collapseTestDiffs();

    const observer = new MutationObserver(scheduleScan);
    observer.observe(document.documentElement, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["aria-expanded", "data-path", "data-tagsearch-path"],
    });

    // GitHub uses Turbo navigation, so a new compare/files page may appear
    // without a traditional full-page load.
    document.addEventListener("turbo:load", scheduleScan);
    document.addEventListener("turbo:render", scheduleScan);
    document.addEventListener("pjax:end", scheduleScan);
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      collapseTestDiffs,
      getFilePath,
      isSupportedRoute,
      isTestFilePath,
    };
  }

  if (typeof document !== "undefined" && typeof window !== "undefined") {
    start();
  }
})();
