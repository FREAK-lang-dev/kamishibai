# Primitives and hosts

kamishibai draws the same komas on more than one host:

| host | draws with | runs on | status |
|---|---|---|---|
| web | HTML / DOM in the browser | akuma (WebSocket per tab) | shipping |
| desktop web | HTML / DOM in Mado | [shoji](https://hangar.freaklang.dev/units/shoji), in-process | headless today, window with Mado |
| desktop native | cockpit widgets | cockpit | later |

## Primitives

Write komas with primitives and every host can show them:

```fk
task counter(k: Koma) -> void {
    pilot mut n = hold_int(k, "n", 0)
    if cued(k, "bump") { n = stir_int(k, "n", n + 1) }
    stack(k)
    heading(k, 1, "Hangar")
    text(k, "Count: " + word_from_int(n))
    row(k)
    button(k, "+1", "bump")
    link(k, "/log", "flight log")
    shut(k)
    field(k, "callsign", "callsign")
    checkbox(k, "armed", "armed")
    shut(k)
}
```

Containers (`box`, `row`, `stack`, `scroll`) end with `shut(k)`; put
`attr` and `key` right after opening them. The others open and close
themselves.

On HTML hosts a primitive is a normal tag with `data-kt`: `row` is
`<div data-kt="row">`, `button` is `<button data-kt="button">`,
`checkbox` is a `<label data-kt="check">` around an
`<input type="checkbox" data-kt="checkbox">`. The page carries default CSS
for the containers; override it with your own rules on `[data-kt=...]`.

`el`, `attr` and `ink_raw` keep working. They tie a koma to HTML hosts, and
`ito_portable(ito)` tells you where: `""` when everything on stage is
primitives, else something like `"<table> in report"`.

## Writing a host

A host runs the show in its own process, with no socket:

```fk
pilot ito = ito_host(show, "/")
repeat while act(ito) { stage(acting(ito)) }      -- the first draw
-- load host_page(ito) into your view
-- then, for each event from the view:
host_feed(ito, node, "click", "")                  -- data-ks id, event, value
repeat while act(ito) { stage(acting(ito)) }
pilot mut frame = host_take(ito)
repeat while frame != "" {
    -- apply the frame (same patches as the browser script, see the wire page)
    frame = host_take(ito)
}
```

`host_back(ito, path)` reports back/forward. Events and values are the
same as the browser script sends: `click`, `input` (the text), `change`
(`"true"`/`"false"` for checkboxes), `keydown` (the key), `submit` (the
urlencoded form), `focusin`, `focusout`.
