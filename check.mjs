import assert from "node:assert/strict";
import { chromium } from "playwright";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
await p.goto(process.env.CITY_URL || "http://127.0.0.1:5186");
await p.waitForTimeout(1600);
await p.screenshot({
  path: process.env.CITY_URL ? "/tmp/yg-live.png" : "preview.png",
});
await p.click(".pin", { timeout: 5000 });
console.log(await p.innerText("article"));
await p.click("nav button:nth-child(2)");
await p.click(".event");
console.log(await p.innerText("article"));
await p.click("nav button:nth-child(3)");
await p.setViewportSize({ width: 390, height: 844 });
await p.waitForTimeout(450);
await p.screenshot({ path: "/tmp/city-mobile.png" });
for (const [width, height] of [
  [390, 844],
  [1280, 720],
  [1920, 1080],
]) {
  await p.setViewportSize({ width, height });
  await p.waitForTimeout(350);
  const dock = await p.locator("#dock").boundingBox();
  assert(dock.y > 0 && dock.y + dock.height <= height);
  await p.click(".pin", { timeout: 3500 });
  assert.match(await p.innerText("article"), /中心供电站/);
  await p.click("article button");
}
for (const i of [1, 2, 3, 4, 4, 5, 5, 6, 6])
  await p.click("#dock button:nth-child(" + i + ")");
await p.click("nav button");
await p.mouse.click(960, 490);
assert.match(await p.innerText("article"), /楼层/);
await p.click("article button");
await p.click("#tour");
assert.equal(await p.getAttribute("#tour", "aria-pressed"), "true");
await p.waitForTimeout(900);
await p.mouse.move(870, 650);
await p.mouse.down();
await p.mouse.move(900, 660);
await p.mouse.up();
assert.equal(await p.getAttribute("#tour", "aria-pressed"), "false");
for (const state of ["false", "true"]) {
  await p.click("#flows");
  assert.equal(await p.getAttribute("#flows", "aria-pressed"), state);
}
assert.deepEqual(errors, []);
console.log("检查通过");
await b.close();
