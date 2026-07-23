const assert = require("node:assert/strict");
const test = require("node:test");

const {
  collapseTestDiffs,
  getFilePath,
  isSupportedRoute,
  isTestFilePath,
} = require("../content.js");

test("matches only TypeScript test filenames", () => {
  for (const path of [
    "src/widget.test.ts",
    "src/widget.test.tsx",
    "test.ts",
    "src/test.tsx",
    "src/WIDGET.TEST.TS",
  ]) {
    assert.equal(isTestFilePath(path), true, path);
  }

  for (const path of [
    "src/widget.ts",
    "src/widget.spec.ts",
    "src/contest.ts",
    "src/widget.test.js",
    "src/widget.test.ts.snap",
  ]) {
    assert.equal(isTestFilePath(path), false, path);
  }
});

test("recognizes compare and pull request files routes", () => {
  assert.equal(isSupportedRoute("/owner/repo/compare/main...branch"), true);
  assert.equal(isSupportedRoute("/owner/repo/pull/123/files"), true);
  assert.equal(isSupportedRoute("/owner/repo/pull/123/files/abc"), true);
  assert.equal(isSupportedRoute("/owner/repo/pull/123"), false);
  assert.equal(isSupportedRoute("/owner/repo/issues/123"), false);
});

test("reads the path from GitHub's diff header", () => {
  const toggle = {
    closest(selector) {
      if (selector === "[data-path]") {
        return {
          getAttribute(name) {
            return name === "data-path" ? "src/widget.test.tsx" : null;
          },
        };
      }
      return null;
    },
  };

  assert.equal(getFilePath(toggle), "src/widget.test.tsx");
});

test("collapses an expanded test diff and leaves other files alone", () => {
  const previousWindow = global.window;
  global.window = { location: { pathname: "/owner/repo/pull/123/files" } };

  function makeToggle(path, expanded) {
    return {
      clicks: 0,
      click() {
        this.clicks += 1;
      },
      closest(selector) {
        if (selector === "[data-path]") {
          return {
            getAttribute(name) {
              return name === "data-path" ? path : null;
            },
          };
        }
        return null;
      },
      getAttribute(name) {
        return name === "aria-expanded" ? expanded : null;
      },
    };
  }

  const testToggle = makeToggle("src/widget.test.ts", "true");
  const sourceToggle = makeToggle("src/widget.ts", "true");
  const alreadyCollapsedToggle = makeToggle("src/view.test.tsx", "false");
  const root = {
    querySelectorAll() {
      return [testToggle, sourceToggle, alreadyCollapsedToggle];
    },
  };

  try {
    assert.equal(collapseTestDiffs(root), 1);
    assert.equal(testToggle.clicks, 1);
    assert.equal(sourceToggle.clicks, 0);
    assert.equal(alreadyCollapsedToggle.clicks, 0);

    // A later mutation must not undo a user's decision by toggling again.
    assert.equal(collapseTestDiffs(root), 0);
    assert.equal(testToggle.clicks, 1);
  } finally {
    global.window = previousWindow;
  }
});
