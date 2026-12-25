# Why your JSON formatter might silently change your data

Formatting JSON is often treated as a purely visual operation: add indentation, remove whitespace, and keep the same data. A common JavaScript shortcut can do something different. If a formatter parses the input into JavaScript values and then serializes it again, a large numeric identifier can change before it reaches the output.

## 1. Reproduce the problem

Open a JavaScript console or run this in Node.js using this synthetic example:

```js
const raw = '{"orderId":9007199254740993,"amount":1.00,"sample":1e+4}';

console.log(JSON.stringify(JSON.parse(raw), null, 2));
```

Actual output:

```json
{
  "orderId": 9007199254740992,
  "amount": 1,
  "sample": 10000
}
```

Notice the last digit of the order ID. The original value ends in **3**, but the reformatted result ends in **2**. The other two values retain their mathematical value but lose their original spelling.

## 2. Why it happens

JavaScript's ordinary Number type has finite precision. Its largest safe integer is 9,007,199,254,740,991 (2^53 - 1). Beyond the safe integer range, distinct integer inputs can round to the same Number value. JSON syntax can represent the larger integer, but that does not mean every JSON consumer can represent it exactly.

The rounding occurs when JSON.parse converts the number to a JavaScript value. JSON.stringify cannot recover the original numeric text after that conversion.

References: [ECMAScript Number.MAX_SAFE_INTEGER](https://tc39.es/ecma262/2025/multipage/numbers-and-dates.html#sec-number.max_safe_integer) and [RFC 8259, section 6](https://www.rfc-editor.org/rfc/rfc8259.html#section-6).

## 3. Preserve the original tokens when only formatting

When the goal is formatting rather than object conversion, a useful approach is to validate the JSON syntax, then edit just the insignificant whitespace outside strings. The LOTHLAND Developer Toolkit v0.1.0 implements this approach in JSON Studio: it checks syntax and formats the original text rather than serializing the parsed Number values.

Using the exact same input, the released formatter produces:

```json
{
  "orderId": 9007199254740993,
  "amount": 1.00,
  "sample": 1e+4
}
```

All three numeric tokens retain their original spelling. The minify operation also returns the original compact input unchanged.

You can reproduce this with the public release: [LOTHLAND Developer Toolkit v0.1.0](https://github.com/lothland/developer-toolkit/releases/tag/v0.1.0). The download contains the local, MIT-licensed browser toolkit and its tests.

## 4. Choose the right representation for an API

A formatting tool cannot fix an API consumer that has already rounded a value. If an identifier must remain exact across systems, and you control the API contract, one common option is to represent opaque identifiers as strings:

```json
{
  "orderId": "9007199254740993"
}
```

The application should not arbitrarily change existing API types. For genuine large integers or exact decimal arithmetic, choose a suitable lossless parser or numerical representation and agree on an interoperable contract.

## 5. Verification and limits

The output above was reproduced against the stable release's actual JavaScript code, with the release ZIP checksum verified. The release's core unit tests and the earlier RC1 cross-browser run are documented in its QA report. The latter tested the same application JavaScript and CSS, not the separately packaged stable ZIP.

The formatter preserves numeric text; it is not a schema validator, arbitrary-precision calculator or guarantee that subsequent consumers will retain exact values.

[Source code and documentation](https://github.com/lothland/developer-toolkit) · [QA evidence](https://github.com/lothland/developer-toolkit/actions/runs/51808573495)

*Editorial disclosure: This article was prepared with AI assistance. The examples were executed and checked against the release before publication.*
