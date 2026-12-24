# Fastest Phone Normalizer

[![make.fun](https://make.fun/badge/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984/cryoras/makefun-phone-normalizer-dec25/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984/cryoras/makefun-phone-normalizer-dec25/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984)

Entry for the make.fun bounty
`u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984` (Node 22,
program/v1): normalize messy international phone numbers to E.164, or
`INVALID`, following the seven steps and the 46-calling-code table in the
competition rules exactly.

## Layout

- `main.ts` - tiny entrypoint: a header comment and one import of
  `main.mjs`, so Node's type stripping only ever sees two lines; the
  rules note this is how the reference entry is kept, and it measurably
  cuts start-up CPU.
- `main.mjs` - the whole program. One pass over the input bytes: digits of
  the number part are collected into a fixed array, noise is skipped, the
  first letter or `#` switches to validating an extension tail
  (`x` / `ext` / `ext.` / `extension` / `#`, any case, 1-6 digits), and at
  each line end the prefix rules (plus, `00`, `011`, trunk-0 rejection,
  ten-digit North American national), the calling-code table, the trunk-0
  drop, and the national-length and leading-digit checks (Italy keeps its
  0, `+1` nationals start 2-9) are applied inline. Answers are written
  into a preallocated output buffer; no per-line strings or regexes.
- `.makefun/owner.json` - wallet claim file.

The program reads the only file in `MAKEFUN_INPUT_DIR` (fallback `/input`)
and writes the matching `.out` file in `MAKEFUN_OUTPUT_DIR` (fallback
`/output`), one answer line per input line.

## Verification

All four public examples from the kit (brief, rules, countries, and the
52,000-line practice test) match the reference outputs byte for byte.
The program was also fuzzed on 277,906 lines against an independent
implementation of the seven steps, with every line matching, and the
46-code table was checked programmatically against the competition
table. Local grade: 4 of 4 cases, 100 of 100 points.
