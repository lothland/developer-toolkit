# LOTHLAND Developer Toolkit

**A local-first workspace for everyday developer checks.**  
Version 0.1.0 · no accounts, telemetry, runtime dependencies or external API calls.

## Start

Extract the ZIP, open a terminal in the extracted folder and start a loopback-only local web server:

```bash
python3 -m http.server 8765 --bind 127.0.0.1
```

Open http://127.0.0.1:8765/ on the same computer. Stop the server with Ctrl+C. The browser-side application does not send input text or selected files to the server. Internet access is not required once the assets are present. Alternatively, open `index.html` directly in a desktop browser that permits local scripts and Web Crypto on file URLs.

| Utility | What it does |
| --- | --- |
| JSON Studio | Syntax validation, 2/4-space formatting and minification without reserializing numeric or string tokens. |
| CSV Inspector | Comma, semicolon and tab delimiters; quoted fields, header quality, row-width mismatch counts and formula-like cell warnings. |
| Codec Lab | UTF-8 Base64 and URI component encoding/decoding with strict invalid-input handling. |
| Integrity Check | SHA-256 for UTF-8 text or a local file, using the browser's Web Crypto API. |
| Release Preflight | Heuristic checks for potential secrets, private configuration references and merge markers. Outputs rule names and line numbers without echoing matches. |

## Safety and limitations

- No sign-in, analytics, cookies, local/session storage or external application requests in this source.
- Text operations accept up to 1,000,000 characters; file hashing is limited to 32 MiB. CSV inspection is limited to 20,000 rows and 1,000 columns. CSV previews show up to six rows, twenty columns, and 300 characters per cell.
- JSON formatting preserves duplicate keys and number lexemes; it does not validate schemas or semantics. Pretty formatting caps nesting at 200 and output size at 5,000,000 characters.
- CSV inspection never executes formulas; a warning can be a benign negative number. It assumes the first row is the header.
- Base64 is encoding, not encryption. Release Preflight is neither an antivirus program nor a comprehensive secret scanner. Always inspect an entire repository and its history, dependencies, data, licenses, and test results before release.
- Input is processed in page memory. Selecting Copy writes the result to your clipboard. Browser extensions and the operating system are outside the application's control.
- This standalone toolkit is provided under the [MIT License](LICENSE). This license does not extend to other LOTHLAND products or services.

## Tests

With Node.js 20 or later:

```bash
npm test
```

The unit tests use Node's built-in test runner. No package installation is needed. An optional real-browser smoke harness is in `tests/browser-smoke.cjs`; to run it, make Playwright and a Chromium browser available separately, then run `npm run test:browser` (`CHROMIUM_PATH` can point to a local Chromium executable).

See [QA.md](QA.md) and the [cross-browser QA run](https://github.com/lothland/developer-toolkit/actions/runs/51808573495) for the evidence and limitations. This release preserves the tested RC1 application code.

## Project information

[LOTHLAND](https://lothland.com) · [Support](https://support.lothland.com)
