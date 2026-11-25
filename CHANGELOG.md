# Changelog

## 0.1.0 "maku" (幕, curtain up)

First release. Blazor Server-style live UI on akuma 0.9.

- Komas: components as FREAK tasks, dispatched by name through your `stage` switchboard.
- Drawing: `el` / `attr` / `cls` / `key` / `ink` / `ink_raw` / `shut`, `el_ink`, `stage_title`.
- State: `hold_*` / `stir_*` for word, int, bool and word lists, scoped per koma.
- Children: `panel` with gifts (`gift_*` / `gifted_*`); a child redraws only when its state or gifts change.
- Events: `cue`, `cue_key`, `cued`, `cued_value`, `cued_key`; two-way `bind` and `bind_check`.
- Lifecycle: `debut` and the `curtain` run when a koma leaves.
- Diffing: keyed and positional children, attribute and text patches, compact JSON frames.
- `kamishibai.js`: one dependency-free script; prerendered pages, reconnect banner, no echo of what you're typing.
- akuma wiring: `kamishibai_on`, `scene`, `kamishibai_rite`, `perform` / `act` / `acting`.
- Tests without a browser: `ito_fake`, `fake_cue`, `fake_cue_at`, `fake_input`, `fake_check`, `ito_html`, `ito_frame`.
- Example `hangar-bay`: gauges, a sortie list and a roster search.
