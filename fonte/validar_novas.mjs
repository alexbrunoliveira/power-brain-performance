import { chromium } from "file:///C:/Users/alexb/tools/google-flow-mcp/node_modules/playwright/index.mjs";
import { spawn } from "child_process";
import fs from "fs";

const out = "C:/Users/alexb/Documents/aula-ia/power_site/fonte/novas_fotos/prints";
fs.mkdirSync(out, { recursive: true });

const srv = spawn("python", ["-m", "http.server", "4177", "--directory", "C:/Users/alexb/Documents/aula-ia/power_site/site"], { stdio: "ignore" });
await new Promise((r) => setTimeout(r, 1100));

const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 860 } });
  await page.goto("http://127.0.0.1:4177/", { waitUntil: "networkidle" });
  await page.waitForTimeout(800);

  const targets = await page.evaluate(() => {
    const casa = document.querySelector(".casa");
    const casaTop = casa.getBoundingClientRect().top + window.scrollY;
    const casaC = casa.offsetHeight - innerHeight;
    return [
      ["desk_01_hero", 0],
      ["desk_02_forca", Math.round(casaTop + casaC * 0.27)],
      ["desk_03_controle", Math.round(casaTop + casaC * 0.93)],
    ];
  });

  for (const [name, y] of targets) {
    await page.evaluate((yy) => window.scrollTo(0, yy), y);
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${out}/${name}.png` });
  }

  const mob = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await mob.goto("http://127.0.0.1:4177/", { waitUntil: "networkidle" });
  await mob.waitForTimeout(700);
  const mobTargets = await mob.evaluate(() => {
    const casa = document.querySelector(".casa");
    const casaTop = casa.getBoundingClientRect().top + window.scrollY;
    const casaC = casa.offsetHeight - innerHeight;
    return [
      ["mob_01_hero", 0],
      ["mob_02_forca", Math.round(casaTop + casaC * 0.27)],
      ["mob_03_controle", Math.round(casaTop + casaC * 0.93)],
    ];
  });
  for (const [name, y] of mobTargets) {
    await mob.evaluate((yy) => window.scrollTo(0, yy), y);
    await mob.waitForTimeout(600);
    await mob.screenshot({ path: `${out}/${name}.png` });
  }
  console.log("Captured all 6 verification screenshots.");
} finally {
  await browser.close();
  srv.kill();
}
