# API reference

Everything `kamishibai` exports in 0.1.0. `k` is a `Koma`, `ito` an `Ito`, `show` a `Kamishibai`.

## Shapes

| name | what |
|---|---|
| `Kamishibai` | the show: scenes, title, head HTML, the akuma app |
| `Ito` | one thread of fate: a tab, a prerender or a fake |
| `Koma` | the koma being drawn (`ito` + id) |

## The show

| call | does |
|---|---|
| `kamishibai_on(app) -> Kamishibai` | adds `/_ks/kamishibai.js` and `/_ks/ito` to an akuma app |
| `scene(show, path, koma)` | GET `path` shows koma `koma` as a page |
| `kamishibai_title(show, title)` | the default page title |
| `kamishibai_head(show, html)` | extra `<head>` HTML (appends) |
| `kamishibai_show(index) -> Kamishibai` | the `index`-th show made |
| `kamishibai_rite(o) -> bool` | true for rites kamishibai added: hand them to `perform` |
| `perform(o) -> Ito` | starts the script, page or socket for that rite |
| `act(ito) -> bool` | true: draw `acting(ito)` now; false: done |
| `acting(ito) -> Koma` | the koma to draw |

## Who am I

| call | gives |
|---|---|
| `koma_name(k)` | the koma's name |
| `koma_key(k)` | its panel key |
| `koma_id(k)`, `koma_ito(k)` | its id and its ito |
| `debut(k)` | true on its first draw |
| `scene_path(k)`, `scene_query(k, name)` | the page URL |

## Drawing

| call | does |
|---|---|
| `el(k, tag)` / `shut(k)` | open / close an element |
| `attr(k, name, value)`, `cls(k, names)` | attributes |
| `key(k, id)` | list key |
| `ink(k, text)`, `ink_raw(k, html)` | escaped text / raw HTML |
| `el_ink(k, tag, text)` | element with text |
| `stage_title(k, title)` | tab title |
| `panel(k, name, key)` | a child koma (close with `shut`) |
| `gift_word/int/bool(k, name, v)` | a gift for the open panel |

## State and events

| call | does |
|---|---|
| `hold_word/int/bool(k, name, init)` | read state |
| `stir_word/int/bool(k, name, v)` | write state, redraw if changed |
| `hold_words(k, name)`, `stir_words(k, name, list)` | word lists |
| `gifted_word/int/bool(k, name, fallback)` | read a gift |
| `cue(k, event, name)` | wire an event |
| `cue_key(k, key_name, name)` | keydown for one key |
| `cued(k, name)` | did this cue cause this draw |
| `cued_value(k)`, `cued_key(k)` | the event's value / list key |
| `bind(k, name)`, `bind_check(k, name)` | two-way binding |

## Testing

| call | does |
|---|---|
| `ito_fake(show, target) -> Ito` | a thread with no browser |
| `fake_cue(ito, cue, value) -> bool` | fire a cue |
| `fake_cue_at(ito, cue, key, value) -> bool` | fire it inside a keyed item or panel |
| `fake_input(ito, name, text) -> bool` | type into a bound input |
| `fake_check(ito, name, on_off) -> bool` | tick a bound checkbox |
| `ito_html(ito)`, `ito_frame(ito)` | page body / last patch frame |
| `ito_frames(ito)`, `ito_komas(ito)` | frame count / komas on stage |
| `ito_release(ito)` | free a fake's tables |

## Plugin, pages and travel (0.2)

| call | does |
|---|---|
| `kamishibai_bind(app) -> Kamishibai` | bind as an akuma kenzoku (`kamishibai_on` is the 0.1 name) |
| `kamishibai_answer(o) -> Ito` | the kenzoku arm's answer; run the pump on it (`perform` is the 0.1 name) |
| `kamishibai_version() -> word` | `"0.3.0"` |
| `scene_param(k, name) -> word` | a `:name` / `*name` capture |
| `travel(k, path)` | switch scenes after this turn |
| `travel_link(k, path)` | `href` + travelling click, right after `el(k, "a")` |

## The press (0.2)

| call | does |
|---|---|
| `press_dir(dir, out_file) -> int` | press every `*.koma` in `dir` into one module; komas written, or -1 |
| `press_text(name, text) -> word` | press one source, give back the module |
| `press_sources(names, texts) -> word` | press several sources |
| `press_errors() -> word` | the last press's problems, `file:line: problem` per line |
| `press_from(prefix)` | the module the generated code imports from (`"kamishibai"`) |
| `press_yes(b) -> word` | `"true"` / `"false"` (used by `{flag}` holes) |
| `press_stage(k) -> bool` | generated: draws a pressed koma, false for other names |

## Forms and live cues (0.3)

| call | does |
|---|---|
| `cued_form(k) -> Offering` | supplies the current submit fields to Akuma's form extractors. Release it with `offering_release`. |
| `errand(k, name, value) -> bool` | queues `errand:<name>` on this koma after the turn |
| `kotodama(k, name, value)` | sends a word to a browser handler registered by the app |
| `encore(ito, koma_id) -> bool` | queues a redraw with the `encore` cue |
| `encore_after(k, name, delay_ms, value) -> bool` | schedules `encore:<name>` on this koma |
| `listen(k, topic)` | subscribes this draw to a process-local topic |
| `broadcast(k, topic, value) -> int` | queues `broadcast:<topic>` on each connected listener in the show and returns the delivery count |

See [Forms and live cues](14-live-features.md) for examples and queue limits.
