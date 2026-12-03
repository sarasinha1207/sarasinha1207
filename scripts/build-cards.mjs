#!/usr/bin/env node
// Builds the static section cards: assets/engine-room.svg and assets/developer-id.svg.
// Run by hand after editing the content below: node scripts/build-cards.mjs
// Logos come from simple-icons (CC0) and are tinted with the profile palette.
import fs from "node:fs";

const P = {
  bg: "#0C0D1F", bg0: "#141530", panel: "#10112A", chip: "#1E2042", edgeLine: "#2C2E58",
  line: "#7F7BD6", text: "#EDEBFA", muted: "#A3A1C2", dim: "#6F6D92",
  accent: "#FF8E8E", coral: "#FF6B6B", rose: "#C2569B", violet: "#6A43B5", deep: "#3A2F72",
};
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const SANS = `font-family="Arial,Helvetica,sans-serif"`;
const MONO = `font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace"`;

// Defs shared by both cards: body gradient, two-tone edge, halos and the dotted backdrop.
const DEFS = `
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${P.bg}"/><stop offset=".58" stop-color="${P.bg0}"/><stop offset="1" stop-color="#1A1233"/></linearGradient>
  <linearGradient id="edge"><stop stop-color="${P.line}" stop-opacity=".85"/><stop offset=".5" stop-color="${P.dim}" stop-opacity=".25"/><stop offset="1" stop-color="${P.coral}" stop-opacity=".8"/></linearGradient>
  <linearGradient id="hot"><stop stop-color="#FFB3B3"/><stop offset="1" stop-color="${P.coral}"/></linearGradient>
  <linearGradient id="cool"><stop stop-color="#C9C6FF"/><stop offset="1" stop-color="${P.line}"/></linearGradient>
  <radialGradient id="halo"><stop stop-color="${P.violet}" stop-opacity=".42"/><stop offset="1" stop-color="${P.violet}" stop-opacity="0"/></radialGradient>
  <radialGradient id="redhalo"><stop stop-color="${P.coral}" stop-opacity=".2"/><stop offset="1" stop-color="${P.coral}" stop-opacity="0"/></radialGradient>
  <pattern id="dots" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8" fill="${P.muted}" opacity=".16"/></pattern>
  <filter id="blur"><feGaussianBlur stdDeviation="24"/></filter>
  <filter id="shadow" x="-40%" y="-30%" width="180%" height="180%"><feDropShadow dx="0" dy="18" stdDeviation="15" flood-color="#000" flood-opacity=".6"/></filter>`;
const STYLE = (extra = "") => `<style>.pulse{animation:pulse 4s ease-in-out infinite}.tw{animation:pulse 4s ease-in-out infinite}.dash{stroke-dasharray:3 7;animation:dash 28s linear infinite}.rise{opacity:0;animation:rise .75s ease-out forwards}.d1{animation-delay:.18s}.d2{animation-delay:.36s}.d3{animation-delay:.54s}@keyframes pulse{50%{opacity:.35}}@keyframes dash{to{stroke-dashoffset:-300}}@keyframes rise{to{opacity:1}}${extra}@media(prefers-reduced-motion:reduce){.pulse,.tw,.dash,.rise,.scan{animation:none;opacity:1}}</style>`;
const frame = (W, H) => `<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="24" fill="url(#bg)" stroke="url(#edge)"/><rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="23" fill="url(#dots)"/>`;

async function icon(slug) {
  const res = await fetch(`https://cdn.jsdelivr.net/npm/simple-icons@13/icons/${slug}.svg`);
  if (!res.ok) throw new Error(`icon ${slug}: HTTP ${res.status}`);
  return (await res.text()).match(/ d="([^"]+)"/)[1];
}
const glyph = async (slug, size, color) => {
  const s = size / 24;
  return `<path transform="translate(${-size / 2} ${-size / 2}) scale(${s.toFixed(3)})" d="${await icon(slug)}" fill="${color}"/>`;
};

/* ------------------------------------------------------------------ Engine room */
async function engineRoom() {
  const W = 1200, H = 680, CX = 270, CY = 414;

  // Orbit nodes: [slug, label, ring color]. Nodes are spaced evenly; ring B is offset half a step.
  const ringA = [["python", "Python", P.accent], ["react", "React", P.line], ["googlegemini", "Gemini", P.coral], ["typescript", "TypeScript", P.rose], ["javascript", "JavaScript", P.accent], ["nextdotjs", "Next.js", P.line]];
  const ringB = [["scikitlearn", "scikit-learn", P.accent], ["git", "Git", P.coral], ["nodedotjs", "Node.js", P.rose], ["tailwindcss", "Tailwind CSS", P.line], ["mongodb", "MongoDB", P.accent], ["pandas", "pandas", P.coral], ["jupyter", "Jupyter", P.rose], ["vercel", "Vercel", P.line], ["streamlit", "Streamlit", P.coral]];
  const node = async ([slug, name, c], x, y, r, dur, dir) => `<g transform="translate(${x} ${y})"><g><animateTransform attributeName="transform" type="rotate" from="0" to="${-dir * 360}" dur="${dur}s" repeatCount="indefinite"/><circle r="${r + 4}" fill="#121433" stroke="${P.dim}"/><circle r="${r}" fill="${P.panel}" stroke="${c}" stroke-opacity=".75"/>${await glyph(slug, r * 1.05, c)}<title>${name}</title></g></g>`;
  const spin = (inner, dur, dir) => `<g><animateTransform attributeName="transform" type="rotate" from="0 ${CX} ${CY}" to="${dir * 360} ${CX} ${CY}" dur="${dur}s" repeatCount="indefinite"/>${inner}</g>`;
  const place = (list, R, r, dur, dir, offset) => Promise.all(list.map((n, i) => {
    const a = ((i + offset) / list.length) * 2 * Math.PI - Math.PI / 2;
    return node(n, (CX + R * Math.cos(a)).toFixed(1), (CY + R * Math.sin(a)).toFixed(1), r, dur, dir);
  })).then((x) => x.join(""));
  const A = await place(ringA, 135, 23, 52, 1, 0);
  const B = await place(ringB, 196, 20, 76, -1, 0.5);

  // Category panels: [x, y, w, h, accent, title, chips]. Chips sit in a 2-column grid.
  const panels = [
    [584, 165, 278, 126, P.line, "01 / LANGUAGES", [["Py", "Python"], ["TS", "TypeScript"], ["JS", "JavaScript"], ["SQL", "SQL"], ["H5", "HTML5"], ["C3", "CSS3"]]],
    [878, 165, 280, 126, P.rose, "02 / FRONTEND", [["R", "React"], ["N", "Next.js"], ["TW", "Tailwind CSS"], ["UI", "Responsive UI"], ["A11", "Accessibility"]]],
    [584, 303, 278, 156, P.accent, "03 / AI + ML", [["G", "Gemini API"], ["SK", "scikit-learn"], ["XG", "XGBoost"], ["pd", "pandas"], ["SH", "SHAP"], ["St", "Streamlit"], ["Ju", "Jupyter"]]],
    [878, 303, 280, 156, P.coral, "04 / BACKEND + DATA", [["JS", "Node.js"], ["Ex", "Express.js"], ["API", "REST APIs"], ["Z", "Zod"], ["M", "MongoDB"], ["SQL", "MySQL"]]],
    [584, 471, 360, 174, P.line, "05 / TOOLS + DEPLOYMENT", [["G", "Git"], ["GH", "GitHub"], ["GA", "GitHub Actions"], ["V", "Vercel"], ["PM", "Postman"], ["VS", "VS Code"], ["St", "Streamlit Cloud"]]],
  ];
  const tints = [P.accent, P.line, P.rose, P.coral, P.muted];
  const panelSvg = panels.map(([x, y, w, h, c, title, items], pi) => {
    const cw = (w - 44) / 2, step = h > 150 ? 30 : 30;
    const chips = items.map(([abbr, label], i) => {
      const cx = x + 16 + (i % 2) * (cw + 12), cy = y + 39 + Math.floor(i / 2) * step, t = tints[(i + pi) % tints.length];
      return `<g><rect x="${cx}" y="${cy}" width="${cw}" height="22" rx="7" fill="${P.chip}" stroke="${P.edgeLine}"/><rect x="${cx + 5}" y="${cy + 5}" width="12" height="12" rx="3" fill="${t}"/><text x="${cx + 11}" y="${cy + 14}" text-anchor="middle" fill="${P.bg}" ${SANS} font-size="${abbr.length > 2 ? 6 : 7.5}" font-weight="700">${esc(abbr)}</text><text x="${cx + 22}" y="${cy + 15}" fill="${P.text}" ${SANS} font-size="10.5">${esc(label)}</text></g>`;
    }).join("");
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="13" fill="${P.panel}" fill-opacity=".9" stroke="${P.edgeLine}"/><rect x="${x}" y="${y}" width="${w}" height="2.5" rx="1.25" fill="${c}"/><text x="${x + 17}" y="${y + 24}" fill="${c}" ${MONO} font-size="10" letter-spacing="1">${esc(title)}</text>${chips}`;
  }).join("\n  ");

  // Panel 06: large logo rows with a status line, like a "now playing" list.
  const rows = [["vercel", "Vercel", "SHIPPING", P.text], ["googlecloud", "Google Cloud", "EXPLORING", P.accent], [null, "Azure", "EXPLORING", P.line], ["web3dotjs", "Web3", "CURIOUS", P.rose]];
  const cloudRows = (await Promise.all(rows.map(async ([slug, name, status, c], i) => {
    const y = 516 + i * 31;
    const mark = slug ? `<g transform="translate(989 ${y})">${await glyph(slug, 13, c)}</g>` : `<text x="989" y="${y + 4}" text-anchor="middle" fill="${c}" ${SANS} font-size="10" font-weight="700">Az</text>`;
    return `<circle cx="989" cy="${y}" r="12" fill="${P.chip}" stroke="${c}" stroke-opacity=".6"/>${mark}<text x="1010" y="${y - 1}" fill="${P.text}" ${SANS} font-size="12.5" font-weight="700">${name}</text><text x="1010" y="${y + 11}" fill="${c}" ${MONO} font-size="7.5" letter-spacing=".8">${status}</text>`;
  }))).join("");

  const stars = [[63, 212], [456, 201], [475, 569], [88, 587], [521, 357], [160, 250], [380, 610]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.4"/>`).join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="title desc">
<title id="title">My engine room: Sara Sinha's toolkit</title>
<desc id="desc">Orbit of 15 tools (Python, React, Gemini, TypeScript, JavaScript, Next.js, scikit-learn, Git, Node.js, Tailwind CSS, MongoDB, pandas, Jupyter, Vercel, Streamlit) around Sara's monogram and a skills map. Languages: Python, TypeScript, JavaScript, SQL, HTML5, CSS3. Frontend: React, Next.js, Tailwind CSS, responsive UI, accessibility. AI and ML: Gemini API, scikit-learn, XGBoost, pandas, SHAP, Streamlit, Jupyter. Backend and data: Node.js, Express.js, REST APIs, Zod, MongoDB, MySQL. Tools and deployment: Git, GitHub, GitHub Actions, Vercel, Postman, VS Code, Streamlit Cloud. Cloud: shipping on Vercel, exploring Google Cloud and Azure, curious about Web3.</desc>
<defs>${DEFS}</defs>
${STYLE()}
${frame(W, H)}
<ellipse class="pulse" cx="${CX - 6}" cy="${CY + 8}" rx="290" ry="295" fill="url(#halo)"/><ellipse cx="1100" cy="530" rx="190" ry="180" fill="url(#redhalo)" filter="url(#blur)"/>
<text x="42" y="39" fill="${P.muted}" ${MONO} font-size="11" letter-spacing="1.7">02 / MY ENGINE ROOM</text>
<text class="rise" x="39" y="102" fill="${P.text}" ${SANS} font-size="42" font-weight="700" letter-spacing="-.8">IDEAS IN. PRODUCTS OUT.</text>
<text x="42" y="133" fill="${P.muted}" ${MONO} font-size="10" letter-spacing="1.5">LANGUAGES / AI + ML / FULL-STACK / CLOUD</text>
<path d="M42 151H1158" stroke="${P.edgeLine}"/>
<g class="tw" fill="#D9D6FF">${stars}</g>
<g fill="none"><ellipse cx="${CX}" cy="${CY}" rx="135" ry="130" stroke="${P.line}" stroke-opacity=".27"/><ellipse cx="${CX}" cy="${CY}" rx="211" ry="204" stroke="${P.line}" stroke-opacity=".2"/><ellipse class="dash" cx="${CX}" cy="${CY}" rx="184" ry="174" stroke="${P.rose}" stroke-opacity=".35"/><circle cx="${CX}" cy="${CY}" r="94" stroke="${P.line}" stroke-opacity=".22"/></g>
${spin(A, 52, 1)}
${spin(B, 76, -1)}
<circle cx="${CX}" cy="${CY}" r="75" fill="${P.panel}" stroke="${P.line}" stroke-opacity=".7"/><circle cx="${CX}" cy="${CY}" r="66" fill="#141636" stroke="url(#edge)"/>
<text x="${CX}" y="${CY - 7}" text-anchor="middle" fill="url(#hot)" ${SANS} font-size="35" font-weight="700">SS</text>
<text x="${CX}" y="${CY + 16}" text-anchor="middle" fill="${P.text}" ${MONO} font-size="9" letter-spacing="1">AI · FULL-STACK</text>
<text x="${CX}" y="${CY + 32}" text-anchor="middle" fill="${P.dim}" ${MONO} font-size="8">LEARN / BUILD / SHIP</text>
<g ${MONO} font-size="9" fill="${P.muted}"><text x="49" y="660">PYTHON-FIRST</text><text x="400" y="660">GENAI IN PRODUCTION</text><path d="M42 646H554" stroke="${P.edgeLine}"/></g>
${panelSvg}
<rect x="960" y="471" width="198" height="174" rx="13" fill="${P.panel}" fill-opacity=".9" stroke="${P.edgeLine}"/><rect x="960" y="471" width="198" height="2.5" rx="1.25" fill="${P.coral}"/><text x="977" y="495" fill="${P.coral}" ${MONO} font-size="10" letter-spacing="1">06 / CLOUD + NEXT</text>
${cloudRows}
<text x="1158" y="667" text-anchor="end" fill="${P.dim}" ${MONO} font-size="9" letter-spacing="1.6">LEARN / BUILD / SHIP</text>
</svg>
`;
}

/* ----------------------------------------------------------------- Developer ID */
function developerId() {
  const W = 1200, H = 800, PX = 268, PY = 24; // PX, PY: lanyard pivot

  let bx = 116;
  const barcode = [...("sarasinha1207developerid")].map((ch, i) => {
    const w = (ch.charCodeAt(0) % 4) + 2, r = `<rect x="${bx}" y="611" width="${w}" height="33"/>`;
    bx += w + 3 + (i % 3);
    return bx < 420 ? r : "";
  }).join("");

  const metrics = [
    [519, 192, P.line, "SHIPPED", `<text class="rise d1" x="536" y="242" fill="url(#cool)" ${SANS} font-size="43" font-weight="700">20+</text><text x="612" y="242" fill="${P.text}" ${SANS} font-size="12">public builds</text>`],
    [735, 192, P.rose, "CORE STACK", `<text x="752" y="239" fill="${P.text}" ${SANS} font-size="30" font-weight="700">AI + WEB</text><text x="754" y="258" fill="${P.muted}" ${MONO} font-size="9">PYTHON · NEXT.JS · GEMINI</text>`],
    [951, 207, P.coral, "HACKATHONS", `<text x="968" y="239" fill="${P.text}" ${SANS} font-size="28" font-weight="700">2 × SIH</text><text x="970" y="258" fill="${P.muted}" ${MONO} font-size="9">SMART INDIA HACKATHON</text>`],
  ].map(([x, w, c, label, body]) => `<rect x="${x}" y="160" width="${w}" height="115" rx="13" fill="${P.panel}" stroke="${P.edgeLine}"/><rect x="${x}" y="160" width="${w}" height="3" rx="1.5" fill="${c}"/><text x="${x + 19}" y="190" fill="${c}" ${MONO} font-size="9" letter-spacing="1">${label}</text>${body}`).join("");

  const focus = [
    [P.line, "AI / ML Engineering", "FORECASTING · XGBOOST · SCIKIT-LEARN · EXPLAINABLE ML"],
    [P.rose, "Generative AI Apps", "GEMINI · SCHEMA-VALIDATED OUTPUT · PRIVACY-FIRST"],
    [P.coral, "Full-Stack Products", "NEXT.JS / REACT / NODE.JS · ACCESSIBLE INTERFACES"],
  ].map(([c, title, sub], i) => {
    const y = 350 + i * 86;
    return `<rect x="519" y="${y}" width="639" height="74" rx="11" fill="#FFFFFF" fill-opacity=".025" stroke="#FFFFFF" stroke-opacity=".1"/><text x="541" y="${y + 29}" fill="${c}" ${MONO} font-size="10">0${i + 1}</text><text x="578" y="${y + 30}" fill="${P.text}" ${SANS} font-size="16" font-weight="700">${title}</text><text x="578" y="${y + 53}" fill="${P.muted}" ${MONO} font-size="9">${sub}</text><path d="M1123 ${y + 27}l8 8-8 8" fill="none" stroke="${c}" stroke-width="1.5"/>`;
  }).join("\n");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="title desc">
<title id="title">Sara Sinha: developer identity dashboard</title>
<desc id="desc">A developer ID badge for Sara Sinha (GitHub sarasinha1207), AI/ML Engineer and Full-Stack Developer, beside builder credentials: 20+ public builds, an AI and web core stack of Python, Next.js and Gemini, and two Smart India Hackathon builds. Focus areas: AI and ML engineering, generative AI apps, full-stack products. Learning path: Gemini and Next.js now, Google Cloud and Azure next.</desc>
<defs>${DEFS}
  <linearGradient id="steel"><stop stop-color="${P.text}"/><stop offset=".24" stop-color="${P.dim}"/><stop offset=".5" stop-color="#DCD9F5"/><stop offset=".77" stop-color="#55537A"/><stop offset="1" stop-color="${P.muted}"/></linearGradient>
  <linearGradient id="tile" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${P.deep}"/><stop offset=".6" stop-color="#1B1840"/><stop offset="1" stop-color="${P.bg}"/></linearGradient>
  <pattern id="carbon" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path d="M0 0V8" stroke="${P.line}" stroke-opacity=".1" stroke-width="2"/></pattern>
  <clipPath id="photo"><rect x="115" y="253" width="306" height="235" rx="12"/></clipPath>
</defs>
${STYLE(".scan{animation:scan 4.2s ease-in-out infinite}@keyframes scan{0%,100%{transform:translateY(0);opacity:.15}50%{transform:translateY(225px);opacity:.6}}")}
${frame(W, H)}
<ellipse class="pulse" cx="324" cy="370" rx="360" ry="390" fill="url(#halo)"/><ellipse cx="1120" cy="140" rx="310" ry="340" fill="url(#redhalo)"/>
<g fill="#1E2042" opacity=".55" ${SANS} font-weight="700" letter-spacing="-7"><text x="34" y="198" font-size="112">THE</text><text x="32" y="298" font-size="112">BUILDER.</text><text x="31" y="760" font-size="88">BEHIND THE CODE.</text></g>
<path d="M42 74H1158" stroke="${P.edgeLine}"/>
<text x="43" y="43" fill="${P.muted}" ${MONO} font-size="11" letter-spacing="1.7">SS / DEVELOPER ID</text>
<text x="520" y="43" fill="${P.muted}" ${MONO} font-size="11" letter-spacing="1.7">01 / BUILDER CREDENTIALS</text>
<path d="M1095 28h10l-8 19h-10zM1113 28h10l-8 19h-10zM1131 28h10l-8 19h-10z" fill="${P.coral}"/>

<!-- Badge: drops in, swings to rest on its lanyard, then floats -->
<g><animateTransform attributeName="transform" type="translate" dur="1.65s" values="0 -720;0 -720;0 9;0 -3;0 0" keyTimes="0;.06;.74;.88;1" fill="freeze"/>
 <g><animateTransform attributeName="transform" type="translate" begin="1.65s" dur="5.4s" values="0 0;0 -4;0 0;0 4;0 0" keyTimes="0;.25;.5;.75;1" repeatCount="indefinite"/>
  <g><animateTransform attributeName="transform" type="rotate" begin="1.65s" dur="7s" values="0 ${PX} ${PY};4.8 ${PX} ${PY};-3.7 ${PX} ${PY};2.2 ${PX} ${PY};-1.2 ${PX} ${PY};.55 ${PX} ${PY};-.22 ${PX} ${PY};0 ${PX} ${PY}" keyTimes="0;.1;.24;.38;.52;.68;.84;1" fill="freeze"/>
   <g filter="url(#shadow)">
    <path d="M249 -50h38l-20 200h-38z" fill="${P.deep}" stroke="${P.line}" stroke-width="1.5"/><path d="M257 -42h12l-19 184h-12z" fill="#C9C6FF" opacity=".3"/><path d="M274 -42h6l-17 184h-6z" fill="${P.coral}" opacity=".6"/>
    <rect x="244" y="142" width="48" height="44" rx="8" fill="url(#steel)" stroke="#DCD9F5"/><rect x="254" y="151" width="28" height="22" rx="4" fill="${P.bg}" stroke="${P.deep}"/><rect x="250" y="174" width="36" height="31" rx="8" fill="url(#steel)" stroke="${P.muted}"/>
    <rect x="93" y="191" width="350" height="473" rx="20" fill="#121331" stroke="${P.line}" stroke-width="1.4"/><rect x="96" y="194" width="344" height="467" rx="18" fill="url(#carbon)"/><rect x="95" y="193" width="346" height="7" rx="3" fill="${P.coral}"/><rect x="242" y="202" width="51" height="8" rx="4" fill="#06061A" stroke="${P.deep}"/>
    <text x="116" y="236" fill="${P.muted}" ${MONO} font-size="10" letter-spacing="1">SARASINHA1207 / DEVELOPER ID</text><text x="380" y="235" fill="${P.muted}" ${MONO} font-size="12">SS / 01</text>
    <rect x="115" y="253" width="306" height="235" rx="12" fill="url(#tile)" stroke="${P.deep}"/><rect x="115" y="253" width="306" height="235" rx="12" fill="url(#dots)"/>
    <g clip-path="url(#photo)"><text x="268" y="402" text-anchor="middle" fill="url(#hot)" ${SANS} font-size="128" font-weight="700" letter-spacing="-6">SS</text><rect class="scan" x="115" y="256" width="306" height="2" fill="${P.accent}"/></g>
    <rect x="116" y="254" width="304" height="233" rx="11" fill="none" stroke="${P.accent}" stroke-width="1.5" stroke-dasharray="60 1014"><animate attributeName="stroke-dashoffset" dur="5.5s" values="0;-1074" repeatCount="indefinite"/></rect>
    <rect x="126" y="450" width="150" height="28" rx="5" fill="${P.coral}"/><text x="140" y="469" fill="${P.bg}" ${MONO} font-size="10" font-weight="700" letter-spacing=".5">AI/ML · FULL-STACK</text>
    <text x="116" y="518" fill="${P.muted}" ${MONO} font-size="10" letter-spacing="1">SARA SINHA</text><text x="115" y="559" fill="${P.text}" ${SANS} font-size="34" font-weight="700">SS</text><text x="172" y="557" fill="${P.text}" ${SANS} font-size="13">AI/ML Engineer · Full-Stack Developer</text><text x="116" y="580" fill="${P.muted}" ${MONO} font-size="10">GITHUB / SARASINHA1207</text><path d="M115 597h306" stroke="${P.edgeLine}"/>
    <g fill="${P.muted}">${barcode}</g><text x="116" y="653" fill="${P.dim}" ${MONO} font-size="8" letter-spacing="1">BUILDER PASS / SS</text>
   </g>
  </g>
 </g>
</g>

<text class="rise" x="519" y="105" fill="${P.text}" ${SANS} font-size="41" font-weight="700" letter-spacing="-.4">SMART MODELS. REAL IMPACT.</text>
<text x="521" y="132" fill="${P.muted}" ${MONO} font-size="10" letter-spacing="1">AI/ML ENGINEERING / FULL-STACK DEVELOPMENT / GENAI</text>
${metrics}
<text x="521" y="318" fill="${P.muted}" ${MONO} font-size="10" letter-spacing="1.4">WHAT I DO / FOCUS AREAS</text><path d="M519 333H1158" stroke="${P.edgeLine}"/>
${focus}
<rect x="519" y="625" width="639" height="88" rx="13" fill="${P.panel}" stroke="${P.edgeLine}"/><text x="540" y="650" fill="${P.line}" ${MONO} font-size="9" letter-spacing="1.1">CURRENT LEARNING PATH</text>
<text x="540" y="681" fill="${P.text}" ${SANS} font-size="16" font-weight="700">Gemini + Next.js</text><text x="688" y="681" fill="${P.dim}" ${SANS} font-size="17">→</text><text x="717" y="681" fill="${P.text}" ${SANS} font-size="16" font-weight="700">Google Cloud + Azure</text>
<text x="540" y="699" fill="${P.muted}" ${MONO} font-size="9">SHIPPING NOW</text><text x="717" y="699" fill="${P.accent}" ${MONO} font-size="9">EXPLORING NEXT</text><text x="1140" y="699" text-anchor="end" fill="${P.dim}" ${MONO} font-size="9" letter-spacing="1">OPEN TO COLLABORATE</text>
<text x="1149" y="766" text-anchor="end" fill="${P.dim}" ${MONO} font-size="9" letter-spacing="1">LEARNING / BUILDING / SHIPPING</text>
</svg>
`;
}

fs.mkdirSync("assets", { recursive: true });
fs.writeFileSync("assets/engine-room.svg", await engineRoom(), "utf8");
fs.writeFileSync("assets/developer-id.svg", developerId(), "utf8");
console.log("Wrote assets/engine-room.svg and assets/developer-id.svg");
