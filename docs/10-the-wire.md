# The wire

One WebSocket per tab, at `/_ks/ito?path=<the page path and query>`.

## Events (browser to server)

Text frames, tab-separated, value last (so it may contain tabs):

```text
e<TAB>seq<TAB>node<TAB>event<TAB>value
```

`seq` counts up per tab, `node` is the `data-ks` id of the element with the cue, `event` is the DOM event (`focus`/`blur` travel as `focusin`/`focusout`). The script listens once per event type on `#ks-root`, so new nodes need no wiring.

## Patches (server to browser)

```text
{"n":seq,"p":[patch, patch, ...]}
```

| patch | does |
|---|---|
| `["h", id, html]` | replace the children of node `id` (node 0 is `#ks-root`) |
| `["a", id, name, value]` | set an attribute (`value` and `checked` also set the property) |
| `["ra", id, name]` | remove an attribute |
| `["x", id, index, text]` | set the text of child node `index` of `id` |
| `["n", id, html]` | append new children to `id` |
| `["r", id]` | remove node `id` |
| `["k", id, [ids]]` | put `id`'s children in this order (moves, no re-creation) |
| `["T", title]` | set the tab title |

`n` is the last event the server had applied. If you've typed since, the script won't let that frame overwrite the value of the field you're in.

## The page

A scene's GET answers a full page: your `kamishibai_head`, the prerendered body inside `<div id="ks-root" data-ks-path="...">`, and `<script src="/_ks/kamishibai.js" defer>`. When the socket opens the server draws the scene again and sends one `h` patch for the root, then patches from there.

If the socket drops, a small banner says *"the storyteller stepped out. calling them back..."* and the script reconnects, backing off up to 10 s. A reconnect starts the scene fresh (state is kept in 0.3).

## Why not JSON both ways?

Events are tiny and frequent; the tab format needs no JSON parser on the server. Patches carry HTML and lists, so they're JSON, which the browser parses natively.

## Travel (0.2)

| patch | does |
|---|---|
| `["u",path,push]` | the scene changed: set `data-ks-path`, and `history.pushState` when `push` is 1 |
| `["g",path]` | load that page normally (it isn't a scene) |

Back/forward sends `e<TAB>seq<TAB>0<TAB>__travel<TAB>path` (node 0, the root).
