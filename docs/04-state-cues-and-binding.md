# State, cues and binding

## State

State lives on the server, in the ito, per koma instance: two counters on one page have two counts.

| call | does |
|---|---|
| `hold_int(k, name, init)` | the current value; stores `init` the first time |
| `hold_word`, `hold_bool` | the same for words and bools |
| `stir_int(k, name, v)` | writes `v`, redraws the koma if it changed, gives `v` back |
| `stir_word`, `stir_bool` | the same |
| `hold_words(k, name)` / `stir_words(k, name, list)` | a `List<word>` (items can't contain `\n`) |

`stir` inside the koma's own draw doesn't start a second draw: the draw carries on with the value `stir` gave back. That's why the usual shape is `count = stir_int(k, "count", count + 1)`.

Keep big data in your own tables (or Postgres via [zou](https://hangar.freaklang.dev/units/zou/wiki/home)) and `hold` an id or a page number.

## Cues

`cue(k, event, name)` wires an event on the element just opened to a cue name. When the browser reports it, that koma draws again with `cued(k, name)` true.

| event | `cued_value(k)` |
|---|---|
| `click`, `dblclick` | `""` |
| `input`, `change` | the field's value (`"true"`/`"false"` for checkboxes) |
| `keydown` | the key (`"Enter"`, `"a"`, …) |
| `submit` | the form, urlencoded (the page doesn't reload) |
| `focus`, `blur` | the field's value |

`cue_key(k, "Enter", "add")` is a keydown cue for one key only. `cued_key(k)` is the `key` of the element the event came from (or its nearest keyed ancestor, or the panel key the koma was drawn with), which is how one cue serves a whole list:

```fk
if cued(k, "drop") { remove(cued_key(k)) }
...
el(k, "li")
key(k, item)
ink(k, item)
el(k, "button")
cue(k, "click", "drop")
ink(k, "x")
shut(k)
shut(k)
```

## Binding

`bind(k, name)` on an `<input>` or `<textarea>` shows word state `name` and writes it back as you type, with no cue of your own. `bind_check(k, name)` does the same for a checkbox and bool state. The server doesn't echo your own typing back into the field, and a slow reply never rewinds what you're still typing.

```freak
use akuma::{summon, akuma_quiet}
use kamishibai::{Koma, Ito, kamishibai_on, scene, act, acting, ito_fake, ito_html, ito_frame, fake_input, fake_cue}
use kamishibai::{koma_name, el, shut, attr, ink, el_ink, cue_key, cued, hold_word, stir_word, hold_words, stir_words, bind}

task sorties(k: Koma) -> void {
    pilot mut items = hold_words(k, "items")
    if cued(k, "add") {
        pilot draft = hold_word(k, "draft", "")
        if draft != "" {
            items.push(draft)
            stir_words(k, "items", items)
        }
        pilot cleared = stir_word(k, "draft", "")
    }
    el(k, "input")
    bind(k, "draft")
    cue_key(k, "Enter", "add")
    shut(k)
    el(k, "ul")
    for each i in 0..items.length() { el_ink(k, "li", items[i]) }
    shut(k)
}

task stage(k: Koma) -> void {
    when koma_name(k) { "sorties" -> { sorties(k) } }
}

task pump(ito: Ito) -> void {
    repeat while act(ito) { stage(acting(ito)) }
}

task main() {
    pilot app = summon()
    akuma_quiet(app)
    pilot show = kamishibai_on(app)
    scene(show, "/", "sorties")
    pilot ito = ito_fake(show, "/")
    pump(ito)
    fake_input(ito, "draft", "Operation Ouka")
    pump(ito)
    say "after typing: " + ito_frame(ito)
    fake_cue(ito, "add", "Enter")
    pump(ito)
    say "after Enter:  " + ito_frame(ito)
    say ito_html(ito)
}
```

```text
after typing: {"n":0,"p":[["h",0,"\u003cinput data-ks=\"1\" value=\"\" data-ks-e=\"input keydown\">\u003cul data-ks=\"2\">\u003c/ul>"]]}
after Enter:  {"n":2,"p":[["a",1,"value",""],["h",2,"\u003cli data-ks=\"3\">Operation Ouka\u003c/li>"]]}
<input data-ks="1" value="" data-ks-e="input keydown"><ul data-ks="2"><li data-ks="3">Operation Ouka</li></ul>
```

Typing sent no patch (the browser already shows what you typed), so the "after typing" frame is still the first one. Enter cleared the field and added the item. These items have no `key`, so the list changes by position: an unkeyed list going from zero to one item gets new HTML.
