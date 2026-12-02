# kamishibai design

The design behind kamishibai, a Blazor Server-style UI framework for FREAK.
Written 2026-11-25 before 0.1 was built; copied here from a private design doc
so everyone working on the package can read it.

## Where things stand (2026-12-02)

| Release | Status |
|---|---|
| 0.1.0 "maku" | Published on Hangar 2026-11-25. Tag `v0.1.0`. |
| 0.2.0 "utsushi" | Published on Hangar. Shipped `.koma` templates and the press, `travel`, route captures, Akuma 0.10 kenzoku wiring and many tabs on FREAK 0.16 with Hyakki. |
| 0.3.0 "en" | See [Forms and live cues](14-live-features.md) for the shipped API and limits. |

Names changed while building, so some code below uses the design-time names:

| Design name | Shipped name |
|---|---|
| `on(k, event, cue)` | `cue(k, event, cue)` (`on` is a FREAK keyword) |
| `on_key(k, key, cue)` | `cue_key(k, key, cue)` |
| `cue_value(k)` / `cue_key(k)` | `cued_value(k)` / `cued_key(k)` |
| child-side gift readers | `gifted_*` |
| `fake_click` / `card_html` | `fake_cue` / `ito_html` (+ `ito_frame`) |
| 0.2 "koma-e" | 0.2 "utsushi" |

The package [README](../README.md) and [API reference](13-api-reference.md) are the source of truth for the API.

## The 0.3 plan

0.3 "en" (縁, the bond between people) is the release where tabs talk to each
other and survive hiccups. It needs FREAK 0.16 + hyakki.

1. **Server push (`encore`).** A timer oni, a background job or another user's
   action calls `encore(ito, koma_id)`; the next pump turn redraws that koma
   and sends the patch. Blazor's `InvokeAsync(StateHasChanged)` from outside.
2. **Cross-tab broadcast.** Chat rooms and presence: one tab's event reaches
   komas in other itos. Rides hyakki channels; each ito subscribes to the
   topics its komas care about and `encore`s them when a message lands.
3. **Reconnect with state kept.** When the socket drops, the ito and its
   state slots stay alive for N seconds. The client reconnects with its ito
   id and gets a diff, not a fresh draw. State is plain data (words, ints,
   bools, word lists), so this needs no serialization work beyond the id.
4. **Timer pushes from onis**, built on 1.
5. **Per-ito memory caps**, so one tab can't eat the server.

Carried over from the original 0.2 plan, also listed for 0.3 in the README:

- **Forms with akuma-style validation curses.**
- **JS calls**: `kotodama(k, js_name, args)`, Blazor's `IJSRuntime`.
- **Errands**: server-only work called from komas,
  `errand(k, "load_pilots", args)`, answered in a cue. In ito mode it runs in
  process; in kaze (wasm) it becomes a fetch to an akuma rite. Keeps komas
  portable (see [render modes](#render-modes-server-now-wasm-and-hybrid-later)).

## TL;DR

**kamishibai** (紙芝居, the paper-theater storyteller who swaps picture cards
in front of an audience) is a Blazor Server-style UI framework for FREAK:
components written in FREAK, rendered on the server, kept live in the browser
over an akuma WebSocket. The server is the storyteller; each DOM patch is a
new card slid into the frame.

- **Model:** server-rendered, like Blazor Server. FREAK has no wasm backend
  (V4 rejects `wasm32-unknown-unknown`), so server mode ships first. Components
  are written so the same code can later run client-side in wasm (kaze) or
  hybrid (musubi), like Blazor's Server, WebAssembly and Auto.
- **Transport:** akuma's rift (`possess` / `heed` / `chant`). First paint is a
  normal prerendered HTML page, then a small script opens the socket and takes
  over.
- **Concurrency:** many live users need FREAK 0.16 + hyakki (oni green tasks).
  On 0.15 it still works, one live user at a time, which is fine for dev tools
  and dashboards.

## What FREAK gives us today

Everything the server model needs already exists; the gaps only shape the
API, they don't block it.

| Need | What exists | What it means for kamishibai |
|---|---|---|
| Code in the browser | No wasm backend. V4's target table refuses `wasm32-unknown-unknown`. | Server-side rendering only. A small hand-written JS client applies patches. |
| A live socket | akuma rift: `possess`, `heed`, `chant`, `dispel` (RFC 6455) | One WebSocket per open page (an ito, below). |
| Many users at once | 0.16 oni hook + hyakki (`detach`, `nap`), checked at 52 sockets on one rift | 0.16 + hyakki = many live pages. 0.15 = one at a time. |
| First paint | akuma lair rites, `reply_html`-style replies | Prerender full HTML on GET, so pages work before the script loads. |
| Callbacks | V3.5 has no task values; akuma already routes by name through a `when` switchboard | Event handlers are names (`"bump"`), dispatched by the app's switchboard, same as akuma rites. |
| Polymorphic components | No `dyn`/generics in V3.5 | Components are named too: one `stage` switchboard picks the render task by name. |
| State storage | Shapes with impl methods, `List<Shape>`, word tables (akuma shrine) | Per-component state lives in a small typed slot table on the server, not in user shapes. |
| Encoding | `std::json` (0.16 upgrade) | Patches and events go as compact JSON frames. |

The name-based dispatch is the biggest V3.5 tax. When V4 lands escaping
closures and `dyn`, handlers and components become real values and the
switchboard goes away (see milestones).

## Component model

A component is a **koma** (コマ, a manga panel): one FREAK task that runs every
time the panel is drawn, immediate-mode style like freak-ui. It checks which
cues fired, updates its state, then draws its markup. There is no separate
handler method and no retained widget object.

```fk
task counter(k: Koma) -> void {
    pilot mut count = hold_int(k, "count", gifted_int(k, "start", 0))   -- state, set once
    if cued(k, "bump") { count = stir_int(k, "count", count + 1) }    -- event, then redraw

    el(k, "p")
    ink(k, "Count: " + word_from_int(count))
    shut(k)
    el(k, "button")
    cue(k, "click", "bump")
    ink(k, "+1")
    shut(k)
}

-- one switchboard for every koma, same idea as akuma's rites
task stage(k: Koma) -> void {
    when koma_name(k) {
        "home" -> { home(k) }
        "counter" -> { counter(k) }
    }
}
```

| Blazor | kamishibai | Notes |
|---|---|---|
| component (`.razor`) | **koma** | a task taking `Koma` |
| `@page "/"` | `scene(show, "/", "home")` | URL to root koma |
| child `<Counter Start="5"/>` | `panel(k, "counter", key)` + `gift_int(k, "start", 5)` + `shut(k)` | props are **gifts** |
| field + `StateHasChanged()` | `hold_*(k, name, init)` / `stir_*(k, name, v)` | stir marks the koma dirty |
| `@onclick="Bump"` | `cue(k, "click", "bump")` + `cued(k, "bump")` | handlers are names |
| `@bind="name"` | `bind(k, "name")` | two-way, no user code |
| `OnInitialized` / `Dispose` | `debut(k)` / `cued(k, "curtain")` | first draw / unmount |
| circuit | **ito** (糸, the red thread) | one per open browser tab |
| `InvokeAsync(StateHasChanged)` from outside | `encore(ito, koma_id)` | push from timers or other users (0.3) |
| `IJSRuntime` | `kotodama(k, js_name, args)` | planned (0.3) |
| `NavigationManager` | `travel(k, "/path")` | shipped in 0.2 |

State is a small typed slot table per koma, kept by the ito (word, int, bool,
and word lists). User shapes can't be stored polymorphically in V3.5, so the
framework owns the storage. `done` is a FREAK keyword, hence `shut` for closing
an element.

## Templating

Decision: ship the builder API in 0.1, then `.koma` template files in 0.2 that
compile to builder calls, the way Razor compiles to C#. The builder works
today with no compiler changes and is what the diff engine consumes; templates
are sugar on top. (Both shipped.)

**0.1, builder calls** (shown above): `el` / `attr` / `ink` / `shut`, plus
shorthands `el_ink(k, "h1", "Hello")`, `cls(k, "big")`, `key(k, id)` for list
items. Text through `ink` is always HTML-escaped; raw HTML needs `ink_raw`,
which shows up in audits.

**0.2, `.koma` files**, compiled by the press into a generated `.fk` file next
to them. Design sketch (the shipped syntax is in
[.koma templates](08-koma-templates.md)):

```text
@koma counter
@gift start: int = 0
@hold count: int = start
@cue bump { count += 1 }

<p>Count: {count}</p>
<button @click="bump">+1</button>
@if count > 5 { <p class="hype">calm down, Takeru</p> }
<ul>
  @each p in pilots key p.callsign { <li>{p.name}</li> }
</ul>
<input @bind="callsign">
```

The press can emit a sequence number per template node, like Razor does, so
the diff can match nodes by position in the source instead of guessing.
`{expr}` holes map onto FREAK interpolation rules after the press step, so
they can hold full expressions even though V3.5 interpolation only takes
bindings.

The project roadmap already plans **HFML** (Blazor/Razor-like markup that
compiles to freak-ui). TeRiRi decided (2026-11-25) that `.koma` stays distinct
from HFML for now; they may converge later.

## State, events and binding

State lives on the server inside the ito; the browser only holds DOM. Events
travel up, patches travel down, and one event redraws only the komas it made
dirty.

- **State.** `hold_int(k, "count", 0)` gives back the current value and stores
  `0` only on the first draw. `stir_int(k, "count", v)` writes, marks the koma
  dirty, and gives back `v`. Same for `_word`, `_bool`, `_words` (a
  `List<word>`). Keys are scoped per koma instance, so two counters don't
  share a count.
- **Gifts (props).** The parent sets them while drawing (`gift_int(k, "start",
  5)` after `panel`). A child redraws when a gift it read changes, otherwise it
  is skipped, so a big page doesn't redraw every panel per click.
- **Cues (events).** `cue(k, "click", "bump")` attaches the cue name to the
  element just opened. When the browser reports a click, the ito runs that
  koma once with `cued(k, "bump")` true. `cued_value(k)` gives the input's
  value, `cued_key(k)` the list key of the item clicked.
- **DOM events:** click, dblclick, input, change, submit (with
  `preventDefault` built in), keydown (filtered by key, e.g. `cue_key(k,
  "Enter", "add")`), focus, blur.
- **Binding.** `bind(k, "callsign")` on an `<input>` sets its `value` from
  state and installs an internal input cue that writes the state back. No user
  handler needed; Blazor's `@bind` exactly.
- **Pushes from outside (0.3).** A timer oni or another user's action calls
  `encore(ito, koma_id)`, and the next pump turn redraws that koma. Cross-tab
  broadcast (chat rooms) rides hyakki channels.
- **Ordering.** The client numbers events; the server applies them in order
  and tags each patch batch with the last event it covers, so a fast typist
  never sees their own input rewound.

## Rendering, diffing and the wire

Each draw of a koma produces a flat **card** (a frame list like Blazor's
render tree): open, attr, text, panel, close. The ito keeps the last card per
koma, diffs the new one against it, and sends only the changes.

```text
browser (kamishibai.js)  --events-->  akuma rift  -->  ito (one per tab)  -->  your stage()
                         <-patches--               <--  diff old/new card  <--  komas draw cards
```

The ito is the only stateful part; the browser holds DOM and your komas hold
nothing between draws.

1. **Draw.** The pump runs each dirty koma. Builder calls append to its card;
   `panel` records a child slot (name + key + gifts) without drawing the child
   yet.
2. **Diff.** Siblings match by `key` when given, else by position. Same tag:
   compare attrs and text. Different tag or missing: replace or insert the
   subtree. Keyed leftovers become moves or removals.
3. **Children.** A child slot whose gifts changed is marked dirty and drawn in
   the same turn; unchanged children are skipped. A slot that disappears fires
   the child's `curtain` cue, then frees its state.
4. **Patch.** Changes become a compact JSON frame. The shipped patch codes are
   in [The wire](10-the-wire.md). Node ids are small ints the server assigns
   and the client looks up in a map.
5. **Events back.** The client uses one delegated listener per event type on
   the root, so new nodes need no wiring.

**The client** is one hand-written file, `kamishibai.js` (no build step),
served by the package. It connects on load, applies patches, sends events,
and on a dropped socket shows a small "the storyteller stepped out" banner and
reconnects, getting a fresh draw (0.3: a diff against kept state instead).

**Prerender.** The first GET draws the whole scene to HTML, so the page
works for reading with JavaScript off. On the first socket connection the
ito draws a fresh scene and sends a root replacement. This establishes
the live node IDs when the prerendered state or browser DOM differs.
Subsequent updates and eligible reconnects use incremental patches.

**Cost.** A click on one counter in a page of 200 komas redraws one koma and
diffs ~10 nodes. Memory per open tab = the cards + state slots, a few KB for
small pages. Not yet measured against Blazor Server's per-circuit cost; do
that before claiming a number.

## Render modes: server now, wasm and hybrid later

The same koma code is meant to run in three places, like Blazor's Server,
WebAssembly and Auto modes. Server ships first; the other two need a FREAK
wasm target, which is compiler work (V4 track), not package work.

| Mode | Where komas run | Wire | Needs |
|---|---|---|---|
| **ito** (server) | on the akuma server, one ito per tab | patches down / events up over the rift WebSocket | works today |
| **kaze** (wasm, client-side) | in the browser, compiled to wasm | none for UI; data calls go to the server as errands | a FREAK `wasm32` target + a small browser runtime shim |
| **musubi** (hybrid / auto) | server first, then hands over to wasm once it has downloaded | ito until handoff, then kaze | both of the above + state handoff |

Rules that keep komas portable, so nobody rewrites components when wasm
arrives:

1. **A koma only talks to the `Koma` API.** It never sees the socket, the
   offering or the lair. The host (ito or kaze) owns transport, so swapping
   hosts doesn't touch component code.
2. **One patch format for every host.** In kaze the wasm module hands the same
   patch frames straight to `kamishibai.js` instead of over a socket. One
   client, three modes.
3. **Server-only work goes through errands.** Database, files and secrets are
   called with `errand(k, "load_pilots", args)` and answered in a cue. In ito
   mode that runs in-process; in kaze it becomes a fetch to an akuma rite. A
   koma that calls zou directly is marked server-only.
4. **State is plain data.** Slot tables are words, ints, bools and word lists,
   so they serialize. That gives musubi its handoff (server state shipped to
   the wasm side at the switch) and gives ito reconnects for free.
5. **Per-scene mode choice.** `scene(show, "/", "home")` defaults to ito;
   later `scene_kaze` / `scene_musubi` pick the others per page, like Blazor's
   `@rendermode`.

The wasm target itself: the V4 LLVM pipeline can in principle emit `wasm32`
through LLVM's WebAssembly backend, but FREAK's C runtime (sockets, fs,
process) needs a browser shim, and V4's target table refuses wasm today. That
is scoped separately in Freak-lang.

## How it plugs into akuma

kamishibai is an akuma add-on, not a second server: it adds its rites to an
akuma app, and the app keeps its own rites, seals and curses next to them.
Since 0.2 it is an akuma 0.10 kenzoku plugin (`kamishibai_bind(app)`, routed
with `when ritual_kin(o) { "kamishibai" -> kamishibai_answer(o) ... }`); see
[Serving it](06-serving-it.md). The 0.1 wiring, still supported:

```fk
use akuma::{Akuma, Offering, summon, seal, ritual_next, ritual_name, reply_text, finish, unleash_rift, rift_awake, rift_next}
use kamishibai::{Kamishibai, Ito, kamishibai_on, scene, kamishibai_rite, perform, act, acting}

task build_app() -> Akuma {
    pilot app = summon()
    seal(app, "secure_headers")
    pilot show = kamishibai_on(app)        -- adds the client script route and the ito WebSocket
    scene(show, "/", "home")               -- GET / prerenders the "home" koma
    scene(show, "/hangar", "hangar_page")
    give back app
}

task switchboard(o: Offering) -> void {
    if kamishibai_rite(o) {
        pilot ito = perform(o)             -- prerender (GET) or possess (socket)
        repeat while act(ito) { stage(acting(ito)) }   -- draws komas; returns when the tab closes
        give back
    }
    when ritual_name(o) { "health" -> { reply_text(o, 200, "ok") } }
}
```

- **The pump loop** (`repeat while act(ito) { stage(acting(ito)) }`) is the
  same shape as akuma's `ritual_next` loop. It is needed because V3.5 can't
  pass `stage` as a value; `act` hands back each koma that needs drawing, then
  diffs and chants the patches itself.
- **Prerender** runs on the normal lair or a rift. **Live mode** needs the rift
  (`possess`), so a kamishibai app serves from `unleash_rift`, or puts nginx in
  front of lair + rift on one origin.
- **Many tabs at once** uses akuma's hyakki mode: each socket gets its own oni,
  and `act` waits with `nap`, not `time::sleep`. On 0.15 without hyakki, one
  live tab at a time; every test runs without it.
- **Seals still apply.** Auth seals run on the socket upgrade, so a scene
  behind `basic_auth` or a session cookie is protected the same way as any
  rite.
- **Tests without a browser.** `ito_fake(show, "/")` + `fake_cue(ito, ...)` +
  `ito_html(ito)` let suites drive komas like `offering_fake` does for rites.
  Suites run on LLVM + C, like the other packages.

## Milestones

| Release | Scope | Runs on |
|---|---|---|
| **0.1 "maku"** (curtain up), published | komas, builder API, hold/stir state, gifts, cues, bind, keyed lists, diff + patches, `kamishibai.js`, prerender, akuma wiring, `ito_fake` tests, example hangar-bay | 0.15+ (one tab), 0.16 + hyakki (many) |
| **0.2 "utsushi"**, published | `.koma` templates + press, `travel` navigation, scene captures, kenzoku plugin wiring, many tabs checked live | same, akuma ^0.10 |
| **0.3 "en"** | server push (`encore`), cross-tab broadcast, reconnect with state kept for 30 seconds, timer pushes from onis, per-ito limits, Akuma form validation, `kotodama` and errands | 0.16 + hyakki |
| **1.x on V4** | handlers as closures, shapes as koma state, `dyn` komas, no switchboard; kaze (wasm) and musubi (hybrid) once FREAK has a `wasm32` target | V4 |

## Decisions (TeRiRi, 2026-11-25)

1. **Name:** kamishibai.
2. **Templates:** builder API first, `.koma` in 0.2; `.koma` stays distinct
   from HFML for now (maybe converge later).
3. **hyakki:** fine for many-tab mode to wait on 0.16 + hyakki, with
   single-tab working on 0.15.
4. **wasm:** wanted eventually (client-side rendering + hybrid), scoped in a
   separate Freak-lang track.
