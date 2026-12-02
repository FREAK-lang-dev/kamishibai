# Drawing

A draw builds a **card**: a flat list of open, attribute, cue, text and close steps. kamishibai turns the first card into HTML and every later one into patches.

| call | does |
|---|---|
| `el(k, tag)` … `shut(k)` | an element and its end. (`done` is a FREAK keyword, hence `shut`.) |
| `attr(k, name, value)` | an attribute, right after `el` |
| `cls(k, names)` | `class="..."` (call once; space-separate several names) |
| `key(k, id)` | a list key, right after `el` |
| `ink(k, text)` | text, always HTML-escaped; `""` draws nothing |
| `ink_raw(k, html)` | HTML you trust, not escaped |
| `el_ink(k, tag, text)` | `el` + `ink` + `shut` |
| `stage_title(k, title)` | the browser tab's title |

Attributes and cues go **right after `el`**, before any child. `on...` attributes and `data-ks...` are refused (use `cue` for events). Void tags (`input`, `br`, `img`, `hr`, `meta`, `link`, …) get no end tag, but still need `shut(k)` in your code.

You can see what a koma draws with a fake ito (see [Testing without a browser](09-testing-without-a-browser.md)):

```freak
use akuma::{summon, akuma_quiet}
use kamishibai::{Koma, Ito, kamishibai_on, scene, act, acting, ito_fake, ito_html}
use kamishibai::{koma_name, el, shut, attr, cls, ink, el_ink, stage_title}

task card(k: Koma) -> void {
    stage_title(k, "pilot card")
    el(k, "article")
    cls(k, "card hype")
    el_ink(k, "h2", "Takeru Shirogane")
    el(k, "p")
    ink(k, "Callsign: ")
    el_ink(k, "strong", "Valkyrie 4")
    ink(k, " (A-01 & friends <3)")
    shut(k)
    el(k, "img")
    attr(k, "src", "/takeru.png")
    attr(k, "alt", "Takeru")
    shut(k)
    shut(k)
}

task stage(k: Koma) -> void {
    when koma_name(k) { "card" -> { card(k) } }
}

task main() {
    pilot app = summon()
    akuma_quiet(app)
    pilot show = kamishibai_on(app)
    scene(show, "/", "card")
    pilot ito = ito_fake(show, "/")
    repeat while act(ito) { stage(acting(ito)) }
    say ito_html(ito)
}
```

```text
<article data-ks="1" class="card hype"><h2 data-ks="2">Takeru Shirogane</h2><p data-ks="3">Callsign: <strong data-ks="4">Valkyrie 4</strong> (A-01 &amp; friends &lt;3)</p><img data-ks="5" src="/takeru.png" alt="Takeru"></article>
```

The `data-ks` numbers are node ids: patches name nodes by them.

## Lists and keys

Draw a list with a loop. Give each item a `key` when items can move, appear or disappear: a keyed item keeps its DOM node (and its focus, its scroll position, its child komas' state) when the list changes, and kamishibai sends removes, inserts and one reorder instead of new HTML.

```fk
el(k, "ul")
for each i in 0..items.length() {
    el(k, "li")
    key(k, items[i])
    ink(k, items[i])
    shut(k)
}
shut(k)
```

Without keys, kamishibai matches children by position. That's right for fixed layouts; for lists it means more patches when items move.

## Raw HTML

`ink_raw(k, html)` puts your HTML in as-is, for markup you made yourself (an [emaki](https://hangar.freaklang.dev/units/emaki/wiki/home) Markdown render, an SVG icon). Never pass it anything a visitor typed. Because kamishibai can't see inside raw HTML, a change to an element with raw children replaces that element's children whole.
