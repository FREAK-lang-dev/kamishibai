# Home

**kamishibai** (紙芝居, "paper theater") is live, server-rendered web UI for FREAK, in the style of Blazor Server, built on [akuma](https://hangar.freaklang.dev/units/akuma/wiki/home).

> Blazor, but freaky.

In a kamishibai show the storyteller slides picture cards into a little wooden frame, one after another. Here your FREAK code is the storyteller: **komas** (components) draw **cards** on the server, and only what changed slides into the browser, over one WebSocket per tab.

| kamishibai | means | Blazor |
|---|---|---|
| **koma** (コマ, a manga panel) | a component: a task that draws | component (`.razor`) |
| **stage** | your switchboard from koma name to task | (component dispatch) |
| **scene** | a URL that shows a koma as a page | `@page` |
| **card** | what one draw of a koma produced | render tree |
| **ito** (糸, the red thread) | one live tab: its komas, state, cards | circuit |
| **cue** | an event wired to a name | `@onclick="Bump"` |
| **hold** / **stir** | read / write state (stir redraws) | field + `StateHasChanged()` |
| **panel** / **gift** | a child koma / a value given to it | child component / `[Parameter]` |
| **bind** | two-way binding on an input | `@bind` |
| **curtain** | the last run of a koma leaving the page | `Dispose` |

- Pure FREAK (V3.5, FREAK 0.15 and 0.16) plus one ~6 KB browser script, tested on the LLVM and C backends.
- Write komas in FREAK or as Razor-like `.koma` templates; pages with `:id` captures and in-place `travel`; many live tabs on 0.16 + hyakki.
- A click on one counter sends one text patch. Removing an item from a keyed list sends a remove and a reorder, not new HTML.
- Pages are prerendered: they read fine before the script loads.
- Every koma can be tested without a browser.

## Install

```sh
freak hangar add kamishibai ^0.2.0
```

```toml
[dependencies]
akuma = "^0.10.0"
kamishibai = "^0.2.0"
```

## Quick start

A whole app: one page with a counter.

```fk
use akuma::{summon, unleash_rift, rift_awake, rift_next, ritual_next, ritual_kin, finish, reply_text, Offering}
use kamishibai::{Koma, kamishibai_bind, scene, kamishibai_answer, act, acting}
use kamishibai::{koma_name, el, shut, ink, cue, cued, hold_int, stir_int}

task counter(k: Koma) -> void {
    pilot mut count = hold_int(k, "count", 0)
    if cued(k, "bump") { count = stir_int(k, "count", count + 1) }
    el(k, "p")
    ink(k, "Count: " + word_from_int(count))
    shut(k)
    el(k, "button")
    cue(k, "click", "bump")
    ink(k, "+1")
    shut(k)
}

task stage(k: Koma) -> void {
    when koma_name(k) {
        "counter" -> { counter(k) }
    }
}

task switchboard(o: Offering) -> void {
    when ritual_kin(o) {
        "kamishibai" -> {
            pilot ito = kamishibai_answer(o)
            repeat while act(ito) { stage(acting(ito)) }
        }
        _ -> { reply_text(o, 404, "not here") }
    }
}

task main() {
    pilot app = summon()
    pilot show = kamishibai_bind(app)
    scene(show, "/", "counter")
    pilot rift = unleash_rift(app, "127.0.0.1", 8090)
    repeat while rift_awake(rift) {
        pilot o = rift_next(rift)
        repeat while ritual_next(o) { switchboard(o) }
        finish(o)
    }
}
```

`freak run`, open http://127.0.0.1:8090 and click. Each click travels up the socket, the server redraws the counter, compares the new card with the old one, and sends back `["x",3,0,"Count: 1"]`: set the text of node 3's first child.

## Where to next

- [Komas and the stage](02-komas-and-the-stage.md): how a component works.
- [Drawing](03-drawing.md): elements, attributes, text, lists.
- [State, cues and binding](04-state-cues-and-binding.md): making things react.
- [Panels and gifts](05-panels-and-gifts.md): komas inside komas.
- [Serving it](06-serving-it.md): the akuma side, one tab or many.
- [Pages and travel](07-pages-and-travel.md): `:id` scenes and navigation without a page load.
- [.koma templates](08-koma-templates.md): Razor-like templates and the press.
- [Testing without a browser](09-testing-without-a-browser.md).
- [The wire](10-the-wire.md): what goes over the socket.
- [Blazor phrasebook](11-blazor-phrasebook.md), [Limits and roadmap](12-limits-and-roadmap.md), [API reference](13-api-reference.md).
