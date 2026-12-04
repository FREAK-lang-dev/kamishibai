# .koma templates

A `.koma` file is the template way to write komas. It reads like HTML with a few `@` lines on top, in the spirit of Razor: state, cues and gifts are declared up front, and the markup underneath says what to draw.

kamishibai never parses templates while your app runs. A small tool, **the press**, turns every `.koma` file in a folder into one ordinary FREAK module, with one koma task per template plus `press_stage(k)`, a ready-made stage that draws any of them. You commit that module next to the templates and build it like any other FREAK code.

```text
komas/*.koma  --press_dir-->  src/komas.fk  --freak build-->  your app
```

Templates and hand-written komas mix freely. A pressed koma is made of the same calls you'd write yourself (see [Drawing](03-drawing.md), [State, cues and binding](04-state-cues-and-binding.md) and [Panels and gifts](05-panels-and-gifts.md)), so you can read the generated file, step through it, and keep a few komas in plain FREAK when that's easier.

Templates need kamishibai 0.2 or later. Everything on this page was checked on kamishibai 0.3.0 with FREAK 0.16.0.

## The shape of a file

The press reads a `.koma` file line by line. Each line is one of four things:

- **A directive**: a line starting with `@`, such as `@koma`, `@hold` or `@if`. `@--` starts a comment.
- **A closer**: a line that's just `}`, or `} @else {` / `} @else if cond {`.
- **FREAK code**: every line inside an `@cue` or `@code` block, up to its lone `}`.
- **Markup**: anything else. HTML tags with attributes and `{holes}`.

One file can hold several komas: each `@koma name` starts a new one and ends the one before. A typical koma is laid out top to bottom like a hand-written one:

```text
@-- comments start with @--
@koma counter                  <- the koma's name
@gift int start = 0            <- what the parent hands it
@hold int count = start        <- its own state
@cue bump { stir count = count + 1 }    <- what happens on an event
<p>Count: {count}</p>          <- what it draws
<button @click="bump">+1</button>
```

That's the order the koma runs in on every draw, too: read gifts and state, react to the cue that fired, then draw. Nothing survives between draws except what you `@hold`.

## Directives

| directive | does | becomes |
|---|---|---|
| `@koma name` | starts a koma (letters, digits, `_`) | `task name_koma(k: Koma) -> void` |
| `@use path::{a, b}` | an extra import, for the whole module | a `use` line |
| `@gift int\|word\|bool name = fallback` | a value from the parent | `pilot name = gifted_*(k, "name", fallback)` |
| `@hold int\|word\|bool name = init` | state kept for this koma in this tab | `pilot mut name = hold_*(k, "name", init)` |
| `@hold words name` | a `List<word>` of state | `pilot mut name = hold_words(k, "name")` |
| `@cue name { ... }` | runs when the cue `name` fired | `if cued(k, "name") { ... }` |
| `@code stmt` | one line of FREAK, as written | the line |
| `@code { ... }` | several lines of FREAK | `if true { ... }` (locals stay inside) |
| `@title expr` | the tab's title | `stage_title(k, expr)` |
| `@if cond {`, `} @else if cond {`, `} @else {`, `}` | conditional markup | `if` / `else` |
| `@each x in list {` ... `}` | repeated markup | `for each` |
| `@-- text` | a comment | nothing |

Some details that matter:

- `@cue` and `@code` blocks are FREAK, written as you would in a `.fk` file. A block can sit on one line (`@cue bump { stir count = count + 1 }`) or span lines and end at a lone `}`.
- Inside them, `stir name = expr` writes a hold and redraws: it becomes `name = stir_int(k, "name", expr)` (or `_word`, `_bool`). For a `words` hold, change the list, then `stir names = names`.
- Holds default to `0`, `""`, `false` or an empty list when you leave out `= init`. An init can use gifts: `@hold int count = start`. The init only counts on the first draw.
- `@cue curtain { ... }` is the koma's last run before its parent stops drawing it. Put `give back` at the end to draw nothing.
- Inside a koma, `k` is the `Koma`, so any kamishibai call works in code and holes: `cued_key(k)`, `koma_key(k)`, `scene_param(k, "id")`, `debut(k)`.
- The pressed module imports the drawing, state, gift and travel calls for you. For anything else, add `@use` lines, such as `@use kamishibai::{cued_form, errand}` or `@use akuma::{form_must}`.

## Markup, holes and attributes

| in markup | does | becomes |
|---|---|---|
| `<tag attr="text">` ... `</tag>` | an element | `el`, `attr`, ..., `shut` |
| `<br>`, `<input ...>`, `<img .../>` | void and self-closed elements | no closing tag needed |
| `{expr}` | text, HTML-escaped | `ink(k, expr)` |
| `{!expr}` | trusted HTML, not escaped | `ink_raw(k, expr)` |
| `\{` and `\}` | literal braces | `{` and `}` |
| `attr="a {x} b"` | an attribute with holes | `attr(k, "attr", "a " + x + " b")` |
| `?disabled="{cond}"` | the attribute only while `cond` is true | `if cond { attr(k, "disabled", "") }` |
| `@click="name"` | a cue on an event | `cue(k, "click", "name")` |
| `@keydown:Enter="name"` | a cue on one key | `cue_key(k, "Enter", "name")` |
| `@bind="draft"` | two-way text input bound to a `word` hold | `bind(k, "draft")` |
| `@check="done"` | a checkbox bound to a `bool` hold | `bind_check(k, "done")` |
| `@key="{id}"` | a list key, so the node keeps its place | `key(k, id)` |
| `@travel="/p/{id}"` | a link that travels to another scene | `travel_link(k, "/p/" + id)` |
| `<koma:badge name="{n}" @key="{id}"/>` | a child koma with gifts | `panel`, `gift_*`, `shut` |
| `<!-- ... -->` | an HTML comment | nothing |

The events are `click`, `dblclick`, `input`, `change`, `submit`, `keydown`, `focus` and `blur`.

How holes turn into text:

- A hole that is just the name of an `int` or `bool` hold or gift is turned into a word for you: `{count}` shows `3`, `{done}` shows `true`. Any other expression has to be a word already, so write `{word_from_int(names.length())}`, not `{names.length()}`.
- In a gift on `<koma:...>`, the child's own `@gift` line decides the type. `count="{n}"` sends `gift_int(k, "count", n)` when the child says `@gift int count`, and a word otherwise. Attributes are typed even when the child is in another `.koma` file.
- Whitespace runs inside text become one space. Whitespace that starts or ends with a line break goes away, like Blazor, so indent your markup freely.
- The press looks for tags before it looks for holes, so a hole can't hold a literal `<tag`. Name the HTML in `@code` first and ink that: `@code pilot stamp = "<b>hi</b>"`, then `{!stamp}`.
- An attribute value ends at its closing quote. When the expression needs `"`, quote the attribute with `'`, or compute it in `@code` first.

## A whole example: the sortie board

A small app with three templates: a page of sorties you can enlist with a form, filter, refuel, launch and scrub, plus a briefing page for each sortie. Each sortie card is its own koma with its own state. It runs on FREAK 0.16.0 and uses the single-tab server loop from [Serving it](06-serving-it.md).

The same files are in the repo as [examples/sortie-board](../examples/sortie-board), where CI runs its test. There it depends on kamishibai by path instead of `^0.3.0`.

```text
sortie-board/
  hangar.toml
  komas/
    board.koma       the page at /
    sortie.koma      one card, drawn by the board for each sortie
    briefing.koma    the page at /sorties/:id
  src/
    komas.fk         written by the press; commit it
    bay.fk           the app, the stage and the switchboard
    main.fk          press or serve
  tests/
    board_test.fk
```

### hangar.toml

```toml
[project]
name = "sortie-board"
version = "0.1.0"
kind = "app"
entry = "src/main.fk"

[modules]
komas = "src/komas.fk"
bay = "src/bay.fk"

[tests]
board = "tests/board_test.fk"

[dependencies]
akuma = "^0.10.0"
kamishibai = "^0.3.0"
```

### komas/board.koma

The page. It holds the sortie list as three `words` lists side by side (name, fuel, id), reads new sorties from a submitted form, and draws one `<koma:sortie>` per entry.

```text
@-- The front page: enlist sorties with a form, filter them, scrub them.
@-- Each sortie card is its own koma (komas/sortie.koma) with its own state.
@use akuma::{form_must, form_int, offering_release}
@use kamishibai::{cued_form}

@koma board
@title "Sortie board"
@hold words names
@hold words fuels
@hold words ids
@hold int next_id = 1
@hold word draft
@hold word search
@hold bool gauges = true
@hold word note

@cue enlist {
    pilot sheet = cued_form(k)
    pilot callsign = form_must(sheet, "callsign").trim()
    pilot fuel = form_int(sheet, "fuel", 50)
    offering_release(sheet)
    if callsign == "" {
        stir note = "A sortie needs a callsign."
    } else {
        names.push(callsign)
        fuels.push(word_from_int(fuel))
        ids.push(word_from_int(next_id))
        stir names = names
        stir fuels = fuels
        stir ids = ids
        stir next_id = next_id + 1
        stir draft = ""
        stir note = ""
    }
}

@cue scrub {
    pilot mut kept_names: List<word> = []
    pilot mut kept_fuels: List<word> = []
    pilot mut kept_ids: List<word> = []
    for each i in 0..ids.length() {
        if ids[i] != cued_key(k) {
            kept_names.push(names[i])
            kept_fuels.push(fuels[i])
            kept_ids.push(ids[i])
        }
    }
    stir names = kept_names
    stir fuels = kept_fuels
    stir ids = kept_ids
}

<h1>Sortie board</h1>
<form class="enlist" @submit="enlist">
  <input name="callsign" placeholder="callsign" aria-label="Callsign" @bind="draft">
  <input name="fuel" type="number" min="0" max="100" value="60" aria-label="Fuel">
  <button>Enlist</button>
</form>
@if note != "" {
<p class="note" role="alert">{note}</p>
}
<p class="tools">
  <input placeholder="filter by callsign" aria-label="Filter" @bind="search">
  <label><input type="checkbox" @check="gauges"> fuel gauges</label>
</p>
<ul class="sorties">
@each i in 0..ids.length() {
  @code pilot hide = search != "" and not names[i].to_lower().contains(search.to_lower())
  <li @key="{ids[i]}" ?hidden="{hide}">
    <koma:sortie @key="{ids[i]}" callsign="{names[i]}" fuel="{fuels[i].to_int()}" gauges="{gauges}"/>
    <button class="scrub" @click="scrub">Scrub</button>
  </li>
}
</ul>
@if ids.length() == 0 {
<p class="empty">No sorties yet. Enlist one above.</p>
} @else {
<p class="count">{word_from_int(ids.length())} on the board</p>
}
```

### komas/sortie.koma

One card. The board gives it a callsign, a starting fuel and whether to show gauges. Its tank and launch state belong to the card, so refuelling one sortie redraws only that card.

```text
@-- One sortie card. The board hands it gifts; tank and launched are its own.
@koma sortie
@gift word callsign = "?"
@gift int fuel = 50
@gift bool gauges = true
@hold int tank = fuel
@hold bool launched

@cue refuel {
    pilot mut topped = tank + 25
    if topped > 100 { topped = 100 }
    stir tank = topped
}
@cue launch {
    stir tank = tank - 40
    stir launched = true
}
@cue curtain {
    say "sortie " + callsign + " scrubbed"
    give back
}

<article class="sortie">
  <h2><a @travel="/sorties/{koma_key(k)}">{callsign}</a></h2>
  @if gauges {
  <p><meter min="0" max="100" value="{tank}"></meter> {tank}%</p>
  }
  @if launched {
  <p class="airborne">Airborne.</p>
  } @else {
  <button @click="refuel" ?disabled="{tank >= 100}">Refuel</button>
  <button @click="launch" ?disabled="{tank < 40}">Launch</button>
  }
</article>
```

### komas/briefing.koma

A scene of its own at `/sorties/:id`. A travel starts the new scene fresh, so the briefing only knows the id in its URL.

```text
@-- /sorties/:id is a page of its own. Travel starts it fresh, so all it
@-- knows is the id in the URL.
@koma briefing
@code pilot id = scene_param(k, "id")
@code pilot stamp = "<strong>CLASSIFIED</strong>"
@code pilot mut orders = "Hold position."
@code {
    pilot all = ["Escort the supply convoy.", "Sweep the eastern ridge.", "Hold the line at Yokohama."]
    pilot n = id.to_int()
    if n > 0 { orders = all[(n - 1) % all.length()] }
}
@title "Sortie " + id

<nav><a @travel="/">back to the board</a></nav>
<h1>Sortie {id}</h1>
<p class="stamp">{!stamp}</p>
<p class="orders">Orders: {orders}</p>
<p>Literal braces need a backslash: \{id\} prints as text.</p>
```

### src/bay.fk

The app: kamishibai bound to akuma, one scene per page, and the stage. `press_stage` draws every pressed koma and gives back `false` for any other name, so hand-written komas go in front of it.

```fk
-- The app: kamishibai bound to akuma, two scenes, and one stage.
use akuma::{Akuma, Offering, summon, ritual_kin, reply_text}
use kamishibai::{Koma, koma_name, kamishibai_bind, kamishibai_answer, kamishibai_title, kamishibai_head, scene, act, acting}
use self::komas::{press_stage}

task build_app() -> Akuma {
    pilot app = summon()
    pilot show = kamishibai_bind(app)
    kamishibai_title(show, "Sortie board")
    kamishibai_head(show, "<style>body\{font:16px system-ui,sans-serif;max-width:34rem;margin:2rem auto\}.sorties li\{list-style:none;margin:.5rem 0\}.note\{color:#b00\}</style>")
    scene(show, "/", "board")
    scene(show, "/sorties/:id", "briefing")
    give back app
}

-- press_stage draws every pressed koma; add hand-written ones in front of it.
task stage(k: Koma) -> void {
    if not press_stage(k) { say "no koma called " + koma_name(k) }
}

task switchboard(o: Offering) -> void {
    when ritual_kin(o) {
        "kamishibai" -> {
            pilot ito = kamishibai_answer(o)
            repeat while act(ito) { stage(acting(ito)) }
        }
        _ -> { reply_text(o, 404, "nothing here") }
    }
}
```

### src/main.fk

One program does both jobs: with `KS_PRESS=1` it presses the templates and stops, otherwise it serves.

```fk
use akuma::{unleash_rift, rift_awake, rift_error, rift_next, ritual_next, finish}
use kamishibai::{press_dir}
use self::bay::{build_app, switchboard}

-- KS_PRESS=1 freak run    press komas/*.koma into src/komas.fk, then stop
-- freak run               serve on http://127.0.0.1:8092 (one tab at a time)
task main() {
    if process::env("KS_PRESS") == "1" {
        if press_dir("komas", "src/komas.fk") < 0 { process::exit(1) }
        give back
    }
    pilot rift = unleash_rift(build_app(), "127.0.0.1", 8092)
    if rift_error(rift) != "" {
        say rift_error(rift)
        process::exit(1)
    }
    say "sortie board on http://127.0.0.1:8092"
    repeat while rift_awake(rift) {
        pilot o = rift_next(rift)
        repeat while ritual_next(o) { switchboard(o) }
        finish(o)
    }
}
```

For more than one tab at a time, serve with the Hyakki loop on [Serving it](06-serving-it.md).

### Press it

`src/bay.fk` imports `src/komas.fk`, so the very first build needs that module to exist before the press has written it. Start it as a stub:

```fk
use kamishibai::{Koma}
task press_stage(k: Koma) -> bool { give back false }
```

Then install, press and serve:

```sh
freak hangar install
KS_PRESS=1 freak run --c --O0
freak run --c --O0
```

```text
press: 3 koma(s) from 3 file(s) -> src/komas.fk
```

After that, the loop is: edit a `.koma` file, `KS_PRESS=1 freak run`, `freak run`. The press sorts files by name and writes nothing at all if any template has a problem.

The press runs inside your app, so the app has to compile first. If a template presses into FREAK that doesn't compile (say a `{hole}` that isn't a word), `KS_PRESS=1 freak run` fails before it can press the fixed template. Put the stub back (or `git checkout src/komas.fk`), fix the template and press again.

### What the press wrote

`src/komas.fk` is plain FREAK. Here is `sortie.koma` after pressing, unedited:

```fk
task sortie_koma(k: Koma) -> void {
    pilot callsign = gifted_word(k, "callsign", "?")
    pilot fuel = gifted_int(k, "fuel", 50)
    pilot gauges = gifted_bool(k, "gauges", true)
    pilot mut tank = hold_int(k, "tank", fuel)
    pilot mut launched = hold_bool(k, "launched", false)
    if cued(k, "refuel") {
        pilot mut topped = tank + 25
        if topped > 100 { topped = 100 }
        tank = stir_int(k, "tank", topped)
    }
    if cued(k, "launch") {
        tank = stir_int(k, "tank", tank - 40)
        launched = stir_bool(k, "launched", true)
    }
    if cued(k, "curtain") {
        say "sortie " + callsign + " scrubbed"
        give back
    }
    el(k, "article")
    attr(k, "class", "sortie")
    el(k, "h2")
    el(k, "a")
    travel_link(k, "/sorties/" + koma_key(k))
    ink(k, callsign)
    shut(k)
    shut(k)
    if gauges {
        el(k, "p")
        el(k, "meter")
        attr(k, "min", "0")
        attr(k, "max", "100")
        attr(k, "value", word_from_int(tank))
        shut(k)
        ink(k, " ")
        ink(k, word_from_int(tank))
        ink(k, "%")
        shut(k)
    }
    if launched {
        el(k, "p")
        attr(k, "class", "airborne")
        ink(k, "Airborne.")
        shut(k)
    } else {
        el(k, "button")
        cue(k, "click", "refuel")
        if tank >= 100 { attr(k, "disabled", "") }
        ink(k, "Refuel")
        shut(k)
        el(k, "button")
        cue(k, "click", "launch")
        if tank < 40 { attr(k, "disabled", "") }
        ink(k, "Launch")
        shut(k)
    }
    shut(k)
}
```

The board's `<koma:sortie .../>` line became this, inside the `for each`. The gift types come from `sortie.koma`'s `@gift` lines:

```fk
panel(k, "sortie", ids[i])
gift_word(k, "callsign", names[i])
gift_int(k, "fuel", fuels[i].to_int())
gift_bool(k, "gauges", gauges)
shut(k)
```

At the end of the module, `press_stage` sends each name to its task:

```fk
task press_stage(k: Koma) -> bool {
    when koma_name(k) {
        "board" -> { board_koma(k) }
        "briefing" -> { briefing_koma(k) }
        "sortie" -> { sortie_koma(k) }
        _ -> { give back false }
    }
    give back true
}
```

### Try it

Open http://127.0.0.1:8092/ and:

1. Click **Enlist** with an empty callsign: the note appears.
2. Enlist **Kestrel** with fuel 30 and **Valkyrie** with fuel 80 (Enter in the callsign box submits too). The callsign box clears itself because it's bound to `draft`, which the cue stirs back to `""`.
3. Kestrel's **Launch** starts disabled (under 40%). **Refuel** takes it to 55% and enables it. Only that card's patches go over the wire.
4. **Launch** Valkyrie: it says *Airborne.* and its buttons go away.
5. Type `kes` in the filter. Valkyrie's row is hidden, and still airborne when you clear the filter.
6. **Scrub** Kestrel: its card gets its curtain run, and the server prints `sortie Kestrel scrubbed`.
7. Click **Valkyrie** to travel to `/sorties/2`. The tab title becomes *Sortie 2*, and *CLASSIFIED* comes out bold because `{!stamp}` doesn't escape. **back to the board** starts the board fresh (see below).

This exact walk was run in headless Chromium against the build above.

### What each part shows

- **Typed gifts across files.** `fuel="{fuels[i].to_int()}"` becomes `gift_int` because `sortie.koma` says `@gift int fuel`. The press reads every file before writing any of them.
- **Two keys, on purpose.** `@key` on the `<li>` keeps each row's DOM node when the list changes. `@key` on `<koma:sortie>` keeps each card's state with its sortie. Without it, panels are matched by position, so scrubbing the first sortie would hand its tank to the next one.
- **The parent owns the list.** A child can't reach into its parent, so **Scrub** lives in the board's markup next to the panel. `cued_key(k)` gives the key of the `<li>` that was clicked.
- **`?hidden`, not `@if`, for filtering.** A panel that isn't drawn gets its curtain run and loses its state. Hiding the row keeps the card alive, which is why Valkyrie is still airborne after the filter clears.
- **`@code` inside `@each`** computes `hide` once per row, and it's a normal local in the generated loop.
- **Forms.** `@submit` sends every named field of the form. `cued_form(k)` gives an akuma `Offering`, read with akuma's form extractors and released after. See [Forms and live cues](14-live-features.md) for validation with `complain`.
- **Scenes start fresh.** Travel gives every koma its curtain, so the board's list is gone when you come back. Keep what should outlive a page in your own tables, keyed by something you hold (see [Pages and travel](07-pages-and-travel.md)).

### Test it without a browser

The test drives the same templates through `ito_fake` (see [Testing without a browser](09-testing-without-a-browser.md)). It also re-presses into a scratch file and fails if `src/komas.fk` is stale, so a forgotten press can't ship.

```fk
use std::test::{test_assert, test_assert_int}
use akuma::{akuma_quiet, offering_fake, offering_release, ritual_next, finish, reply_status_of, reply_body_of}
use kamishibai::{Ito, kamishibai_show, act, acting, ito_fake, ito_html, ito_frame, ito_komas, fake_cue, fake_cue_at, fake_input, fake_check, press_dir}
use self::bay::{build_app, stage, switchboard}

task read_all(path: word) -> word {
    pilot t = fs::read_ticket(path)
    pilot mut text = ""
    if fs::result_ok(t) { text = fs::result_word(t) }
    fs::result_release(t)
    give back text
}

task pump(ito: Ito) -> void {
    repeat while act(ito) { stage(acting(ito)) }
}

task main() {
    -- the committed src/komas.fk must match komas/*.koma
    test_assert_int("pressed", 3, press_dir("komas", "press-check.txt"))
    test_assert("src/komas.fk is fresh (KS_PRESS=1 freak run)", read_all("press-check.txt") == read_all("src/komas.fk"))

    pilot app = build_app()
    akuma_quiet(app)

    -- a briefing page, prerendered like a first visit
    pilot o = offering_fake(app, "GET", "/sorties/2", "")
    repeat while ritual_next(o) { switchboard(o) }
    finish(o)
    test_assert_int("page", 200, reply_status_of(o))
    test_assert("title", reply_body_of(o).contains("<title>Sortie 2</title>"))
    test_assert("orders", reply_body_of(o).contains("Sweep the eastern ridge."))
    test_assert("raw hole", reply_body_of(o).contains("<strong>CLASSIFIED</strong>"))
    test_assert("escaped braces", reply_body_of(o).contains("\{id\} prints as text"))
    offering_release(o)

    -- the board, live
    pilot ito = ito_fake(kamishibai_show(0), "/")
    pump(ito)
    test_assert("empty", ito_html(ito).contains("No sorties yet."))

    fake_cue(ito, "enlist", "callsign=&fuel=50")
    pump(ito)
    test_assert("note", ito_html(ito).contains("A sortie needs a callsign."))

    fake_input(ito, "draft", "Kestrel")
    pump(ito)
    fake_cue(ito, "enlist", "callsign=Kestrel&fuel=30")
    pump(ito)
    fake_cue(ito, "enlist", "callsign=Valkyrie&fuel=80")
    pump(ito)
    say "after enlisting: " + word_from_int(ito_komas(ito)) + " komas"
    test_assert_int("board + 2 sorties", 3, ito_komas(ito))
    test_assert("draft cleared", not ito_html(ito).contains("value=\"Kestrel\""))
    test_assert("Kestrel at 30%", ito_html(ito).contains("30%"))
    test_assert("low fuel can't launch", ito_html(ito).contains("disabled"))

    test_assert("refuel Kestrel", fake_cue_at(ito, "refuel", "1", ""))
    pump(ito)
    say "refuel frame: " + ito_frame(ito)
    test_assert("55%", ito_html(ito).contains("55%"))
    test_assert("now it can launch", not ito_html(ito).contains("disabled"))

    test_assert("launch Valkyrie", fake_cue_at(ito, "launch", "2", ""))
    pump(ito)
    test_assert("airborne", ito_html(ito).contains("Airborne."))

    fake_input(ito, "search", "kes")
    pump(ito)
    test_assert("Valkyrie hidden, not gone", ito_html(ito).contains("hidden") and ito_komas(ito) == 3)
    fake_input(ito, "search", "")
    pump(ito)

    fake_check(ito, "gauges", false)
    pump(ito)
    test_assert("no gauges", not ito_html(ito).contains("<meter"))

    test_assert("scrub Kestrel", fake_cue_at(ito, "scrub", "1", ""))
    pump(ito)
    test_assert_int("board + 1 sortie", 2, ito_komas(ito))
    test_assert("1 on the board", ito_html(ito).contains("1 on the board"))

    fake_cue(ito, "__travel:/sorties/2", "")
    pump(ito)
    test_assert("travelled", ito_html(ito).contains("Orders: Sweep the eastern ridge."))
    say "board: ok"
}
```

`freak test` (LLVM) and `freak test --c` both pass. Its output:

```text
press: 3 koma(s) from 3 file(s) -> press-check.txt
after enlisting: 3 komas
refuel frame: {"n":5,"p":[["a",40,"value","55"],["x",39,1," 55%"],["ra",42,"disabled"]]}
sortie Kestrel scrubbed
sortie Valkyrie scrubbed
board: ok
```

The refuel frame is the whole update for one click: the meter's `value`, the `55%` text, and `disabled` taken off Launch. The second curtain line is Valkyrie leaving when the test travels to the briefing.

## When the press complains

The press doesn't stop at the first mistake. It lists every problem as `file:line: problem`, and `press_dir` says them and writes nothing. This file has six:

```text
<p>stray</p>
@koma oops
@hold float speed = 1.5
@gift int
@cue go { stir speed = 2 }
<button @hover="go">go</button>
@if speed > 1 {
<p>fast</p>
```

```text
oops/oops.koma:1: markup before any @koma
oops/oops.koma:3: @hold type is int, word, bool or words, not 'float'
oops/oops.koma:4: @gift is @gift int|word|bool name = fallback
oops/oops.koma:5: stir speed: no @hold called speed
oops/oops.koma:6: unknown directive @hover on <button> (events: click dblclick input change submit keydown focus blur; also @key @bind @check @travel @keydown:Key)
oops/oops.koma:8: @koma oops ends with 1 block(s) still open
```

An unclosed block is reported on the line of the next `@koma`, or on the file's last line when none follows. To press without touching disk, `press_text(name, text)` gives back the module as a word, and `press_errors()` gives back the problems (`""` when there were none).

Mistakes inside FREAK (a typo in a `@cue` block, a hole of the wrong type) pass the press and show up when `freak build` compiles `src/komas.fk`, with line numbers from that file.

## Press calls

| call | does |
|---|---|
| `press_dir(dir, out_file)` | presses every `*.koma` in `dir`, sorted by name, into `out_file`. Gives back the number of komas, or `-1` after saying what's wrong |
| `press_text(name, text)` | presses one template from a word; `name` is used in messages |
| `press_sources(names, texts)` | the same for several templates at once |
| `press_errors()` | the last press's problems, one per line |
| `press_from(prefix)` | where the generated module imports kamishibai from (default `kamishibai`) |

The [Koma shrine](../examples/koma-shrine) in the repo is another app built from templates: a counter, a keyed roster and a page per pilot.
