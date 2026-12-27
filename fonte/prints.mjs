import { chromium } from "file:///C:/Users/alexb/tools/google-flow-mcp/node_modules/playwright/index.mjs";

const out = "C:/Users/alexb/Documents/aula-ia/power_site/fonte/prints";
const browser = await chromium.launch({ channel: "chrome", headless: true });

async function run(nome, viewport, fracs) {
  const page = await browser.newPage({ viewport });
  await page.goto("http://localhost:4173", { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  const cineH = await page.evaluate(() => document.querySelector(".cine").offsetHeight - innerHeight);
  for (const f of fracs) {
    await page.evaluate((y) => window.scrollTo(0, y), Math.round(cineH * f));
    await page.waitForTimeout(1800);
    await page.screenshot({ path: `${out}/${nome}_${String(Math.round(f * 100)).padStart(3, "0")}.png` });
  }
  // manifesto + seções
  const extra = [["manifesto", ".manifesto", 0.55], ["sobre", "#sobre", 0], ["metodologia", "#metodologia", 0]];
  for (const [n, sel, k] of extra) {
    await page.evaluate(([s, k]) => {
      const el = document.querySelector(s);
      window.scrollTo(0, el.offsetTop + (el.offsetHeight - innerHeight) * k);
    }, [sel, k]);
    await page.waitForTimeout(1800);
    await page.screenshot({ path: `${out}/${nome}_${n}.png` });
  }
  await page.close();
}

await run("desk", { width: 1440, height: 860 }, [0, 0.2, 0.55, 0.92]);
await run("mob", { width: 390, height: 844 }, [0, 0.55]);
await browser.close();
console.log("ok");
