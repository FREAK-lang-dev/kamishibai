# Panels and gifts

A koma draws another koma with `panel(k, name, key)` … `shut(k)`. In between, it can hand the child **gifts** (Blazor's parameters):

```fk
panel(k, "gauge", "shiranui")
gift_word(k, "unit", "Shiranui")
gift_int(k, "start", 40)
shut(k)
```

The child reads them with `gifted_word(k, "unit", "?")`, `gifted_int(k, "start", 0)`, `gifted_bool(...)`, giving a fallback for when the parent didn't send one.

- **Each panel is its own koma instance**, with its own state, found again by `(name, key)` on the next draw. `key` `""` means "by position among panels of this name".
- **A child redraws only when it has to**: its own cue fired, its own state was stirred, or a gift it got changed. A parent redraw with the same gifts leaves its children alone.
- **A child is wrapped** in a `<ks-koma>` element with `display: contents`, so it doesn't affect your layout.
- **Leaving:** when a parent stops drawing a panel, the child gets one last run with `cued(k, "curtain")` (draw nothing; release whatever you held outside kamishibai), then its state is gone. `debut(k)` is true on a koma's first draw.

```freak
use akuma::{summon, akuma_quiet}
use kamishibai::{Koma, Ito, kamishibai_on, scene, act, acting, ito_fake, ito_html, ito_frame, fake_cue, ito_komas}
use kamishibai::{koma_name, koma_key, el, shut, ink, cue, cued, debut, hold_int, stir_int, panel, gift_word, gifted_word}

task badge(k: Koma) -> void {
    if debut(k) { say "debut: " + koma_key(k) }
    if cued(k, "curtain") {
        say "curtain: " + koma_key(k)
        give back
    }
    el(k, "li")
    ink(k, gifted_word(k, "name", "?"))
    shut(k)
}

task squad(k: Koma) -> void {
    pilot mut size = hold_int(k, "size", 3)
    if cued(k, "shrink") { size = stir_int(k, "size", size - 1) }
    pilot names = ["Takeru", "Meiya", "Chizuru"]
    el(k, "ul")
    for each i in 0..size {
        panel(k, "badge", names[i])
        gift_word(k, "name", names[i])
        shut(k)
    }
    shut(k)
    el(k, "button")
    cue(k, "click", "shrink")
    ink(k, "shrink")
    shut(k)
}

task stage(k: Koma) -> void {
    when koma_name(k) {
        "squad" -> { squad(k) }
        "badge" -> { badge(k) }
    }
}

task pump(ito: Ito) -> void {
    repeat while act(ito) { stage(acting(ito)) }
}

task main() {
    pilot app = summon()
    akuma_quiet(app)
    pilot show = kamishibai_on(app)
    scene(show, "/", "squad")
    pilot ito = ito_fake(show, "/")
    pump(ito)
    say "komas: " + word_from_int(ito_komas(ito))
    fake_cue(ito, "shrink", "")
    pump(ito)
    say "komas: " + word_from_int(ito_komas(ito))
    say ito_frame(ito)
}
```

```text
debut: Takeru
debut: Meiya
debut: Chizuru
komas: 4
curtain: Chizuru
komas: 3
{"n":1,"p":[["r",6],["k",1,[2,4]]]}
```

Chizuru's panel went away: one curtain run, one `["r", id]` patch for its wrapper and a reorder of what's left (the panels are keyed by name). Takeru and Meiya weren't redrawn.
