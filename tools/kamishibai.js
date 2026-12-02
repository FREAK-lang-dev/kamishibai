// kamishibai.js: the storyteller's hands in the browser.
// Applies the patches the server sends and reports events back.
// One socket per tab, no build step, no dependencies.
(function () {
  "use strict";
  var root = document.getElementById("ks-root");
  if (!root || !window.WebSocket) return;
  var seq = 0, sock = null, banner = null, tries = 0, leaving = false;
  var resumeToken = "", revision = 0, ready = false, retry = null;
  var handlers = Object.create(null);
  var EVENTS = ["click", "dblclick", "input", "change", "submit", "keydown", "focusin", "focusout"];

  function node(id) {
    return id === 0 ? root : root.querySelector('[data-ks="' + id + '"]');
  }
  function frag(html) {
    var t = document.createElement("template");
    t.innerHTML = html;
    return t.content;
  }
  function setAttr(el, name, value, stale) {
    if (name === "value") {
      // don't rewind what the user is still typing
      if (stale && el === document.activeElement) return;
      if (el.value !== value) el.value = value;
    } else if (name === "checked") {
      el.checked = true;
    }
    el.setAttribute(name, value);
  }
  function apply(p, stale) {
    var el;
    switch (p[0]) {
      case "h": el = node(p[1]); if (el) el.innerHTML = p[2]; break;
      case "a": el = node(p[1]); if (el) setAttr(el, p[2], p[3], stale); break;
      case "ra":
        el = node(p[1]);
        if (el) {
          if (p[2] === "checked") el.checked = false;
          el.removeAttribute(p[2]);
        }
        break;
      case "x": el = node(p[1]); if (el && el.childNodes[p[2]]) el.childNodes[p[2]].nodeValue = p[3]; break;
      case "n": el = node(p[1]); if (el) el.appendChild(frag(p[2])); break;
      case "r": el = node(p[1]); if (el) el.remove(); break;
      case "k":
        el = node(p[1]);
        if (el) p[2].forEach(function (id) { var c = node(id); if (c) el.appendChild(c); });
        break;
      case "T": document.title = p[1]; break;
      case "u":
        // travel: the server swapped the scene, the address bar follows
        root.setAttribute("data-ks-path", p[1]);
        if (p[2]) { history.pushState({ ks: 1 }, "", p[1]); window.scrollTo(0, 0); }
        break;
      case "g": leaving = true; location.assign(p[1]); break;
      case "s": resumeToken = p[1]; ready = true; break;
      case "j":
        if (typeof handlers[p[1]] === "function") {
          try { handlers[p[1]](p[2], root); }
          catch (error) { console.error("kamishibai handler:", p[1], error); }
        }
        break;
    }
  }

  function wants(el, type) {
    var e = el.getAttribute("data-ks-e");
    return !!e && (" " + e + " ").indexOf(" " + type + " ") >= 0;
  }
  function send(id, type, value) {
    if (!ready || !sock || sock.readyState !== 1) return;
    seq += 1;
    sock.send("e\t" + seq + "\t" + id + "\t" + type + "\t" + value);
  }
  EVENTS.forEach(function (type) {
    root.addEventListener(type, function (ev) {
      var el = ev.target;
      while (el && el !== root && !(el.nodeType === 1 && wants(el, type))) el = el.parentNode;
      if (!el || el === root) return;
      // let modified clicks open a new tab as usual
      if (type === "click" && el.tagName === "A" && (ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey || ev.button)) return;
      var value = "";
      if (type === "submit") {
        if (!ready || !sock || sock.readyState !== 1) return;
        ev.preventDefault();
        var fields = new URLSearchParams();
        new FormData(el, ev.submitter).forEach(function (item, name) {
          if (typeof item === "string") fields.append(name, item);
        });
        value = fields.toString();
      } else if (type === "keydown") {
        value = ev.key;
      } else if (el.type === "checkbox" || el.type === "radio") {
        value = el.checked ? "true" : "false";
      } else if (type === "click" && el.tagName === "A") {
        ev.preventDefault();
      } else if ("value" in el && el.value !== undefined) {
        value = String(el.value);
      }
      send(+el.getAttribute("data-ks"), type, value);
    }, type === "focusin" || type === "focusout");
  });

  function say(msg) {
    if (!banner) {
      banner = document.createElement("div");
      banner.id = "ks-banner";
      banner.setAttribute("role", "status");
      banner.setAttribute("style", "position:fixed;left:50%;bottom:16px;transform:translateX(-50%);padding:8px 14px;border-radius:8px;background:#1d1b2e;color:#ffd6f0;font:14px system-ui,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.3);z-index:2147483647");
      document.body.appendChild(banner);
    }
    banner.textContent = msg;
    banner.hidden = false;
  }
  function connect() {
    if (leaving || sock) return;
    var path = root.getAttribute("data-ks-path") || (location.pathname + location.search);
    var url = (location.protocol === "https:" ? "wss://" : "ws://") + location.host + "/_ks/ito?resume=1&path=" + encodeURIComponent(path);
    var opened = new WebSocket(url);
    sock = opened;
    opened.onopen = function () {
      if (sock !== opened || leaving) return;
      seq = 0;
      opened.send("r\t" + resumeToken + "\t" + revision);
    };
    opened.onmessage = function (m) {
      if (sock !== opened || leaving) return;
      var f;
      try { f = JSON.parse(m.data); } catch (e) { return; }
      var stale = typeof f.n === "number" && f.n < seq;
      (f.p || []).forEach(function (p) { apply(p, stale); });
      if (typeof f.v === "number") revision = f.v;
      if (ready) { tries = 0; if (banner) banner.hidden = true; }
    };
    opened.onclose = function () {
      if (sock !== opened) return;
      sock = null;
      ready = false;
      if (leaving) return;
      tries += 1;
      say("the storyteller stepped out. calling them back...");
      retry = setTimeout(connect, Math.min(10000, 500 * tries));
    };
  }
  // Let go of the thread before the next page loads: on FREAK 0.15 a rift
  // serves one connection at a time, so an open socket would block it.
  function leave() {
    leaving = true;
    ready = false;
    clearTimeout(retry);
    var active = sock;
    sock = null;
    if (active) active.close(1000);
  }
  window.addEventListener("pagehide", leave);
  window.addEventListener("beforeunload", leave);
  // back / forward between travelled scenes
  window.addEventListener("popstate", function () {
    var path = location.pathname + location.search;
    if (path === root.getAttribute("data-ks-path")) return;
    root.setAttribute("data-ks-path", path);
    if (ready && sock && sock.readyState === 1) send(0, "__travel", path);
    else location.reload();
  });
  window.addEventListener("pageshow", function (e) { if (e.persisted) { leaving = false; connect(); } });
  connect();
  window.kamishibai = {
    send: send,
    apply: apply,
    register: function (name, handler) {
      if (typeof handler !== "function") throw new TypeError("expected a handler function");
      handlers[name] = handler;
    }
  };
})();
