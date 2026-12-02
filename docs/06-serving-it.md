# Serving it

kamishibai is an akuma **kenzoku** (plugin, akuma 0.10+), not a second server. `kamishibai_bind(app)` claims the `kamishibai:` prefix and adds two rites; `scene` adds one per page:

| rite | what |
|---|---|
| `GET /_ks/kamishibai.js` | the browser script (~5 KB, no build step) |
| `GET /_ks/ito?path=...` | the live WebSocket, one per tab |
| `GET <scene path>` | the page, prerendered |

```fk
task build_app() -> Akuma {
    pilot app = summon()
    seal(app, "secure_headers")
    pilot show = kamishibai_bind(app)
    kamishibai_title(show, "hangar bay")
    kamishibai_head(show, "<link rel=\"stylesheet\" href=\"/style.css\">")
    scene(show, "/", "bay")
    scene(show, "/sorties", "sorties")
    rite_static(app, "/style.css", "public/style.css")
    give back app
}

task switchboard(o: Offering) -> void {
    when ritual_kin(o) {
        "kamishibai" -> {
            pilot ito = kamishibai_answer(o)
            repeat while act(ito) { stage(acting(ito)) }
        }
        _ -> my_rites(o)   -- your other rites as usual
    }
}
```

The arm runs the pump itself because V3.5 has no task values (on V4 the arm goes away, see akuma's [plugins page](https://hangar.freaklang.dev/units/akuma/wiki/plugins-kenzoku)). The 0.1 names `kamishibai_on`, `kamishibai_rite` and `perform` still work.

Seals run as usual: `secure_headers`, auth seals and rate limits apply to the page and to the socket upgrade. The page loads the script with `<script src>`, so it works under a strict `script-src 'self'` policy.

## The rift

WebSockets need akuma's **rift** (its own listener, see akuma's streams page), so serve the whole app from `unleash_rift`: the page, the script and the socket on one origin.

```fk
pilot rift = unleash_rift(build_app(), "127.0.0.1", 8090)
repeat while rift_awake(rift) {
    pilot o = rift_next(rift)
    repeat while ritual_next(o) { switchboard(o) }
    finish(o)
}
```

For anything public, put a TLS proxy in front (nginx: `proxy_buffering off;` plus the `Upgrade` / `Connection` headers on `/_ks/ito`).

## One tab or many

The plain `rift_next` loop serves one connection at a time. The script closes its socket when you leave a page so the next connection can open.

With FREAK 0.16 and [Hyakki](https://hangar.freaklang.dev/units/hyakki/wiki/home), accept connections in one oni and serve each connection in its own. Browser messages and scheduled cues can both wake the stage pump. Use this loop for multiple tabs, broadcast and delayed `encore` cues.

```fk
use hyakki::{parade, detach}

task gate(keeper: int) -> void {
    pilot rift = rift_kept(keeper)
    repeat while rift_awake(rift) {
        pilot sock = rift_accept(rift)
        if sock != 0 { detach(oni::summon("serve", sock)) }
    }
}

task serve(sock: int) -> void {
    pilot o = rift_offering(rift_kept(0), sock)
    repeat while ritual_next(o) { switchboard(o) }
    finish(o)
}

task main() {
    oni::summon("gate", rift_keep(unleash_rift(build_app(), "127.0.0.1", 8091)))
    parade()
}
```

The package's `examples/koma-shrine` runs this way. For a TLS proxy, preserve the original `Host` header so the WebSocket request can be checked against the browser's origin.
