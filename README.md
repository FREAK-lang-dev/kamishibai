# kamishibai 紙芝居

> Blazor, but freaky.

Live, server-rendered web UI for FREAK, on top of [akuma](https://hangar.freaklang.dev/units/akuma).
You write **komas** (components) in FREAK. They run on the server, and only
what changed goes to the browser over one WebSocket, like Blazor Server.
In a kamishibai show the storyteller slides a new picture card into the
frame; here the server slides patches into the page.

```text
browser (kamishibai.js)  --events-->  akuma rift  -->  ito (one per tab)  -->  your stage()
                         <-patches--               <--  diff old/new card  <--  komas draw cards
```

- A click on one counter in a page sends one text patch: `["x",3,0,"Count: 6"]`.
- Removing an item from a keyed list sends a remove and a reorder, not new HTML.
- Pages are prerendered, so they read fine before (or without) JavaScript.
- The browser half is one ~5 KB script (unminified) with no build step.

```toml
[dependencies]
akuma = { path = "../akuma" }
kamishibai = { path = "../kamishibai" }
```

## A counter

```fk
use akuma::{Akuma, Offering, summon, unleash_rift, rift_awake, rift_next, ritual_next, finish}
use kamishibai::{Koma, kamishibai_on, scene, kamishibai_rite, perform, act, acting}
use kamishibai::{koma_name, el, shut, ink, cue, cued, hold_int, stir_int}

task counter(k: Koma) -> void {
    pilot mut count = hold_int(k, "count", 0)                       -- state, stored the first time
    if cued(k, "bump") { count = stir_int(k, "count", count + 1) }  -- the event, then the redraw

    el(k, "p")
    ink(k, "Count: " + word_from_int(count))
    shut(k)
    el(k, "button")
    cue(k, "click", "bump")
    ink(k, "+1")
    shut(k)
}

-- the stage: every koma name lands here (V3.5 has no task values)
task stage(k: Koma) -> void {
    when koma_name(k) {
        "counter" -> { counter(k) }
    }
}

task switchboard(o: Offering) -> void {
    if kamishibai_rite(o) {
        pilot ito = perform(o)                          -- the page, the script, or the live socket
        repeat while act(ito) { stage(acting(ito)) }    -- draws komas until the tab closes
    }
}

task main() {
    pilot app = summon()
    pilot show = kamishibai_on(app)        -- adds /_ks/kamishibai.js and the /_ks/ito socket
    scene(show, "/", "counter")            -- GET / shows the counter koma
    pilot rift = unleash_rift(app, "127.0.0.1", 8090)
    repeat while rift_awake(rift) {
        pilot o = rift_next(rift)
        repeat while ritual_next(o) { switchboard(o) }
        finish(o)
    }
}
```

`freak run`, open http://127.0.0.1:8090, click.

## Words you'll meet

| kamishibai | Blazor | what it is |
|---|---|---|
| **koma** (コマ, a manga panel) | component | a task taking `Koma`, run every time it draws |
| **stage** | (render tree dispatch) | your switchboard from koma name to task |
| **scene** | `@page` | a URL that shows a koma as a whole page |
| **card** | render tree | what one draw of a koma produced |
| **ito** (糸, the red thread) | circuit | one live tab: komas, their state, their cards |
| **cue** | `@onclick` | an event wired to a name; `cued(k, name)` checks it |
| **hold / stir** | field + `StateHasChanged` | read / write state; stir redraws |
| **panel / gift** | child component / parameter | draw a child koma here, give it values |
| **curtain** | `Dispose` | the last run of a koma leaving the page |

A koma is immediate-mode, like freak-ui: each draw checks its cues first,
updates its state, then draws. Nothing is retained between draws except
what you `hold`.

## Drawing

| call | does |
|---|---|
| `el(k, tag)` … `shut(k)` | an element and its end (`done` is a FREAK keyword, hence `shut`) |
| `attr(k, name, value)`, `cls(k, names)` | attributes, right after `el` |
| `key(k, id)` | a list key, right after `el`: keyed items keep their DOM node when the list changes |
| `ink(k, text)` | text, always HTML-escaped |
| `ink_raw(k, html)` | HTML you trust, unescaped (its parent is replaced whole when it changes) |
| `el_ink(k, tag, text)` | `el` + `ink` + `shut` |
| `panel(k, name, key)` … `shut(k)` | a child koma (`key` "" = by position); gifts go in between |
| `stage_title(k, title)` | the tab's title |

## State, cues and binding

| call | does |
|---|---|
| `hold_int/word/bool(k, name, init)` | the current value; `init` the first time |
| `stir_int/word/bool(k, name, v)` | write; redraws the koma if it changed; gives `v` back |
| `hold_words(k, name)` / `stir_words(k, name, list)` | a `List<word>` (no `\n` inside items) |
| `cue(k, event, name)` | on `click`, `dblclick`, `input`, `change`, `submit`, `keydown`, `focus`, `blur` |
| `cue_key(k, "Enter", name)` | keydown for one key |
| `cued(k, name)` | true in the draw that this cue caused (`"curtain"` when leaving) |
| `cued_value(k)` | input text, `"true"`/`"false"` for checkboxes, the key, or the urlencoded form on submit |
| `cued_key(k)` | the list key of the element clicked (or of the panel the koma was drawn with) |
| `bind(k, name)` | two-way: the `<input>` shows word state `name`, typing writes it |
| `bind_check(k, name)` | the same for a checkbox and bool state |
| `gift_int/word/bool(k, name, v)` | in the parent, between `panel` and `shut` |
| `gifted_int/word/bool(k, name, fallback)` | in the child |
| `debut(k)` | true on the koma's first draw |
| `scene_query(k, name)`, `scene_path(k)` | the page URL the scene was opened at |

A child redraws only when its own state changes or a gift it got changes.
A koma whose panel isn't drawn any more gets one last run with
`cued(k, "curtain")`, then its state is freed.

## Testing without a browser

```fk
pilot ito = ito_fake(show, "/sorties")
repeat while act(ito) { stage(acting(ito)) }
fake_input(ito, "draft", "Operation Ouka")       -- type into the input bound to "draft"
repeat while act(ito) { stage(acting(ito)) }
fake_cue(ito, "add", "Enter")                    -- fire the first element with cue "add"
repeat while act(ito) { stage(acting(ito)) }
test_assert("added", ito_html(ito).contains("Operation Ouka"))
test_assert("one insert", ito_frame(ito).contains("[\"n\","))
```

`fake_cue_at(ito, cue, key, value)` picks the one inside a keyed item or
panel, `fake_check` ticks a bound checkbox, `ito_frame` is the last patch
frame, `ito_komas` counts komas on stage.

## Many tabs at once

On FREAK 0.15 a rift serves one connection at a time, so a kamishibai app
has **one live tab at a time**: fine for dev tools, dashboards and demos.
The script lets go of its socket when you leave a page, so links between
scenes work. A second tab waits until the first one closes.

With FREAK 0.16 and [hyakki](https://hangar.freaklang.dev/units/hyakki),
serve each rift socket in its own oni (akuma's "hyakki mode"); `act`
waits through akuma's `heed`, so each tab parks instead of blocking the
others. Not tested yet: it needs a 0.16 build with the oni hook.

## The wire

Events up (text frames): `e<TAB>seq<TAB>node<TAB>event<TAB>value`.
Patches down (JSON): `{"n":seq,"p":[...]}` where each patch is one of
`["h",id,html]` (replace children), `["a",id,name,value]`, `["ra",id,name]`,
`["x",id,index,text]` (a text node), `["n",id,html]` (append), `["r",id]`,
`["k",id,[ids]]` (reorder), `["T",title]`. Node 0 is `#ks-root`. `n` is the
last event the server applied; the client won't let an older value
overwrite an input you're still typing in.

## Limits (0.1)

- Scenes are exact paths (no `:id` captures yet); read `scene_query` instead.
- No server push yet (timers, other users): a page changes when its own tab sends an event.
- State is words, ints, bools and word lists. Keep big data in your own tables and hold an id.
- Event handlers and komas are names, not task values (V3.5). V4 will make them real values.
- Each event is a round trip. Typing into a bound input sends one frame per keystroke.

## Next

0.2: `.koma` template files compiled to these calls, `travel` navigation,
forms with akuma-style validation, JS calls, errands (server-only work
called from komas). 0.3: server push, cross-tab broadcast, reconnect with
state kept. Later, with a FREAK wasm target: komas running in the browser
(kaze) and hybrid pages (musubi). Design notes:
https://claude.ai/artifact/BYEPDrYk2MoH1GfBYX8XBh

## Develop

```sh
freak test                    # cards, lifecycle
freak test --c                # same on the C backend
python3 tools/gen_client.py   # after editing tools/kamishibai.js
cd examples/hangar-bay && freak test && freak run   # http://127.0.0.1:8090
```
