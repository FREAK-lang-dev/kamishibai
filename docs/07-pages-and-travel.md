# Pages and travel

```fk
scene(show, "/", "home")
scene(show, "/pilots/:id", "pilot")      -- scene_param(k, "id")
scene(show, "/docs/*rest", "docs")       -- scene_param(k, "rest") = "a/b"
```

| call | does |
|---|---|
| `scene_param(k, name)` | a `:name` or `*name` capture from the scene's path |
| `travel(k, path)` | after this turn: curtain for every koma, the new scene takes the stage, the address bar follows. No page load, same socket. A path with no scene is a normal page load; during a prerender it's a 303 |
| `travel_link(k, path)` | right after `el(k, "a")`: `href` plus a click that travels. Ctrl/Cmd/Shift and middle clicks open a new tab as usual |

Back and forward travel too. Each travel starts the new scene fresh (keep
what should outlive a page in your own tables, keyed by something you hold).

## Testing it

`fake_cue(ito, "__travel:/pilots/7", "")` follows a `travel_link`; after the pump, `ito_html` shows the new scene and `ito_frame` holds `["u","/pilots/7",1]` and the new root.

## On the wire

A travel sends `["u",path,1]` (set the address bar), `["T",title]` and `["h",0,html]` (the new scene) in one frame. Back and forward send `e<TAB>seq<TAB>0<TAB>__travel<TAB>path`, and the server answers with `["u",path,0]` so the history isn't pushed twice. A path with no scene comes back as `["g",path]`, a normal page load.
