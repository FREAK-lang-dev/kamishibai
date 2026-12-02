# Limits and roadmap

## Limits in 0.2

- **Many tabs need FREAK 0.16 + hyakki.** On 0.15 a rift serves one connection: one live tab at a time. See [Serving it](06-serving-it.md).
- **No server push.** A page changes only when its own tab sends an event: no timers, no "another user did something" yet.
- **State is words, ints, bools and word lists.** Hold ids for anything bigger.
- **Komas and handlers are names**, dispatched by your stage (or the pressed `press_stage`), because V3.5 has no task values.
- **Every event is a round trip.** A bound input sends one small frame per keystroke.
- **A reconnect or a travel starts the scene fresh.**
- `scene_query` turns `+` into spaces; captures and queries keep `%XX` escapes as sent.

## Roadmap

- **0.3:** forms with akuma-style validation, calling browser JavaScript, errands (server-only work called from komas), server push (`encore`), cross-tab broadcast for chat and presence, reconnect with state kept for a while.
- **1.x on V4:** komas and handlers as real task values (no stage, no kenzoku arm), shapes as state.
- **Later, with a FREAK wasm target:** komas running in the browser (**kaze**) and pages that start on the server and move to the browser (**musubi**), with the same koma code and the same patch format.
