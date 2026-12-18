// Renderiza index.html a MP4 1080x1920 a 30 fps, fotograma a fotograma.
// Uso: node render.js [salida.mp4] [--data jornada.json] [--frames 3,7.5,15]
//   --frames saca PNGs de control en vez del vídeo.
const { chromium } = require("playwright");
const fs = require("fs");
const { spawn } = require("child_process");
const path = require("path");

const FPS = 30;
const args = process.argv.slice(2);
const out = path.resolve(args.find(a => a.endsWith(".mp4")) || path.join(__dirname, "tarjeton.mp4"));
const fi = args.indexOf("--frames");
const stills = fi >= 0 ? args[fi + 1].split(",").map(Number) : null;
const di = args.indexOf("--data");
const dataPath = path.resolve(di >= 0 ? args[di + 1] : path.join(__dirname, "jornada.json"));

// Valida los datos antes de renderizar: nada vacío ni "TODO"
const data = JSON.parse(fs.readFileSync(dataPath, "utf8"));
const problems = [];
const bad = v => v == null || String(v).trim() === "" || /TODO/.test(String(v));
for (const L of data.leagues) for (const r of L.rows) {
  if (bad(r[4])) problems.push(`${L.name}: falta chicana en ${r[0]}-${r[3]}`);
  for (const k of [r[0], r[3]]) if (!data.teams[k]) problems.push(`${L.name}: equipo ${k} sin definir en "teams"`);
}
for (const k of ["mvp", "clown"]) { if (bad(data[k]?.why) || !data.teams[data[k]?.team]) problems.push(`falta ${k}`); }
if (!data.hook?.lines?.length || data.hook.lines.some(bad)) problems.push("falta hook.lines");
for (const k of [...(data.hook?.victims || []), ...(data.cta?.opts || [])]) if (!data.teams[k]) problems.push(`equipo ${k} sin definir`);
if (problems.length) { console.error("Datos incompletos:\n - " + problems.join("\n - ")); process.exit(1); }
fs.writeFileSync(path.join(__dirname, "jornada.js"), "window.DATA = " + JSON.stringify(data) + ";\n");

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  await page.goto("file://" + path.join(__dirname, "index.html") + "?render");
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  const dur = await page.evaluate(() => window.DURATION);
  const stage = await page.$("#stage");

  if (stills) {
    for (const t of stills) {
      await page.evaluate(t => window.render(t), t);
      const f = path.join(__dirname, `preview-${t}s.png`);
      await stage.screenshot({ path: f });
      console.log(f);
    }
    return browser.close();
  }

  const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-",
    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "medium", "-crf", "18", "-movflags", "+faststart", out], { stdio: ["pipe", "inherit", "inherit"] });
  const n = Math.round(dur * FPS);
  for (let i = 0; i < n; i++) {
    await page.evaluate(t => window.render(t), i / FPS);
    const buf = await stage.screenshot({ type: "jpeg", quality: 95 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once("drain", r));
    if (i % 60 === 0) process.stdout.write(`frame ${i}/${n}\r`);
  }
  ff.stdin.end();
  await new Promise(r => ff.on("close", r));
  await browser.close();
  console.log(`\nOK -> ${out} (${dur.toFixed(1)} s)`);
})();
