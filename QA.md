# Verification — 0.1.0

## Cross-browser evidence (RC1)

[GitHub Actions run #2](https://github.com/lothland/developer-toolkit/actions/runs/51808573495)
verified the published RC1 ZIP (SHA-256
`e8a44e3e1cb7f4e72095643f9578bd16bb736975c6d655e82835c02dd0a13d6c`).

- Chromium, Firefox and Playwright WebKit: all three Linux jobs passed.
- 201/201 browser assertions: 153 loopback checks across desktop 1360px and
  narrow 390px/320px viewports, plus 48 desktop direct-file checks.
- 48/48 core unit tests passed on each runner; the exact RC1 ZIP checksum matched on all three runners.
- Covered all five utilities, malformed inputs, Unicode, text and file hashing,
  redaction, clearing, clipboard behavior/fallback, layout, application requests,
  runtime exceptions and fresh-context browser storage.

## Stable artifact

The JavaScript, stylesheet, license and core tests are byte-for-byte unchanged
from RC1. The stable HTML changes only the visible release label; README,
changelog, QA notes and package description were refreshed. The manual RC1
QA workflow and corrected cross-browser harness are included for reproducibility.
The workflow still checks the original RC1 artifact.

The stable package is separately checked with the 48 core unit tests, syntax
checks, source-equivalence comparison and its own ZIP checksum. The linked
cross-browser run checked RC1, not the newly labeled stable ZIP.

## Limitations

Linux engine checks and emulated viewport coverage do not constitute physical
mobile-device, Safari, accessibility, performance or security certification.
Release Preflight is heuristic, not a comprehensive secret scanner.
No hosted deployment or npm publication is part of this release.
