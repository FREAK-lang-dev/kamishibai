import assert from "node:assert/strict";
import { get } from "node:http";
import { setTimeout as sleep } from "node:timers/promises";

const base = new URL(process.argv[2] ?? "http://127.0.0.1:8091");
const sockets = [];

async function until(find, detail) {
  const end = Date.now() + 5000;
  while (Date.now() < end) {
    const result = await find();
    if (result) return result;
    await sleep(20);
  }
  assert.fail(detail());
}

async function connect(token = "", path = "/live", resume = true) {
  const url = new URL("/_ks/ito", base);
  url.protocol = "ws:";
  url.searchParams.set("path", path);
  if (resume) url.searchParams.set("resume", "1");
  const socket = new WebSocket(url);
  sockets.push(socket);
  const patches = [];
  let seq = 0;
  socket.addEventListener("message", ({ data }) => patches.push(...JSON.parse(data).p));
  if (resume) socket.addEventListener("open", () => socket.send("r\t" + token));
  const waitPatch = (test) => until(() => patches.find(test), () => JSON.stringify({ state: socket.readyState, patches }));
  const hello = resume ? await waitPatch((p) => p[0] === "s") : null;
  const [, , html] = await waitPatch((p) => p[0] === "h" && p[1] === 0);
  return {
    token: hello?.[1],
    html,
    patches,
    waitPatch,
    send(id, type, value = "") { socket.send(["e", ++seq, id, type, value].join("\t")); },
    async close() {
      socket.close(1000);
      await until(() => socket.readyState === WebSocket.CLOSED, () => "socket did not close");
    },
  };
}

function node(html, tag, event) {
  const element = html.match(new RegExp(`<${tag}[^>]*data-ks-e="${event}"[^>]*>`))?.[0];
  assert.ok(element, `missing ${tag} with ${event} cue in ${html}`);
  return element.match(/data-ks="(\d+)"/)[1];
}

function text(value) {
  return (p) => p[0] === "x" && p[3] === value;
}

try {
  const page = await until(async () => {
    const response = await fetch(new URL("/live", base), { signal: AbortSignal.timeout(1000) }).catch(() => null);
    return response?.ok && await response.text();
  }, () => "koma shrine did not serve /live");
  assert.match(page, /Shrine guestbook/);

  const foreign = await new Promise((resolve, reject) => {
    get(new URL("/_ks/ito?path=/live", base), { headers: { Origin: "https://example.invalid" } }, (response) => {
      response.resume();
      resolve(response.statusCode);
    }).on("error", reject);
  });
  assert.equal(foreign, 403);

  const first = await connect();
  const second = await connect();
  const unrelated = await connect("", "/");
  const oldClient = await connect("", "/live", false);
  assert.match(first.token, /^[a-f0-9]{64}$/);
  assert.notEqual(first.token, second.token);
  assert.match(oldClient.html, /Shrine guestbook/);
  assert.equal(oldClient.patches.some((p) => p[0] === "s"), false);

  first.send(node(first.html, "form", "submit"), "submit", "name=");
  await first.waitPatch(text("Enter a name of 1 to 40 characters."));
  assert.equal(second.patches.some(text("Enter a name of 1 to 40 characters.")), false);
  first.send(node(first.html, "form", "submit"), "submit", "name=Alice+%26+Bob");
  await first.waitPatch((p) => p[0] === "j" && p[1] === "signed" && p[2] === "Alice & Bob");
  await second.waitPatch(text("Alice & Bob signed the guestbook"));
  await oldClient.waitPatch(text("Alice & Bob signed the guestbook"));
  assert.equal(second.patches.some((p) => p[0] === "j"), false);
  assert.equal(unrelated.patches.some(text("Alice & Bob signed the guestbook")), false);

  second.send(node(second.html, "button", "click"), "click");
  await second.waitPatch(text("Reminder from the server"));
  assert.equal(first.patches.some(text("Reminder from the server")), false);

  const duplicate = await connect(first.token);
  assert.notEqual(duplicate.token, first.token);
  assert.match(duplicate.html, /No signature in this tab/);
  await duplicate.close();

  await first.close();
  await sleep(100);
  const wrongScene = await connect(first.token, "/");
  assert.notEqual(wrongScene.token, first.token);
  const resumed = await connect(first.token);
  assert.equal(resumed.token, first.token);
  assert.match(resumed.html, /Signed as Alice &amp; Bob/);
  assert.equal(node(resumed.html, "form", "submit"), node(first.html, "form", "submit"));
  const signer = "Cătălin 🦉";
  resumed.send(node(resumed.html, "form", "submit"), "submit", "name=" + encodeURIComponent(signer));
  await second.waitPatch(text(signer + " signed the guestbook"));
  console.log("live: forms, browser call, idle broadcast, timer, and resume passed");
} finally {
  for (const socket of sockets) {
    if (socket.readyState !== WebSocket.CLOSED) socket.close();
  }
}
