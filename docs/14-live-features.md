# Forms and live cues

Kamishibai 0.3 requires FREAK 0.16. Use the [Hyakki rift loop](06-serving-it.md#one-tab-or-many) to keep multiple tabs live and let the server wake idle tabs.

## Validate a form

Attach a submit cue with `cue(k, "submit", "save")` or `@submit="save"` in a `.koma` template. The browser sends the successful text controls as URL-encoded fields, including repeated fields and the submitter. Give each control a `name`.

```fk
if cued(k, "save") {
    pilot form = cued_form(k)
    pilot name = form_must(form, "name").trim()
    if name == "" { complain(form, "name", "Enter a name.") }
    if reject_complaints(form) {
        stir_word(k, "feedback", complaint_message(form, 0))
    } else {
        errand(k, "save", name)
    }
    offering_release(form)
}
```

`cued_form` returns an Akuma `Offering` for the submitted fields. Import the extractors, complaint functions, and `offering_release` from Akuma. Release the offering after handling the fields and validation errors. The live form carries text fields. Use an Akuma HTTP endpoint for file uploads or a no-JavaScript POST fallback.

## Errands and browser calls

`errand(k, "save", value)` queues a named cue on the same koma after the current turn commits. Handle `cued(k, "errand:save")` and read the payload with `cued_value(k)`. Errands run in the stage pump. Keep that code short or hand longer work to the app's own workers.

`kotodama(k, "saved", value)` runs the browser's registered handler after the turn's DOM patches. Register the handler from your browser script after the Kamishibai script loads.

```js
kamishibai.register("saved", (value, root) => {
  root.dataset.lastSaved = value;
});
```

The payload is a string. Register handlers for the operations your app needs and treat the payload as data.

## Timers and broadcast

- `encore(ito, koma_id)` wakes the stage pump and redraws that koma with `cued(k, "encore")`. A worker running in the same oni scheduler can call it with the handles from `koma_ito(k)` and `koma_id(k)`.
- `encore_after(k, "refresh", 250, value)` schedules `cued(k, "encore:refresh")` after 250 milliseconds even when the browser is idle. A delay of zero queues it for the next turn. Positive delays need a serving oni and can be up to 30 seconds. Each circuit can have up to 32 delayed cues pending. The call returns false when it cannot queue the cue.
- `listen(k, "guestbook")` subscribes the koma for this draw. Call it each draw while the subscription should remain active.
- `broadcast(k, "guestbook", value)` queues `cued(k, "broadcast:guestbook")` on the connected listeners in the same show, including the sender if it listens. It returns the number of queued deliveries. Each circuit can queue up to 128 server cues at once. The app chooses topics and checks who may publish or listen.

## Reconnect

After a connection drops, the browser can reattach to the same scene within 30 seconds while its circuit remains in the cache. A circuit can only be claimed with its resume token and matching request identity. The cache keeps up to 64 disconnected circuits per server process. The server replays up to 32 missed DOM patch frames of up to 32 KiB each. If the history has a gap, it sends a snapshot from the retained state. Browser calls and outbound events are never replayed. A reload, a different scene or request identity, an eviction, or a server restart starts a fresh circuit.

Each live circuit allows 4,096 state slots, 256 KiB of slot names and values, 4,096 koma IDs, and 100,000 node IDs over its lifetime. Incoming events are limited to 16 KiB and outgoing patch frames to 1 MiB. A circuit that exceeds a limit closes and releases its state.

## Try it

Run `freak run` from `examples/koma-shrine` and open [the guestbook](http://127.0.0.1:8091/live) in two tabs. Sign in one tab and both tabs see the update. The reminder button schedules a cue without another browser event. The signing tab keeps its local status across a brief socket interruption.
