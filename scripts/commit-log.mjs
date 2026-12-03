#!/usr/bin/env node
// Builds assets/commit-log.svg ("Commit log: a year of building") from the public
// GitHub contribution calendar. No token needed. On any fetch/parse failure it exits 0
// and leaves the existing SVG alone, so the daily Action never commits a broken card.
//
// Env: GH_USERNAME (default sarasinha1207), OUTPUT_PATH (default assets/commit-log.svg)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmt = (iso) => { const d = new Date(`${iso}T00:00:00Z`); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Palette: indigo night into coral, matching the rest of the profile.
const C = { bg0: "#141530", bg1: "#0C0D1F", line: "#7F7BD6", text: "#EDEBFA", muted: "#A3A1C2", accent: "#FF8E8E" };
const LEVELS = ["#1E2042", "#3A2F72", "#6A43B5", "#C2569B", "#FF6B6B"];

export function parseCalendar(html) {
  const counts = new Map();
  for (const m of html.matchAll(/<tool-tip[^>]*\bfor="([^"]+)"[^>]*>([^<]*)</g)) {
    const n = m[2].trim().match(/^(\d+)\s+contribution/);
    counts.set(m[1], n ? Number(n[1]) : 0);
  }
  const days = [];
  for (const m of html.matchAll(/<td[^>]*ContributionCalendar-day[^>]*>/g)) {
    const date = m[0].match(/data-date="([^"]+)"/)?.[1];
    if (!date) continue;
    const id = m[0].match(/\bid="([^"]+)"/)?.[1];
    days.push({ date, count: counts.get(id) ?? 0, level: Number(m[0].match(/data-level="(\d)"/)?.[1] ?? 0) });
  }
  return days.sort((a, b) => a.date.localeCompare(b.date));
}

export function stats(days) {
  let total = 0, active = 0, run = 0, best = 0, bestEnd = 0, peak = days[0];
  days.forEach((d, i) => {
    total += d.count;
    if (d.count > 0) {
      active++;
      if (++run > best) { best = run; bestEnd = i; }
      if (d.count > peak.count) peak = d;
    } else run = 0;
  });
  return { total, active, best, bestStart: bestEnd - best + 1, bestEnd, peak };
}

export function render(days, login, fetchedAt) {
  const W = 1200, H = 420, CELL = 15, STEP = 19, GX = 112, GY = 190;
  const s = stats(days);
  const offset = new Date(`${days[0].date}T00:00:00Z`).getUTCDay();
  const weeks = Math.floor((days.length - 1 + offset) / 7) + 1;
  const at = (i) => { const w = Math.floor((i + offset) / 7), r = (i + offset) % 7; return { w, r, x: GX + w * STEP, y: GY + r * STEP }; };

  // Serpentine route: down even weeks, up odd weeks. The head "eats" each active day as it passes.
  const mid = (w, r) => [GX + w * STEP + CELL / 2, GY + r * STEP + CELL / 2];
  const route = [];
  for (let w = 0; w < weeks; w++) for (let k = 0; k < 7; k++) route.push(mid(w, w % 2 ? 6 - k : k));
  route.unshift([route[0][0], route[0][1] - STEP]);
  route.push([route.at(-1)[0] + STEP, route.at(-1)[1]]);
  const DT = 0.05, BEGIN = 2.2, run = (route.length - 1) * DT, loop = (run + 3).toFixed(2), runFrac = (run / loop).toFixed(4);
  const routeD = "M" + route.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" L");
  const stepOf = ({ w, r }) => w * 7 + (w % 2 ? 6 - r : r) + 1;

  const cells = days.map((d, i) => {
    const p = at(i), fill = LEVELS[d.level] ?? LEVELS[0];
    const eat = d.count > 0
      ? `<animate attributeName="fill" values="${fill};${LEVELS[0]};${LEVELS[0]}" keyTimes="0;${((stepOf(p) * DT) / loop).toFixed(4)};1" calcMode="discrete" dur="${loop}s" begin="${BEGIN}s" repeatCount="indefinite"/>`
      : "";
    return `<rect class="c" style="animation-delay:${(0.2 + (p.w + p.r * 1.5) * 0.016).toFixed(3)}s" x="${p.x}" y="${p.y}" width="${CELL}" height="${CELL}" rx="3.5" fill="${fill}"><title>${d.count} contribution${d.count === 1 ? "" : "s"} · ${fmt(d.date)}</title>${eat}</rect>`;
  }).join("\n    ");

  const SEG = 8;
  const snake = Array.from({ length: SEG }, (_, k) => {
    const seg = SEG - 1 - k; // tail first so the head draws on top
    const size = CELL - seg * 0.9, fill = seg === 0 ? "#FFF1F1" : seg < 3 ? LEVELS[4] : seg < 5 ? LEVELS[3] : LEVELS[2];
    const begin = (BEGIN + seg * DT).toFixed(3);
    const eyes = seg === 0 ? `<circle cx="${(size / 2 - 4).toFixed(1)}" cy="-2.6" r="1.3" fill="${C.bg1}"/><circle cx="${(size / 2 - 4).toFixed(1)}" cy="2.6" r="1.3" fill="${C.bg1}"/>` : "";
    return `<g opacity="0"><animateMotion path="${routeD}" rotate="auto" dur="${loop}s" begin="${begin}s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;${runFrac};1"/><animate attributeName="opacity" values="${(1 - seg * 0.07).toFixed(2)};0" keyTimes="0;${runFrac}" calcMode="discrete" dur="${loop}s" begin="${begin}s" repeatCount="indefinite"/><rect x="${(-size / 2).toFixed(1)}" y="${(-size / 2).toFixed(1)}" width="${size.toFixed(1)}" height="${size.toFixed(1)}" rx="${(size / 2.6).toFixed(1)}" fill="${fill}"/>${eyes}</g>`;
  }).join("\n    ");

  let last = -1;
  const months = [];
  days.forEach((d, i) => { const m = Number(d.date.slice(5, 7)) - 1; if (m !== last) { last = m; months.push({ w: at(i).w, m }); } });
  if (months.length > 1 && months[1].w - months[0].w < 3) months.shift(); // partial first month would overlap
  const monthSvg = months.map(({ w, m }) => `<text x="${GX + w * STEP}" y="${GY - 12}">${MONTHS[m]}</text>`).join("");

  const first = days[0].date, lastDay = days.at(-1).date;
  const tiles = [
    ["CONTRIBUTIONS", s.total.toLocaleString("en-US"), `${fmt(first).slice(-8)} – ${fmt(lastDay).slice(-8)}`],
    ["ACTIVE DAYS", s.active, `of ${days.length} days`],
    ["LONGEST STREAK", s.best, s.best ? `${fmt(days[s.bestStart].date).slice(0, -5)} – ${fmt(days[s.bestEnd].date).slice(0, -5)}` : "—"],
    ["BUSIEST DAY", s.peak.count, fmt(s.peak.date)],
  ].map(([label, value, sub], i) => `<g transform="translate(${600 + i * 150} 60)"><text class="m" font-size="10" letter-spacing="1.8" fill="${C.accent}">${label}</text><text class="h" y="44" font-size="36" font-weight="700" fill="${C.text}">${esc(value)}</text><text class="m" y="64" font-size="9.5" fill="${C.muted}">${esc(sub)}</text></g>`).join("\n    ");

  const legendX = W - 220;
  const legend = LEVELS.map((c, i) => `<rect x="${legendX + 36 + i * 18}" y="381" width="12" height="12" rx="3" fill="${c}"/>`).join("");
  const snap = fmt(fetchedAt.slice(0, 10));

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="t d">
  <title id="t">Commit log: GitHub contributions for @${esc(login)}</title>
  <desc id="d">${s.total} contributions from ${fmt(first)} to ${fmt(lastDay)}; ${s.active} active days; longest streak ${s.best} days; busiest day ${s.peak.count} contributions on ${fmt(s.peak.date)}. Snapshot ${snap}.</desc>
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.bg0}"/><stop offset="1" stop-color="${C.bg1}"/></linearGradient>
    <radialGradient id="glow" cx="92%" cy="0%" r="65%"><stop offset="0" stop-color="${LEVELS[3]}" stop-opacity=".35"/><stop offset="1" stop-color="${LEVELS[2]}" stop-opacity="0"/></radialGradient>
  </defs>
  <style>
    .h { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; }
    .m { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace; }
    .c { transform-box: fill-box; transform-origin: center; animation: pop .7s cubic-bezier(.34,1.56,.64,1) both; }
    .f { animation: fade 1s ease both; }
    @keyframes pop { from { opacity: 0; transform: scale(.2); } to { opacity: 1; transform: none; } }
    @keyframes fade { from { opacity: 0; } to { opacity: 1; } }
    @media (prefers-reduced-motion: reduce) { .c, .f { animation: none; } .snake { display: none; } }
  </style>
  <rect width="${W}" height="${H}" rx="20" fill="url(#bg)"/>
  <rect width="${W}" height="${H}" rx="20" fill="url(#glow)"/>
  <rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="19.5" fill="none" stroke="${C.line}" stroke-opacity=".22"/>
  <g class="f">
    <text class="m" x="56" y="66" font-size="11" letter-spacing="2.6" fill="${C.accent}">COMMIT LOG · LIVE GITHUB ACTIVITY</text>
    <text class="h" x="54" y="108" font-size="30" font-weight="700" fill="${C.text}">A year of building,</text>
    <text class="h" x="54" y="142" font-size="30" font-weight="300" fill="${C.muted}">one square at a time.</text>
    ${tiles}
  </g>
  <g class="m" font-size="10.5" fill="${C.muted}">${monthSvg}</g>
  <g class="m" font-size="10" fill="${C.muted}" text-anchor="end"><text x="${GX - 12}" y="${GY + STEP + 11}">Mon</text><text x="${GX - 12}" y="${GY + 3 * STEP + 11}">Wed</text><text x="${GX - 12}" y="${GY + 5 * STEP + 11}">Fri</text></g>
  <g>
    ${cells}
  </g>
  <g class="snake">
    ${snake}
  </g>
  <g class="f m" font-size="10.5" fill="${C.muted}">
    <text x="56" y="391">Source: public contribution calendar for @${esc(login)} · snapshot ${snap} · refreshed daily</text>
    <text x="${legendX}" y="391">Less</text>${legend}<text x="${legendX + 36 + 5 * 18 + 4}" y="391">More</text>
  </g>
</svg>
`;
}

async function main() {
  const login = process.env.GH_USERNAME || "sarasinha1207";
  const out = process.env.OUTPUT_PATH || "assets/commit-log.svg";
  let days;
  try {
    const res = await fetch(`https://github.com/users/${login}/contributions`, { headers: { "User-Agent": "profile-readme-commit-log" } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    days = parseCalendar(await res.text());
    if (days.length < 300) throw new Error(`only parsed ${days.length} days`);
  } catch (err) {
    console.warn(`Could not refresh contributions (${err.message}); leaving ${out} unchanged.`);
    return;
  }
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  fs.writeFileSync(out, render(days, login, new Date().toISOString()), "utf8");
  console.log(`Wrote ${out}: ${days.length} days, ${stats(days).total} contributions.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
