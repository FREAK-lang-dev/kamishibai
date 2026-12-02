# Changelog

## 0.2.0 "utsushi" (写し, the copy)

Templates, pages and plugins. Needs akuma 0.10.

- akuma kenzoku: `kamishibai_bind(app)` claims the `kamishibai:` prefix; route with `when ritual_kin(o) { "kamishibai" -> ... }` and `kamishibai_answer(o)`. `kamishibai_on` / `kamishibai_rite` / `perform` keep working.
- Scene captures: `scene(show, "/pilots/:id", ...)`, `*rest`, read with `scene_param(k, name)`. Exact scenes win over patterns.
- `travel(k, path)` and `travel_link(k, path)`: switch scenes over the same socket, with curtain runs, the address bar, back/forward, and a full load for paths that aren't scenes (303 during a prerender).
- `.koma` templates (`@koma`, `@hold`, `@gift`, `@cue`, `@code`, `@title`, `@use`, `@if` / `@else`, `@each`, `{holes}`, `@click` / `@keydown:Key` / `@bind` / `@check` / `@key` / `@travel`, `?attr`, `<koma:child/>`) and the press: `press_dir`, `press_text`, `press_sources`, `press_errors`, a generated `press_stage`.
- Many tabs at once on FREAK 0.16 + hyakki (each rift connection in its own oni); checked live with four tabs.
- Client: `u` / `g` patches, popstate, modified clicks on links open new tabs.
- Example `koma-shrine`: a templated, multi-page, many-tab app.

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
