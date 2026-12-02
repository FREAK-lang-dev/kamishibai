import { expect, test } from "@playwright/test";

const shrine = process.env.SHRINE_URL ?? "http://127.0.0.1:8091";

function watchWire(page) {
  const sockets = [];
  const patches = [];
  page.on("websocket", (socket) => {
    sockets.push(socket);
    socket.on("framereceived", ({ payload }) => patches.push(...JSON.parse(payload).p));
  });
  return { sockets, patches };
}

async function openLive(page, wire, path = "/") {
  await page.goto(shrine + path);
  await expect.poll(() => wire.patches.some((patch) => patch[0] === "s")).toBe(true);
}

test.describe("prerender", () => {
  test.use({ javaScriptEnabled: false });

  test("renders the counter and roster before JavaScript", async ({ page }) => {
    const wire = watchWire(page);
    await page.goto(shrine);
    await expect(page.getByRole("heading", { name: "Koma shrine" })).toBeVisible();
    await expect(page.getByText("Count: 3", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "reset" })).toBeDisabled();
    await expect(page.getByText("nobody on deck")).toBeVisible();
    expect(wire.sockets).toHaveLength(0);
  });
});

test("the first live frame reconciles HTML changed before initialization", async ({ page }) => {
  const wire = watchWire(page);
  let sendGreeting;
  await page.routeWebSocket(/\/_ks\/ito\?/, (client) => {
    const server = client.connectToServer();
    client.onMessage((greeting) => { sendGreeting = () => server.send(greeting); });
  });
  await page.goto(shrine);
  await expect.poll(() => typeof sendGreeting).toBe("function");
  await expect(page.locator(".count")).toHaveText("Count: 3");
  await page.locator(".count").evaluate((el) => { el.textContent = "Count: 99"; });
  sendGreeting();
  await expect.poll(() => wire.patches.some((patch) => patch[0] === "s")).toBe(true);
  expect(wire.patches.some((patch) => patch[0] === "h" && patch[1] === 0)).toBe(true);
  await expect(page.locator(".count")).toHaveText("Count: 3");
});

test("increments and resets using incremental patches, with independent tabs", async ({ page, context }) => {
  const other = await context.newPage();
  const first = watchWire(page);
  const second = watchWire(other);
  await Promise.all([openLive(page, first), openLive(other, second)]);

  const count = page.locator(".count");
  const reset = page.getByRole("button", { name: "reset" });
  await expect(reset).toBeDisabled();
  await count.evaluate((el) => { el.dataset.testSentinel = "unchanged"; });
  const before = first.patches.length;
  await page.getByRole("button", { name: "+1", exact: true }).click();
  await expect(count).toHaveText("Count: 4");
  await expect(count).toHaveAttribute("data-test-sentinel", "unchanged");
  await expect(reset).toBeEnabled();
  await expect(other.locator(".count")).toHaveText("Count: 3");
  await expect(other.getByRole("button", { name: "reset" })).toBeDisabled();
  expect(first.patches.slice(before).map((patch) => patch[0]).sort()).toEqual(["ra", "x"]);
  await reset.click();
  await expect(count).toHaveText("Count: 3");
  await expect(reset).toBeDisabled();
});

test("moves duplicate roster entries without replacing them and deletes one by ID", async ({ page }) => {
  const wire = watchWire(page);
  await openLive(page, wire);
  const callsign = page.getByRole("textbox", { name: "Callsign" });
  const rows = page.locator(".crew li");
  for (const [index, name] of ["Kestrel", "Valkyrie", "Kestrel"].entries()) {
    await callsign.fill(name);
    await callsign.press("Enter");
    await expect(rows).toHaveCount(index + 1);
  }
  await expect(rows.locator("span")).toHaveText(["Kestrel", "Valkyrie", "Kestrel"]);
  const laterKestrel = page.locator('[data-entry="3"]');
  await laterKestrel.evaluate((el) => { el.dataset.testSentinel = "same node"; });
  const beforeMove = wire.patches.length;
  await laterKestrel.getByRole("button", { name: "Move up" }).click();
  await expect.poll(() => rows.evaluateAll((els) => els.map((el) => el.dataset.entry))).toEqual(["1", "3", "2"]);
  await expect(laterKestrel).toHaveAttribute("data-test-sentinel", "same node");
  expect(wire.patches.slice(beforeMove).map((patch) => patch[0])).toContain("k");

  const beforeDelete = wire.patches.length;
  await page.locator('[data-entry="1"]').getByRole("button", { name: "Remove" }).click();
  await expect(rows.locator("span")).toHaveText(["Kestrel", "Valkyrie"]);
  await expect(laterKestrel).toHaveAttribute("data-test-sentinel", "same node");
  const deletion = wire.patches.slice(beforeDelete).map((patch) => patch[0]);
  expect(deletion).toContain("r");
  expect(deletion).not.toContain("h");
});

test("navigates and returns over the same WebSocket", async ({ page }) => {
  const wire = watchWire(page);
  await openLive(page, wire);
  await page.getByRole("link", { name: "pilot 2" }).click();
  await expect(page).toHaveURL(shrine + "/pilots/2");
  await expect(page.getByText("Callsign: Kestrel", { exact: true })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(shrine + "/");
  await expect(page.getByRole("heading", { name: "Koma shrine" })).toBeVisible();
  expect(wire.sockets).toHaveLength(1);
});

test("recovers from a socket interruption and keeps the counter and its DOM", async ({ page }) => {
  const backend = [];
  await page.routeWebSocket(/\/_ks\/ito\?/, (client) => backend.push(client.connectToServer()));
  const wire = watchWire(page);
  await openLive(page, wire);
  const count = page.locator(".count");
  await page.getByRole("button", { name: "+1", exact: true }).click();
  await expect(count).toHaveText("Count: 4");
  await count.evaluate((el) => { el.dataset.testSentinel = "kept"; });
  await backend[0].close({ code: 1000 });
  await expect.poll(() => wire.patches.filter((patch) => patch[0] === "s").length).toBe(2);
  await expect(count).toHaveText("Count: 4");
  await expect(count).toHaveAttribute("data-test-sentinel", "kept");
  await page.getByRole("button", { name: "+1", exact: true }).click();
  await expect(count).toHaveText("Count: 5");
  expect(wire.sockets).toHaveLength(2);
});
