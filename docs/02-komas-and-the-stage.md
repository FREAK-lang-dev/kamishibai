# Komas and the stage

A **koma** is a task that takes a `Koma` and draws. kamishibai calls it every time that koma needs drawing: on its first appearance, after one of its cues fires, after it stirs its own state from outside a draw, or when its parent gives it a new gift.

Every draw follows the same order, immediate-mode style (like freak-ui):

1. **Read state** with `hold_*`.
2. **React to cues**: `if cued(k, "bump") { ... stir_* ... }`.
3. **Draw** with `el` / `ink` / `shut` and friends.

Nothing survives between draws except what you `hold`. There's no widget object to keep around and no handler method to register: the koma *is* the handler.

```fk
task gauge(k: Koma) -> void {
    pilot mut fuel = hold_int(k, "fuel", 50)                    -- 1. state
    if cued(k, "burn") and fuel > 0 { fuel = stir_int(k, "fuel", fuel - 10) }   -- 2. cues
    el(k, "div")                                                -- 3. draw
    ink(k, "fuel: " + word_from_int(fuel) + "%")
    el(k, "button")
    cue(k, "click", "burn")
    ink(k, "burn")
    shut(k)
    shut(k)
}
```

## The stage

FREAK 0.15 (V3.5) can't pass a task around as a value, so kamishibai can't call your koma tasks directly. Instead it hands you a `Koma` and you send it to the right task by name. That switchboard is your **stage**:

```fk
task stage(k: Koma) -> void {
    when koma_name(k) {
        "bay" -> { bay(k) }
        "gauge" -> { gauge(k) }
        "pilot_row" -> { pilot_row(k) }
    }
}
```

It's the same trick akuma uses for rites. One stage serves every scene, every child koma and every test. On V4, with task values and closures, the stage goes away.

## The pump

The stage is driven by a three-call loop that you write once:

```fk
pilot ito = perform(o)                          -- start: a page, the script, or a live socket
repeat while act(ito) { stage(acting(ito)) }    -- draw whatever needs drawing
```

`act` is where the work happens: it picks the next koma to draw, and between turns it diffs the cards, sends the patches and (on a live socket) waits for the browser's next event. It gives back `false` when the page has been sent or the tab has closed.

## What a koma knows about itself

| call | gives |
|---|---|
| `koma_name(k)` | the name it was drawn as (`"gauge"`) |
| `koma_key(k)` | the key its parent drew it with (`"shiranui"`, or `"~0"` for "by position") |
| `debut(k)` | `true` on its first draw |
| `cued(k, "curtain")` | `true` on its last run, when its parent stopped drawing it |
| `scene_path(k)`, `scene_query(k, name)` | the page URL the scene was opened at |

## Hand-written counter

```fk
use akuma::{Akuma, Offering, summon, unleash_rift, rift_awake, rift_next, ritual_next, ritual_kin, finish, reply_text}
use kamishibai::{Koma, kamishibai_bind, scene, kamishibai_answer, act, acting}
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
    when ritual_kin(o) {
        "kamishibai" -> {
            pilot ito = kamishibai_answer(o)                -- the page, the script, or the live socket
            repeat while act(ito) { stage(acting(ito)) }    -- draws komas until the tab closes
        }
        _ -> { reply_text(o, 404, "not here") }             -- your own rites
    }
}

task main() {
    pilot app = summon()
    pilot show = kamishibai_bind(app)      -- an akuma kenzoku: /_ks/kamishibai.js and the /_ks/ito socket
    scene(show, "/", "counter")            -- GET / shows the counter koma
    pilot rift = unleash_rift(app, "127.0.0.1", 8090)
    repeat while rift_awake(rift) {
        pilot o = rift_next(rift)
        repeat while ritual_next(o) { switchboard(o) }
        finish(o)
    }
}
```

This shows the Akuma switchboard, stage loop and card builder calls that sit behind a template. A click changes the counter state and sends a text patch.

kamishibai is an akuma 0.10 **kenzoku** (plugin): its rites are named
`kamishibai:...`, so `ritual_kin(o)` routes them. The arm runs the pump
itself because V3.5 has no task values. (`kamishibai_on`, `kamishibai_rite`
and `perform` from 0.1 still work.)
