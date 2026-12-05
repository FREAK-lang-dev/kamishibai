# kamishibai 紙芝居

> Blazor, but freaky.

Live, server-rendered web UI for FREAK, on top of [akuma](https://hangar.freaklang.dev/units/akuma).
You write **komas** (components) in FREAK. They run on the server, and only
what changed goes to the browser over one WebSocket, like Blazor Server.
In a kamishibai show the storyteller slides a new picture card into the
frame; here the server slides patches into the page.

## Run the `.koma` counter

Use [FREAK 0.16.0](https://github.com/FREAK-lang-dev/Freak-lang/releases/tag/v0.16.0).
The Shrine example includes the generated FREAK source.

```sh
freak --version
git clone --depth 1 --branch v0.3.0 https://github.com/FREAK-lang-dev/kamishibai.git
cd kamishibai/examples/koma-shrine
freak hangar install
freak run --c --O0
```

Open [the Shrine](http://127.0.0.1:8091/) and click **+1**, then **reset**.
The same example has a keyed roster, navigation between scenes, and a live guestbook.
To compile without starting the server, use `freak build --c --O0`.

This is the counter from `komas/counter.koma`.

```text
@koma counter
@gift int start = 0
@hold int count = start
@cue bump { stir count = count + 1 }
@cue reset { stir count = start }
<p class="count">Count: {count}</p>
<button @click="bump">+1</button>
<button @click="reset" ?disabled="{count == start}">reset</button>
```

- `@hold` keeps `count` for this component in this tab. The Shrine passes `start = 3`.
- `@cue` names an event handler. `@click="bump"` runs the handler and `stir` updates the held state.
- `{count}` inserts the current value in the markup. The reset button is disabled whenever the value matches `start`.

When you edit a template, regenerate `src/komas.fk` and start the updated app.

```sh
KS_PRESS=1 freak run --c --O0
freak run --c --O0
```

If you already have a Shrine executable, `KS_PRESS=1 ./src/main` runs the press directly on Linux. The press reads the templates from disk, so this skips recompiling solely to regenerate the source. The next run builds the changed FREAK source. Unchanged source and flags can hit the `freak run` cache. The C backend with `--O0` is the development profile used here. The default `freak build` uses LLVM with `--O2`.

For an existing Hangar project, add the library with `freak hangar add kamishibai "^0.3.0"`.

See the [hand-written counter](docs/02-komas-and-the-stage.md#hand-written-counter) for the stage loop and render calls behind a template.

## Docs

The [guide](docs/README.md) is maintained with the code. See also the
[Hangar package and wiki](https://hangar.freaklang.dev/units/kamishibai).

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

## Pages and travel

```fk
scene(show, "/", "home")
scene(show, "/pilots/:id", "pilot")      -- scene_param(k, "id")
scene(show, "/docs/*rest", "docs")       -- scene_param(k, "rest") = "a/b"
```

| call | does |
|---|---|
| `scene_param(k, name)` | a `:name` or `*name` capture from the scene's path |
| `travel(k, path)` | after this turn: curtain for every koma, the new scene takes the stage, the address bar follows. No page load, same socket. A path with no scene is a normal page load; during a prerender it's a 303 |
| `travel_link(k, path)` | right after `el(k, "a")`: `href` plus a click that travels. Ctrl/Cmd/Shift and middle clicks open a new tab as usual |

Back and forward travel too. Each travel starts the new scene fresh (keep
what should outlive a page in your own tables, keyed by something you hold).

## .koma templates

Templates compile to plain FREAK. See the [template guide](docs/08-koma-templates.md)
and the [Shrine roster](examples/koma-shrine/komas/roster.koma) for a keyed list with duplicate names.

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

## Primitives and hosts

Komas can draw with a small set of primitives instead of raw HTML. Any
kamishibai host can show them: the web (akuma), a desktop window on Mado
([shoji](docs/15-primitives-and-hosts.md)), and later a native cockpit window.

| call | is |
|---|---|
| `box(k)`, `row(k)`, `stack(k)`, `scroll(k)` ... `shut(k)` | containers: plain, left to right, top to bottom, scrolling |
| `text(k, s)`, `heading(k, 1..3, s)` | text |
| `button(k, label, cue)` | a button that fires `cue` |
| `field(k, name, placeholder)`, `checkbox(k, name, label)` | inputs bound to state `name` |
| `image(k, src, alt)`, `link(k, path, label)` | an image, a travelling link |

On the web they become ordinary tags with `data-kt="row"` and friends
(default CSS is in the page; style `[data-kt=row]` yourself to change it).
`el`, `attr` and `ink_raw` still work, but tie a koma to HTML hosts:
`ito_portable(ito)` names the first HTML-only part on stage.

A host runs a show in-process with `ito_host(show, path)`, pumps it as
usual, loads `host_page(ito)`, sends events with `host_feed(ito, node,
event, value)` / `host_back(ito, path)` and applies the frames from
`host_take(ito)`. Same patch format as the browser script.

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

`fake_cue(ito, "__travel:/pilots/7", "")` follows a `travel_link`.
`fake_cue_at(ito, cue, key, value)` picks the one inside a keyed item or
panel, `fake_check` ticks a bound checkbox, `ito_frame` is the last patch
frame, `ito_komas` counts komas on stage.

## Many tabs at once

On FREAK 0.16 with [hyakki](https://hangar.freaklang.dev/units/hyakki),
serve each rift connection in its own oni and every tab is live at once
(checked: four tabs clicking, typing and travelling side by side):

```fk
use hyakki::{parade, detach}

task gate(keeper: int) -> void {
    pilot rift = rift_kept(keeper)
    repeat while rift_awake(rift) {
        pilot sock = rift_accept(rift)
        if sock != 0 { detach(oni::summon("serve", sock)) }
    }
}

task serve(sock: int) -> void {
    pilot o = rift_offering(rift_kept(0), sock)
    repeat while ritual_next(o) { switchboard(o) }
    finish(o)
}

task main() {
    -- summon, kamishibai_bind, scenes ...
    oni::summon("gate", rift_keep(unleash_rift(app, "127.0.0.1", 8091)))
    parade()
}
```

Kamishibai requires FREAK 0.16. The plain `rift_next` loop serves one
connection at a time. Use the Hyakki loop above for multiple tabs,
broadcast, and delayed server cues.

## Forms and live cues

Use Akuma's form extractors and validation from a submit cue. Queue a
server-side errand, call a registered browser handler after the DOM
updates, schedule an `encore`, or broadcast to subscribed komas in other
tabs. A brief reconnect can keep the scene's state. Try the guestbook in
`examples/koma-shrine` and see the [live features guide](docs/14-live-features.md).

## The wire

Events up (text frames): `e<TAB>seq<TAB>node<TAB>event<TAB>value`.
Patches down (JSON): `{"n":seq,"p":[...]}` where each patch is one of
`["h",id,html]` (replace children), `["a",id,name,value]`, `["ra",id,name]`,
`["x",id,index,text]` (a text node), `["n",id,html]` (append), `["r",id]`,
`["k",id,[ids]]` (reorder), `["T",title]`, `["u",path,push]` (travelled:
set the address bar), `["g",path]` (load that page). Back/forward sends
`e<TAB>seq<TAB>0<TAB>__travel<TAB>path`. Node 0 is `#ks-root`. `n` is the
last event the server applied; the client won't let an older value
overwrite an input you're still typing in. The [wire guide](docs/10-the-wire.md)
also covers the reconnect greeting and the browser call patch.

## Limits (0.3)

- Broadcast and reconnect state are local to the serving process.
- State is words, ints, bools and word lists. Keep big data in your own tables and hold an id.
- Captures and queries come as sent (no %XX decoding).
- Event handlers and komas are names, not task values (V3.5). V4 will make them real values.
- Each event is a round trip. Typing into a bound input sends one frame per keystroke.

## Next

With a FREAK wasm target, the longer-term plan includes komas running in
the browser (kaze) and hybrid pages (musubi). See the [design notes](docs/design.md).

## Develop

```sh
freak test                    # cards, lifecycle, travel, press, actions
freak test --c                # same on the C backend
python3 tools/gen_client.py   # after editing tools/kamishibai.js
cd examples/hangar-bay && freak test && freak run   # http://127.0.0.1:8090
cd examples/koma-shrine && freak test --c
```

With the Shrine running at its default address, run the browser and wire
suites from `examples/koma-shrine` with Node.js 22 or later.

```sh
npm ci --ignore-scripts
npx playwright install chromium
npm run test:browser
node tests/live_test.mjs
```
