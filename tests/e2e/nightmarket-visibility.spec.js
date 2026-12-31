const { test, expect, boot, openApp, win } = require("../support/fixtures");
const GAME = "https://open-tonight.xarenvich.com/";
const STUB = `<!doctype html><meta charset=utf-8><script>
window.states = [];
addEventListener("message", e => {
  if(e.source === parent && e.data && e.data.type === "tankos:nightmarket-visibility")
    states.push(e.data.visible);
});
parent.postMessage({type:"tankos:nightmarket-ready"}, "http://127.0.0.1:4321");
</script>`;
test("Tonight's iframe receives state on load, minimize, restore and hidden reload", async ({page}) => {
  await page.route(GAME, route => route.fulfill({contentType:"text/html",body:STUB}));
  await boot(page);
  const w = await openApp(page,"nightmarket");
  const frame = () => w.locator("iframe").contentFrame();
  const state = () => frame().locator("html").evaluate(() => window.states?.at(-1));
  await expect.poll(state).toBe(true);
  await w.locator(".tl-min").click();
  await expect(w).toHaveClass(/\bminimized\b/);
  await expect.poll(state).toBe(false);
  // Loading again while hidden must not accidentally resume the embedded game.
  const navigated = page.waitForEvent("framenavigated", {predicate: f => f.url() === GAME});
  await frame().locator("html").evaluate(() => location.reload());
  await navigated;
  await expect.poll(state).toBe(false);
  await openApp(page,"nightmarket");
  await expect(w).not.toHaveClass(/\bminimized\b/);
  await expect.poll(state).toBe(true);
  await w.locator(".tl-min").click();
  await expect.poll(state).toBe(false);
  await openApp(page,"nightmarket");
  await expect.poll(state).toBe(true);
  await w.locator(".tl-close").click();
  await expect(win(page,"nightmarket")).toHaveCount(0);
  await openApp(page,"nightmarket");
  await expect.poll(state).toBe(true);
});
