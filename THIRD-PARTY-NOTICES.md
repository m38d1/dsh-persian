# Third-party notices

## dsh-fa-bidi

The per-block direction engine in `lib/client.js` (the `decide` heuristic, the
code/comment isolation pass, the scope selectors and the bidi stylesheet) is
derived from **dsh-fa-bidi** 1.3.0.

> MIT License — Copyright (c) 2026 Ali L Firozjaei

## dsh-persian-font

The Persian font pipeline in `lib/index.js` and `lib/client.js` (the
`DSH Persian Text` alias, `local()` source generation, installed-font probing
and the Settings row) is derived from **dsh-persian-font** 2.1.1.

> MIT License — Copyright (c) 2026 Ali L Firozjaei

Both plugins are MIT-licensed; the full MIT text is reproduced in
[`LICENSE`](LICENSE), which carries both copyright lines. The changes here are:
the two plugins are combined into a single Loader row, a single client module
and a single stylesheet; the Settings row is renamed to the combined
namespace; and the list marker for RTL ordered lists is set to `persian`.

## Fonts

This package does **not** distribute font software. At runtime it references
whichever font families are already installed on the machine through CSS
`local()` sources. `icon.svg` is an original drawing, not derived from a font.
