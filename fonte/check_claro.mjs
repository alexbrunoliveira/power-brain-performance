import { chromium } from "file:///C:/Users/alexb/tools/google-flow-mcp/node_modules/playwright/index.mjs";
import { spawn } from "child_process";
import fs from "fs";

const out = "C:/Users/alexb/Documents/aula-ia/power_site/fonte/prints_v2";
fs.mkdirSync(out, { recursive: true });

const srv = spawn("python", ["-m", "http.server", "4176", "--directory", "C:/Users/alexb/Documents/aula-ia/power_site/site"], { stdio: "ignore" });
await new Promise((r) => setTimeout(r, 1100));

const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 860 } });
  await page.goto("http://127.0.0.1:4176/", { waitUntil: "networkidle" });
  for (const [name, sel] of [["claro_mod", "#modalidades"], ["claro_conv", "#convenios"], ["claro_est", "#estrutura"], ["escuro_contato", "#contato"]]) {
    await page.evaluate((s) => {
      const y = document.querySelector(s).getBoundingClientRect().top + window.scrollY;
      window.scrollTo(0, y);
    }, sel);
    await page.waitForTimeout(550);
    await page.screenshot({ path: `${out}/${name}.png` });
  }

  const mob = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await mob.goto("http://127.0.0.1:4176/", { waitUntil: "networkidle" });
  await mob.evaluate(() => {
    const casa = document.querySelector(".casa");
    const y = (casa.getBoundingClientRect().top + window.scrollY) + (casa.offsetHeight - innerHeight) * 0.49;
    window.scrollTo(0, y);
  });
  await mob.waitForTimeout(550);
  const pState = await mob.evaluate(() => [...document.querySelectorAll(".painel-cor")].map((p) => ({
    cls: p.className,
    vis: getComputedStyle(p).visibility,
    clip: getComputedStyle(p).clipPath,
    rect: p.getBoundingClientRect().height,
  })));
  console.log("MOB PSTATE:", JSON.stringify(pState));
  await mob.screenshot({ path: `${out}/mob_check_gelo.png` });

  await mob.evaluate(() => {
    const y = document.querySelector("#modalidades").getBoundingClientRect().top + window.scrollY;
    window.scrollTo(0, y);
  });
  await mob.waitForTimeout(550);
  await mob.screenshot({ path: `${out}/mob_check_mod.png` });
} finally {
  await browser.close();
  srv.kill();
}
