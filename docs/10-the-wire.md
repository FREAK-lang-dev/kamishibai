# The wire

One WebSocket per tab, at `/_ks/ito?resume=1&path=<the page path and query>`. The client greets the server with `r<TAB><token><TAB><last revision>`. The token is empty and the revision is zero on the first connection. Clients that omit `resume=1` use the 0.2 handshake and start a fresh circuit.

## Events (browser to server)

Text frames, tab-separated, value last (so it may contain tabs):

```text
e<TAB>seq<TAB>node<TAB>event<TAB>value
```

`seq` counts up per tab, `node` is the `data-ks` id of the element with the cue, `event` is the DOM event (`focus`/`blur` travel as `focusin`/`focusout`). The script listens once per event type on `#ks-root`, so new nodes need no wiring.

## Patches (server to browser)

```text
{"n":seq,"v":revision,"p":[patch, patch, ...]}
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
| `["s", token]` | the server accepted the greeting and returned the token for a later reconnect |
| `["j", handler, value]` | call the browser's registered handler after the DOM patches |

`n` is the last event the server had applied. If you've typed since, the script preserves the value of your focused field. The revision `v` tracks the patch stream across reconnects and is omitted for clients using the 0.2 handshake.

## The page

A scene's GET answers a full page: your `kamishibai_head`, the prerendered body inside `<div id="ks-root" data-ks-path="...">`, and `<script src="/_ks/kamishibai.js" defer>`. When the socket opens the server draws the scene again and sends one `h` patch for the root, then patches from there.

The first live draw replaces the root even when it matches the prerendered HTML. The live handshake has no verified baseline for the state or DOM that arrived in the browser. The replacement establishes the live node IDs and repairs differences such as markup modified before initialization. Subsequent turns use incremental patches. A reconnect with a valid revision follows the replay rules below.

If the socket drops, the script reconnects, backing off up to 10 seconds. When the [resume checks](14-live-features.md#reconnect) succeed, the server replays missed DOM patches before sending the new greeting acknowledgement. If the requested patches have aged out, the server sends a snapshot of the retained DOM. An expired or invalid token starts a fresh circuit.

## Why not JSON both ways?

Events are tiny and frequent; the tab format needs no JSON parser on the server. Patches carry HTML and lists, so they're JSON, which the browser parses natively.

## Travel (0.2)

| patch | does |
|---|---|
| `["u",path,push]` | the scene changed: set `data-ks-path`, and `history.pushState` when `push` is 1 |
| `["g",path]` | load that page normally (it isn't a scene) |

Back/forward sends `e<TAB>seq<TAB>0<TAB>__travel<TAB>path` (node 0, the root).
