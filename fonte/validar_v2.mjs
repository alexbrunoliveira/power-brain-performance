import { chromium } from "file:///C:/Users/alexb/tools/google-flow-mcp/node_modules/playwright/index.mjs";
import { spawn } from "child_process";
import fs from "fs";

const out = "C:/Users/alexb/Documents/aula-ia/power_site/fonte/prints_v2";
fs.mkdirSync(out, { recursive: true });

const srv = spawn("python", ["-m", "http.server", "4175", "--directory", "C:/Users/alexb/Documents/aula-ia/power_site/site"], { stdio: "ignore" });
await new Promise((r) => setTimeout(r, 1200));

const browser = await chromium.launch({ channel: "chrome", headless: true });
const errors = [];

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 860 } });
  page.on("pageerror", (e) => errors.push("PAGEERROR: " + e.message));
  await page.goto("http://127.0.0.1:4175/", { waitUntil: "networkidle", timeout: 30000 });
  await page.waitForTimeout(1600);

  const targets = await page.evaluate(() => {
    const cine = document.querySelector(".cine");
    const cineC = cine.offsetHeight - innerHeight;
    const sobre = document.querySelector("#sobre");
    const casa = document.querySelector(".casa");
    const casaC = casa.offsetHeight - innerHeight;
    const frase = document.querySelector(".frase");
    const fraseC = frase.offsetHeight - innerHeight;
    const mod = document.querySelector("#modalidades");
    const maxY = document.documentElement.scrollHeight - innerHeight;
    return [
      ["01_hero_noturno", 0],
      ["02_hero_cobalto", Math.round(cine.offsetTop + cineC * 0.50)],
      ["03_hero_split", Math.round(cine.offsetTop + cineC * 0.85)],
      ["04_faixas_sobre", Math.round(sobre.offsetTop - 50)],
      ["05_portal_metodo", Math.round(casa.offsetTop + casaC * 0.05)],
      ["06_cor_eletrico", Math.round(casa.offsetTop + casaC * 0.27)],
      ["07_cor_gelo", Math.round(casa.offsetTop + casaC * 0.49)],
      ["08_cor_ciano", Math.round(casa.offsetTop + casaC * 0.71)],
      ["09_cor_carvao", Math.round(casa.offsetTop + casaC * 0.93)],
      ["10_manifesto", Math.round(frase.offsetTop + fraseC * 0.72)],
      ["11_claro_modalidades", Math.round(mod.offsetTop + 40)],
      ["12_contato_rodape", maxY],
    ];
  });

  for (const [name, y] of targets) {
    await page.evaluate((yy) => window.scrollTo(0, yy), y);
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${out}/${name}.png` });
  }

  const mob = await browser.newPage({ viewport: { width: 390, height: 844 } });
  mob.on("pageerror", (e) => errors.push("MOB_ERROR: " + e.message));
  await mob.goto("http://127.0.0.1:4175/", { waitUntil: "networkidle", timeout: 30000 });
  await mob.waitForTimeout(1300);

  const mobTargets = await mob.evaluate(() => {
    const casa = document.querySelector(".casa");
    const casaC = casa.offsetHeight - innerHeight;
    const mod = document.querySelector("#modalidades");
    const maxY = document.documentElement.scrollHeight - innerHeight;
    return [
      ["mob_01_hero", 0],
      ["mob_02_eletrico", Math.round(casa.offsetTop + casaC * 0.27)],
      ["mob_03_gelo", Math.round(casa.offsetTop + casaC * 0.49)],
      ["mob_04_claro", Math.round(mod.offsetTop + 20)],
      ["mob_05_rodape", maxY],
    ];
  });

  for (const [name, y] of mobTargets) {
    await mob.evaluate((yy) => window.scrollTo(0, yy), y);
    await mob.waitForTimeout(650);
    await mob.screenshot({ path: `${out}/${name}.png` });
  }

  console.log("Errors:", errors.length ? errors.join("; ") : "NONE");
} finally {
  await browser.close();
  srv.kill();
}
