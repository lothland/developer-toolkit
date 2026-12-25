# LOTHLAND Developer Toolkit

**Free, open-source offline developer tools for your browser.**

Format and validate JSON, inspect CSV exports, encode or decode Base64 and URL components, calculate SHA-256 checksums, and run a lightweight release preflight without uploading your data to an online service.

[Download the latest stable release (v0.1.0)](https://github.com/lothland/developer-toolkit/releases/tag/v0.1.0) · [QA report](QA.md) · [MIT License](LICENSE)

No accounts, telemetry, runtime dependencies or external API calls in the application.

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

## Common developer tasks

- **Format a JSON API response:** choose JSON Studio, paste a response, validate syntax, and format with two or four spaces. Minify when you need compact JSON. Numeric spellings and duplicate keys are preserved.
- **Check a CSV export before importing it:** choose the comma, semicolon or tab delimiter. Review row-width mismatches, potentially missing headers and formula-like entries. The inspector does not execute spreadsheet formulas.
- **Decode a Base64 or URL-encoded value:** use Codec Lab to convert UTF-8 text or test percent encoding. Invalid input produces an error rather than silently replacing characters.
- **Verify a downloaded file:** choose Integrity Check, select the local file (up to 32 MiB) and compare the SHA-256 digest against the publisher's expected checksum.
- **Review text before a public release:** paste a small text sample in Release Preflight to identify potential sensitive patterns or conflict markers. Findings are heuristic and report locations without displaying the matching values.

The tools run locally after extraction. For confidential material, understand the application, browser extension and operating-system limitations below.

## Developer guides

- [Why your JSON formatter might silently change your data](docs/json-number-precision.md): reproducible JavaScript number precision example and a token-preserving approach.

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
