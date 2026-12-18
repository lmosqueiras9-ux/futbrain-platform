// Descarga la clasificación y los resultados del finde (solo partidos de equipos del top 7)
// de Premier, LaLiga, Bundesliga y Serie A desde api.football-data.org (plan gratuito)
// y escribe jornada.json. Chicanas, gancho, MVP y payaso quedan en "TODO" para rellenarlos a mano.
//
// Uso: node fetch-data.js [--desde AAAA-MM-DD] [--hasta AAAA-MM-DD] [--salida jornada.json] [--top 7]
//   Por defecto: de viernes a lunes del último finde (pensado para ejecutarse el martes).
// Token: cabecera X-Auth-Token con FOOTBALL_DATA_TOKEN. En una sesión en la nube con la clave
// guardada como secreto de red para api.football-data.org, el proxy la pone solo.
const fs = require("fs");
const path = require("path");

const API = "https://api.football-data.org/v4";
const COMPS = [ // orden del vídeo
  { code: "PL",  name: "Premier",    acc: "#e90052", label: "Jornada" },
  { code: "PD",  name: "LaLiga",     acc: "#ff4b44", label: "Jornada" },
  { code: "BL1", name: "Bundesliga", acc: "#ff2a3d", label: "Spieltag" },
  { code: "SA",  name: "Serie A",    acc: "#1e9bff", label: "Giornata" },
];

// Colores por club: [expresión sobre el nombre normalizado, fondo, texto]
const COLORS = [
  [/arsenal/, "#ef0107", "#fff"], [/bournemouth/, "#da291c", "#000"], [/manchester city/, "#6cabdd", "#0b1f3a"],
  [/chelsea/, "#034694", "#fff"], [/brighton/, "#0057b8", "#fff"], [/everton/, "#003399", "#fff"],
  [/liverpool/, "#c8102e", "#f6eb61"], [/leeds/, "#ffffff", "#1d428a"], [/fulham/, "#ffffff", "#000"],
  [/brentford/, "#e30613", "#fff"], [/hull/, "#f5a12d", "#000"], [/tottenham/, "#ffffff", "#132257"],
  [/manchester united/, "#da291c", "#fbe122"], [/newcastle/, "#241f20", "#fff"], [/aston villa/, "#670e36", "#95bfe5"],
  [/crystal palace/, "#1b458f", "#fff"], [/west ham/, "#7a263a", "#1bb1e7"], [/nottingham/, "#dd0000", "#fff"],
  [/wolverhampton|wolves/, "#fdb913", "#000"], [/sunderland/, "#eb172b", "#fff"], [/ipswich/, "#0044a9", "#fff"],
  [/coventry/, "#6cace4", "#000"], [/burnley/, "#6c1d45", "#99d6ea"],
  [/malaga/, "#0b5aa8", "#fff"], [/barcelona/, "#a50044", "#ffd400"], [/real madrid/, "#ffffff", "#2b2a6b"],
  [/osasuna/, "#c8102e", "#0a1f5c"], [/atletico/, "#cb3524", "#fff"], [/valencia/, "#ffffff", "#000"],
  [/betis/, "#00954c", "#fff"], [/racing/, "#00843d", "#fff"], [/elche/, "#ffffff", "#05642c"],
  [/sevilla/, "#ffffff", "#d81920"], [/real sociedad/, "#0067b1", "#fff"], [/getafe/, "#005999", "#fff"],
  [/deportivo/, "#1b65b0", "#fff"], [/athletic/, "#ee2523", "#fff"], [/villarreal/, "#ffe667", "#005187"],
  [/celta/, "#8ac3ee", "#000"], [/espanyol/, "#007fc8", "#fff"], [/rayo/, "#ffffff", "#e53027"],
  [/mallorca/, "#e20613", "#000"], [/alaves/, "#0761af", "#fff"], [/levante/, "#b4053f", "#004d98"],
  [/girona/, "#cd2534", "#fff"], [/oviedo/, "#0d3e8c", "#fff"],
  [/dortmund/, "#fde100", "#000"], [/augsburg/, "#ba3733", "#fff"], [/werder|bremen/, "#1d9053", "#fff"],
  [/leverkusen/, "#e32221", "#000"], [/mainz/, "#c3141e", "#fff"], [/freiburg/, "#000000", "#ff2a2a"],
  [/hoffenheim/, "#1961b5", "#fff"], [/bayern/, "#dc052d", "#fff"], [/koln|cologne/, "#ffffff", "#ed1c24"],
  [/leipzig/, "#ffffff", "#dd0741"], [/frankfurt/, "#e1000f", "#000"], [/monchengladbach|gladbach/, "#ffffff", "#000"],
  [/stuttgart/, "#ffffff", "#e32219"], [/union berlin/, "#eb1923", "#fff"], [/wolfsburg/, "#65b32e", "#fff"],
  [/hamburg/, "#0a3f86", "#fff"], [/schalke/, "#004d9d", "#fff"], [/heidenheim/, "#e2001a", "#003b79"],
  [/st\.? pauli/, "#624839", "#fff"], [/elversberg/, "#000000", "#fff"], [/paderborn/, "#0055a0", "#fff"],
  [/lazio/, "#87d8f7", "#0b1f3a"], [/roma\b/, "#8e1f2f", "#f0bc42"], [/inter\b|internazionale/, "#0068a8", "#000"],
  [/torino/, "#8a1e03", "#fff"], [/napoli/, "#12a0d7", "#fff"], [/milan\b/, "#fb090b", "#000"],
  [/como/, "#003b80", "#fff"], [/bologna/, "#a21c26", "#fff"], [/udinese/, "#000000", "#fff"],
  [/frosinone/, "#fde700", "#004a99"], [/juventus/, "#ffffff", "#000"], [/monza/, "#e40613", "#fff"],
  [/atalanta/, "#1e71b8", "#000"], [/fiorentina/, "#592c82", "#fff"], [/genoa/, "#a51d2d", "#001e47"],
  [/parma/, "#ffd200", "#1b4094"], [/cagliari/, "#a50f2d", "#0c2a5b"], [/lecce/, "#ffd600", "#e30613"],
  [/verona/, "#00306c", "#ffd200"], [/sassuolo/, "#00a752", "#000"], [/cremonese/, "#e30613", "#9a9a9a"],
];
// Nombre que sale en pantalla (si no, el shortName de la API en mayúsculas)
const NAMES = [
  [/barcelona/, "BARÇA"], [/atletico/, "ATLÉTICO"], [/manchester city/, "MAN CITY"], [/manchester united/, "MAN UTD"],
  [/tottenham/, "TOTTENHAM"], [/crystal palace/, "C. PALACE"], [/nottingham/, "FOREST"], [/wolverhampton/, "WOLVES"],
  [/internazionale|inter\b/, "INTER"], [/milan\b/, "MILAN"], [/roma\b/, "ROMA"], [/bayern/, "BAYERN"],
  [/leverkusen/, "LEVERKUSEN"], [/monchengladbach/, "GLADBACH"], [/koln/, "KÖLN"], [/leipzig/, "LEIPZIG"],
  [/real sociedad/, "REAL SOCIEDAD"], [/athletic/, "ATHLETIC"], [/betis/, "BETIS"], [/deportivo/, "DEPORTIVO"],
  [/brighton/, "BRIGHTON"], [/hull/, "HULL"], [/leeds/, "LEEDS"], [/sevilla/, "SEVILLA"], [/racing/, "RACING"],
  [/como/, "COMO"], [/newcastle/, "NEWCASTLE"], [/west ham/, "WEST HAM"], [/aston villa/, "ASTON VILLA"],
];
const MESES = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"];

const norm = s => (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
function colorsFor(name) {
  const n = norm(name);
  const hit = COLORS.find(([re]) => re.test(n));
  if (hit) return [hit[1], hit[2]];
  let h = 0; for (const c of n) h = (h * 31 + c.charCodeAt(0)) % 360;   // color estable de reserva
  return [`hsl(${h} 65% 42%)`, "#fff"];
}
function displayName(team) {
  const n = norm(team.name);
  const hit = NAMES.find(([re]) => re.test(n));
  return hit ? hit[1] : (team.shortName || team.name).toUpperCase();
}
const iso = d => d.toISOString().slice(0, 10);
const sleep = ms => new Promise(r => setTimeout(r, ms));

// Respeta el limitador de la API: lee X-Requests-Available-Minute y X-RequestCounter-Reset
// y, si se agota el cupo o devuelve 429, espera lo que indica antes de seguir.
async function api(p, intento = 1) {
  const res = await fetch(API + p, { headers: { "X-Auth-Token": process.env.FOOTBALL_DATA_TOKEN || "proxy" } });
  const quedan = Number(res.headers.get("x-requests-available-minute"));
  const reset = Number(res.headers.get("x-requestcounter-reset")) || 60;
  if (res.status === 429 && intento <= 3) {
    console.error(`Límite de la API alcanzado; espero ${reset + 1} s…`);
    await sleep((reset + 1) * 1000);
    return api(p, intento + 1);
  }
  if (!res.ok) throw new Error(`football-data ${p} -> HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
  if (Number.isFinite(quedan) && quedan <= 1) await sleep((reset + 1) * 1000);
  return res.json();
}

async function main(argv = process.argv.slice(2), apiFn = api, pause = 0) {
  const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
  const top = +arg("--top", 7);
  let hasta = arg("--hasta"), desde = arg("--desde");
  if (!hasta) { // último lunes (o ayer, si hoy es martes)
    const d = new Date(); d.setUTCHours(12, 0, 0, 0);
    while (d.getUTCDay() !== 1) d.setUTCDate(d.getUTCDate() - 1);
    hasta = iso(d);
  }
  if (!desde) { const d = new Date(hasta + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() - 3); desde = iso(d); }
  // la API trata dateTo como exclusivo en algunos casos: pedimos un día más y filtramos
  const hastaMas = (() => { const d = new Date(hasta + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + 1); return iso(d); })();

  const teams = {}, byId = {};
  const keyFor = t => {
    if (byId[t.id]) return byId[t.id];
    let k = (t.tla || t.shortName || t.name).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 3) || "EQ";
    let key = k, i = 2; while (teams[key]) key = k + i++;   // FCB (Barça) vs FCB (Bayern)
    const [bg, fg] = colorsFor(t.name);
    teams[key] = [displayName(t), bg, fg, k];
    return (byId[t.id] = key);
  };

  const leagues = [], losers = [], bigWins = [];
  let first = true;
  for (const C of COMPS) {
    if (!first) await sleep(pause); first = false;
    const st = await apiFn(`/competitions/${C.code}/standings`);
    const table = (st.standings.find(s => s.type === "TOTAL") || st.standings[0]).table;
    const rank = {}, topIds = new Set();
    for (const row of table.slice(0, top)) { rank[keyFor(row.team)] = row.position; topIds.add(row.team.id); }

    await sleep(pause);
    const mt = await apiFn(`/competitions/${C.code}/matches?status=FINISHED&dateFrom=${desde}&dateTo=${hastaMas}`);
    const matches = mt.matches.filter(m => {
      const day = m.utcDate.slice(0, 10);
      return day >= desde && day <= hasta && (topIds.has(m.homeTeam.id) || topIds.has(m.awayTeam.id));
    });
    const best = m => Math.min(rank[byId[m.homeTeam.id]] ?? 99, rank[byId[m.awayTeam.id]] ?? 99);
    matches.forEach(m => { keyFor(m.homeTeam); keyFor(m.awayTeam); });
    matches.sort((a, b) => best(a) - best(b));

    const rows = matches.map(m => {
      const h = byId[m.homeTeam.id], a = byId[m.awayTeam.id];
      const gh = m.score.fullTime.home, ga = m.score.fullTime.away;
      for (const [k, gf, gc, side] of [[h, gh, ga, "local"], [a, ga, gh, "visitante"]]) {
        if (rank[k] && gf < gc) losers.push(`${teams[k][0]} (${rank[k]}º ${C.name}) perdió ${gf}-${gc} de ${side}`);
        if (rank[k] && gf - gc >= 3) bigWins.push(`${teams[k][0]} (${rank[k]}º ${C.name}) ganó ${gf}-${gc}`);
      }
      return [h, gh, ga, a, "TODO"];
    });
    const mds = matches.map(m => m.matchday).filter(Boolean);
    const md = mds.length ? mds.sort((x, y) => mds.filter(v => v === y).length - mds.filter(v => v === x).length)[0] : "";
    leagues.push({ name: C.name, sub: `${C.label} ${md} · Top ${top}`.replace("  ", " "), acc: C.acc, rank, rows,
      tabla: table.slice(0, top).map(r => `${r.position}. ${displayName(r.team)} ${r.points} pts`) });
  }

  const d1 = new Date(desde + "T12:00:00Z"), d2 = new Date(hasta + "T12:00:00Z");
  const fechas = d1.getUTCMonth() === d2.getUTCMonth()
    ? `${d1.getUTCDate()}–${d2.getUTCDate()} ${MESES[d2.getUTCMonth()]}`
    : `${d1.getUTCDate()} ${MESES[d1.getUTCMonth()]}–${d2.getUTCDate()} ${MESES[d2.getUTCMonth()]}`;

  const out = {
    _meta: { fechas: `${desde}/${hasta}`, fuente: "api.football-data.org", generado: new Date().toISOString(),
      sugerencias: { perdieron_del_top: losers, goleadas_del_top: bigWins } },
    handle: "@FUTBRAIN",
    jornada: `TOP ${top} · ${fechas}`,
    hook: { lines: ["TODO", "TODO", "TODO"], victims: [] },
    leagues,
    mvp: { team: "TODO", why: "TODO" },
    clown: { team: "TODO", why: "TODO" },
    cta: { q: "¿QUIÉN ESTUVO PEOR?", opts: [] },
    teams,
  };
  const file = path.resolve(arg("--salida", path.join(__dirname, "jornada.json")));
  fs.writeFileSync(file, JSON.stringify(out, null, 1) + "\n");
  console.log(`OK -> ${file}: ${leagues.map(l => `${l.name} ${l.rows.length} partidos`).join(", ")} (${desde} a ${hasta})`);
  return out;
}

if (require.main === module) main().catch(e => { console.error(e.message); process.exit(1); });
module.exports = { main, colorsFor, displayName };
