import { chromium } from "file:///C:/Users/alexb/tools/google-flow-mcp/node_modules/playwright/index.mjs";
import fs from "fs";
const out = "C:/Users/alexb/Documents/aula-ia/power_site/fonte/ref";
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 860 } });
await page.goto("https://la-brasa-burger-7t2.pages.dev/", { waitUntil: "networkidle", timeout: 60000 });
await page.waitForTimeout(2500);
fs.writeFileSync(`${out}/page.html`, await page.content());
const H = await page.evaluate(() => document.documentElement.scrollHeight);
console.log("height", H);
const steps = 12;
for (let i = 0; i <= steps; i++) {
  await page.evaluate((y) => window.scrollTo(0, y), Math.round((H - 860) * i / steps));
  await page.waitForTimeout(1400);
  await page.screenshot({ path: `${out}/ref_${String(i).padStart(2, "0")}.png` });
}
const scripts = await page.evaluate(() => [...document.scripts].map(s => s.src || ("inline:" + s.textContent.length)));
const css = await page.evaluate(() => [...document.styleSheets].map(s => s.href || "inline"));
console.log(JSON.stringify({ scripts, css }, null, 1));
await browser.close();
