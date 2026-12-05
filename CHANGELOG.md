# Changelog

## Unreleased

- Shared primitives (`kata`): `box`, `row`, `stack`, `scroll`, `text`, `heading`, `button`, `field`, `checkbox`, `image`, `link`. HTML hosts render them as tags with `data-kt`, with default CSS in the page.
- An in-process host seam for desktop and native hosts: `ito_host`, `host_page`, `host_feed`, `host_back`, `host_take`, plus `ito_portable` to find HTML-only parts on stage.

## 0.3.0 "en" (縁, the bond)

- Read submit cues with Akuma's form extractors and validation complaints, including repeated text fields and the submit button's value.
- Run named server-side errands and use `kotodama` to call browser handlers registered by the app. Browser calls run after the turn's DOM patches.
- Wake a koma from a worker with `encore` or schedule a named cue with `encore_after`.
- Subscribe komas to topics and broadcast to connected tabs in the same show.
- Reconnect to the same scene within 30 seconds to keep state and replay missed DOM patches. The handshake keeps the resume token out of URLs and checks the request identity.
- Bound per-circuit state, node and koma IDs, event size, queued cues, and reconnect history.
- The guestbook in `examples/koma-shrine` demonstrates forms, browser calls, timers, broadcast, and reconnect. Kamishibai now requires FREAK 0.16 and uses Hyakki for multi-tab serving.
- The Shrine roster uses stable IDs so pilots with the same callsign can be reordered and removed independently. The `.koma` quickstart leads with the Shrine, and Chromium tests cover its DOM behavior alongside the wire tests.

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
