# Testing without a browser

`ito_fake(show, target)` opens a scene with no socket behind it. Draw it with the usual pump, poke it, and read back the HTML and the patches it would have sent. It's the kamishibai twin of akuma's `offering_fake`.

| call | does |
|---|---|
| `ito_fake(show, "/path?query")` | a thread for that scene |
| `fake_cue(ito, cue, value)` | fires the first element (in drawing order) with that cue |
| `fake_cue_at(ito, cue, key, value)` | the one inside the list item or panel keyed `key` |
| `fake_input(ito, name, text)` | types into the input bound to `name` |
| `fake_check(ito, name, on_off)` | ticks the checkbox bound to `name` |
| `ito_html(ito)` | the page body as the browser would have it now |
| `ito_frame(ito)` | the last patch frame (JSON) |
| `ito_frames(ito)` | how many frames have been sent |
| `ito_komas(ito)` | how many komas are on stage |
| `kamishibai_show(i)` | the `i`-th show (0 for most apps), when your test only has the app |

Run the pump after every poke: the poke only queues the redraw.

```freak
use std::test::{test_assert}
use akuma::{summon, akuma_quiet}
use kamishibai::{Koma, Ito, kamishibai_on, scene, act, acting, ito_fake, ito_html, ito_frame, fake_cue_at}
use kamishibai::{koma_name, el, shut, ink, cue, cued, hold_int, stir_int, panel, gifted_int, gift_int}

task gauge(k: Koma) -> void {
    pilot mut fuel = hold_int(k, "fuel", gifted_int(k, "start", 50))
    if cued(k, "refuel") { fuel = stir_int(k, "fuel", fuel + 10) }
    el(k, "p")
    ink(k, "fuel " + word_from_int(fuel))
    el(k, "button")
    cue(k, "click", "refuel")
    ink(k, "refuel")
    shut(k)
    shut(k)
}

task bay(k: Koma) -> void {
    panel(k, "gauge", "takemi")
    gift_int(k, "start", 80)
    shut(k)
    panel(k, "gauge", "shiranui")
    gift_int(k, "start", 40)
    shut(k)
}

task stage(k: Koma) -> void {
    when koma_name(k) {
        "bay" -> { bay(k) }
        "gauge" -> { gauge(k) }
    }
}

task pump(ito: Ito) -> void {
    repeat while act(ito) { stage(acting(ito)) }
}

task main() {
    pilot app = summon()
    akuma_quiet(app)
    pilot show = kamishibai_on(app)
    scene(show, "/", "bay")
    pilot ito = ito_fake(show, "/")
    pump(ito)
    test_assert("refuel found", fake_cue_at(ito, "refuel", "shiranui", ""))
    pump(ito)
    test_assert("shiranui refuelled", ito_html(ito).contains("fuel 50"))
    test_assert("takemi untouched", ito_html(ito).contains("fuel 80"))
    say ito_frame(ito)
}
```

```text
{"n":1,"p":[["x",5,0,"fuel 50"]]}
```

One text patch for the one gauge that changed. Put suites like this under `[tests]` in `hangar.toml` and run `freak test` (and `freak test --c` for the C backend).
