# GitHub Test Diff Collapser

A small Manifest V3 Chrome extension that automatically collapses
`.test.ts` and `.test.tsx` files on GitHub compare pages and pull request
**Files changed** pages.

## Install locally

1. Open `chrome://extensions` in Chrome.
2. Turn on **Developer mode**.
3. Click **Load unpacked**.
4. Select this repository's folder.

Reload any already-open GitHub diff tab after installing the extension.

The extension requests no optional permissions and only injects its content
script into GitHub compare and pull request pages.

## Test

```sh
npm test
```
