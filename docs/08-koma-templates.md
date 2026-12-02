# .koma templates

Start with the [runnable Shrine counter](../README.md#run-the-koma-counter).
For keyed lists, use a stable identifier even when displayed names are identical.
The [Shrine roster](../examples/koma-shrine/komas/roster.koma) allocates an ID on insertion and uses it for rendering, moving and deleting entries.

| template | becomes |
|---|---|
| `@koma name` | `task name_koma(k: Koma)`; one file can hold several |
| `@hold int\|word\|bool\|words name = init` | `pilot mut name = hold_*(k, "name", init)` |
| `@gift int\|word\|bool name = fallback` | `pilot name = gifted_*(k, "name", fallback)` |
| `@cue name { ... }` (one line or a block ending in a lone `}`) | `if cued(k, "name") { ... }` |
| `stir name = expr` inside `@cue` / `@code` | `name = stir_*(k, "name", expr)` |
| `@code stmt`, `@code { ... }` | FREAK, as written |
| `@title expr`, `@use path::{...}` | `stage_title`, a `use` line |
| `@if cond {` / `} @else if cond {` / `} @else {` / `}` | `if` / `else` |
| `@each x in list {` ... `}` | `for each` |
| `{expr}` / `{!expr}` / `\{` | `ink` (int and bool holds are turned into words) / `ink_raw` / a brace |
| `attr="a {x}"`, `?disabled="{cond}"` | `attr(...)`; the attribute only when `cond` |
| `@click="cue"` (also dblclick input change submit keydown focus blur), `@keydown:Enter="cue"` | `cue`, `cue_key` |
| `@bind="draft"`, `@check="done"`, `@key="{id}"`, `@travel="/p/{id}"` | `bind`, `bind_check`, `key`, `travel_link` |
| `<koma:badge count="{n}" @key="{id}"/>` | `panel` + `gift_*` (typed from badge's `@gift`s) + `shut` |

Whitespace-only text with a line break goes away (like Blazor). Press with
`press_dir("komas", "src/komas.fk")`, which writes one module with every
koma plus `press_stage(k) -> bool`, a ready-made stage:

```fk
task stage(k: Koma) -> void { if not press_stage(k) { my_komas(k) } }

task main() {
    if process::env("KS_PRESS") == "1" { press_dir("komas", "src/komas.fk")  give back }
    ...
}
```

`KS_PRESS=1 freak run` re-presses, `press_errors()` lists `file:line`
problems. `examples/koma-shrine` is a whole app built this way, with a test
that fails when `src/komas.fk` is stale.

## Problems

The press doesn't stop at the first mistake: `press_errors()` (and `press_dir`, which says them and writes nothing) lists each one as `file:line: problem`, for example an unknown `@hover` event, a `@hold float`, markup before `@koma`, or a block left open.

## Under the hood

The generated module is plain FREAK made of the calls on [Drawing](03-drawing.md), [State, cues and binding](04-state-cues-and-binding.md) and [Panels and gifts](05-panels-and-gifts.md), so you can read it, step through it, and mix pressed komas with hand-written ones in one stage.
