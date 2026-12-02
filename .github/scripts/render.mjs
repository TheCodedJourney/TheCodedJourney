// Renders the images in assets/ and refreshes the writing list in README.md.
//
//   GITHUB_TOKEN=$(gh auth token) node .github/scripts/render.mjs
//
// Without a token the stats card is left as it is. Everything else still renders.

import { readFile, writeFile } from "node:fs/promises";

const USER = "TheCodedJourney";
const SITE = "https://www.tomlegg.com";
const SANITY = "https://7ndvjdgr.apicdn.sanity.io/v2026-10-01/data/query/production";
const POSTS = 3;
// Markup and config languages that would otherwise drown out the real code.
const IGNORED_LANGUAGES = new Set(["HTML", "CSS", "SCSS", "Shell", "Dockerfile", "Makefile", "Procfile", "Batchfile", "PowerShell"]);

const STACK = [
  ["Front end", ["TypeScript", "React", "Astro", "Angular"]],
  ["Back end & data", ["Node.js", "C# / .NET", "PostgreSQL", "Sanity"]],
  ["Also", ["Tailwind CSS", "Three.js", "Arduino", "Vercel"]],
];

const THEMES = {
  light: { fg: "#0b0d10", muted: "#59636e", rule: "#d1d9e0", accent: "#ff5005" },
  dark: { fg: "#e8edf2", muted: "#8b949e", rule: "#30363d", accent: "#ff6a1f" },
};

const root = new URL("../../", import.meta.url);
const here = new URL("./", import.meta.url);
const W = 1200;
const failures = [];

const font = async (file) => (await readFile(new URL(`fonts/${file}`, here))).toString("base64");
const [display, mono] = await Promise.all([font("SpaceGrotesk.woff2"), font("JetBrainsMono.woff2")]);
const icons = JSON.parse(await readFile(new URL("icons.json", here), "utf8"));

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const caps = (s) => esc(s.toUpperCase());

function svg(t, height, title, body, css = "") {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${height}" viewBox="0 0 ${W} ${height}" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<style>
@font-face{font-family:SG;src:url(data:font/woff2;base64,${display}) format("woff2");font-weight:300 700}
@font-face{font-family:JBM;src:url(data:font/woff2;base64,${mono}) format("woff2");font-weight:100 800}
.d{font-family:SG,"Space Grotesk",system-ui,sans-serif;fill:${t.fg}}
.m{font-family:JBM,"JetBrains Mono",ui-monospace,monospace;font-size:17px;letter-spacing:.14em;fill:${t.muted}}
.rule{stroke:${t.rule};stroke-width:1.5}
${css}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
${body}
</svg>
`;
}

// ---------------------------------------------------------------- header

function header(t) {
  const css = `
.name{font-size:200px;font-weight:700;letter-spacing:-8px}
.outline{fill:none;stroke:${t.fg};stroke-width:2.5}
.rise{animation:rise 1s cubic-bezier(.2,.8,.2,1) both}
.fade{animation:fade .8s ease-out both}
.draw{stroke-dasharray:${W};animation:draw 1.2s cubic-bezier(.6,0,.2,1) both}
@keyframes rise{from{transform:translateY(180px)}}
@keyframes fade{from{opacity:0;transform:translateY(8px)}}
@keyframes draw{from{stroke-dashoffset:${W}}}`;

  return svg(t, 500, "Tom Legg. Tech lead, product builder and pilot.", `
<defs>
  <clipPath id="l1"><rect x="0" y="70" width="${W}" height="168"/></clipPath>
  <clipPath id="l2"><rect x="0" y="238" width="${W}" height="168"/></clipPath>
</defs>
<g class="fade" style="animation-delay:.5s">
  <circle cx="6" cy="34" r="5" fill="${t.accent}"/>
  <text class="m" x="22" y="40">${caps(USER)}</text>
  <text class="m" x="${W}" y="40" text-anchor="end">EGCB  53°28′N  002°23′W</text>
</g>
<line class="rule draw" x1="0" y1="64" x2="${W}" y2="64"/>
<g clip-path="url(#l1)"><text class="d name rise" x="-6" y="232">TOM</text></g>
<g clip-path="url(#l2)"><text class="d name outline rise" x="-12" y="400" style="animation-delay:.12s">LEGG</text></g>
<g class="fade" style="animation-delay:.7s">
  <text class="m" x="${W}" y="300" text-anchor="end" style="fill:${t.accent}">MANCHESTER, UK</text>
  <text class="d" x="${W}" y="356" text-anchor="end" font-size="38" font-weight="400">Tech lead, product builder</text>
  <text class="d" x="${W}" y="400" text-anchor="end" font-size="38" font-weight="400">and pilot.</text>
</g>
<line class="rule draw" x1="0" y1="440" x2="${W}" y2="440" style="animation-delay:.2s"/>
<g class="fade" style="animation-delay:.9s">
  <text class="m" x="0" y="476">01  ENGINEERING</text>
  <text class="m" x="260" y="476">02  PRODUCTS</text>
  <text class="m" x="480" y="476">03  FLYING</text>
  <text class="m" x="${W}" y="476" text-anchor="end">TOMLEGG.COM</text>
</g>`, css);
}

// ---------------------------------------------------------------- stack

function stack(t) {
  const row = 72;
  const body = STACK.map(([label, items], r) => {
    const y = r * row;
    const cells = items.map((name, i) => {
      if (!icons[name]) throw new Error(`No icon for ${name} in icons.json`);
      const x = 260 + i * 235;
      return `<g transform="translate(${x} ${y + 22}) scale(${28 / 24})"><path fill="${t.fg}" d="${icons[name]}"/></g>
  <text class="d" x="${x + 44}" y="${y + 45}" font-size="24" font-weight="500">${esc(name)}</text>`;
    });
    return `<line class="rule" x1="0" y1="${y + 1}" x2="${W}" y2="${y + 1}"/>
  <text class="m" x="0" y="${y + 43}">${caps(label)}</text>
  ${cells.join("\n  ")}`;
  });
  const h = STACK.length * row + 2;
  const all = STACK.flatMap(([, items]) => items).join(", ");
  return svg(t, h, `Tools I use: ${all}`, `${body.join("\n")}
<line class="rule" x1="0" y1="${h - 1}" x2="${W}" y2="${h - 1}"/>`);
}

// ---------------------------------------------------------------- stats

async function github(query, variables) {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { authorization: `bearer ${process.env.GITHUB_TOKEN}`, "content-type": "application/json", "user-agent": USER },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (!res.ok || json.errors) throw new Error(`GitHub API: ${JSON.stringify(json.errors ?? json)}`);
  return json.data;
}

async function fetchStats() {
  const { user } = await github(
    `query($login: String!) {
      user(login: $login) {
        contributionsCollection { contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } } }
        repositories(first: 100, ownerAffiliations: OWNER, isFork: false) {
          totalCount
          nodes { languages(first: 20) { edges { size node { name } } } }
        }
      }
    }`,
    { login: USER },
  );

  const { totalContributions, weeks } = user.contributionsCollection.contributionCalendar;
  const bytes = new Map();
  for (const repo of user.repositories.nodes) {
    for (const { size, node } of repo.languages.edges) {
      if (!IGNORED_LANGUAGES.has(node.name)) bytes.set(node.name, (bytes.get(node.name) ?? 0) + size);
    }
  }
  const total = [...bytes.values()].reduce((a, b) => a + b, 0);
  const sorted = [...bytes].sort((a, b) => b[1] - a[1]);
  // Anything that would round to 0% goes into "Other" rather than getting its own entry.
  const shown = sorted.slice(0, 4).filter(([, size]) => Math.round((size / total) * 100) >= 1);
  const languages = shown.map(([name, size]) => ({ name, share: size / total }));
  const rest = sorted.slice(shown.length).reduce((a, [, size]) => a + size, 0);
  if (Math.round((rest / total) * 100) >= 1) languages.push({ name: "Other", share: rest / total });

  return {
    total: totalContributions,
    repos: user.repositories.totalCount,
    weeks: weeks.map((w) => ({
      start: w.contributionDays[0].date,
      count: w.contributionDays.reduce((a, d) => a + d.contributionCount, 0),
    })),
    languages,
  };
}

function stats(t, s) {
  const month = (date) => new Date(date).toLocaleString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" }).toUpperCase();
  const fmt = (n) => n.toLocaleString("en-GB");

  const max = Math.max(1, ...s.weeks.map((w) => w.count));
  const figures = [
    ["Contributions", s.total],
    ["Repositories", s.repos],
    ["Busiest week", max],
  ].map(([label, value], i) => `<text class="m" x="${i * 400}" y="44">${caps(label)}</text>
  <text class="d" x="${i * 400 - 4}" y="148" font-size="96" font-weight="700" letter-spacing="-3">${fmt(value)}</text>`);

  // Weekly activity, drawn like an altitude profile.
  const top = 200;
  const base = 320;
  const step = W / (s.weeks.length - 1);
  const pts = s.weeks.map((w, i) => [i * step, base - (w.count / max) * (base - top)]);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const peakIndex = s.weeks.findIndex((w) => w.count === max);
  const [px, py] = pts[peakIndex];

  let languages = "";
  let height = 372;
  if (s.languages.length) {
    const shades = [1, 0.7, 0.48, 0.3, 0.16];
    let x = 0;
    const gap = 4;
    const usable = W - gap * (s.languages.length - 1);
    const bars = s.languages.map((l, i) => {
      const w = Math.max(2, l.share * usable);
      const fill = i === 0 ? t.accent : t.fg;
      const opacity = i === 0 ? 1 : shades[i];
      const bar = `<rect x="${x.toFixed(1)}" y="400" width="${w.toFixed(1)}" height="10" rx="2" fill="${fill}" fill-opacity="${opacity}"/>`;
      x += w + gap;
      return bar;
    });
    const legend = s.languages.map((l, i) => {
      const lx = i * 240;
      const fill = i === 0 ? t.accent : t.fg;
      const opacity = i === 0 ? 1 : shades[i];
      return `<rect x="${lx}" y="434" width="10" height="10" rx="2" fill="${fill}" fill-opacity="${opacity}"/>
  <text class="m" x="${lx + 20}" y="444">${caps(l.name)} <tspan style="fill:${t.fg}">${Math.round(l.share * 100)}%</tspan></text>`;
    });
    languages = `${bars.join("\n  ")}\n  ${legend.join("\n  ")}`;
    height = 462;
  }

  const summary = `${fmt(s.total)} contributions in the last year across ${s.repos} repositories, with ${max} in the busiest week.`;
  return svg(t, height, summary, `
<line class="rule" x1="0" y1="1" x2="${W}" y2="1"/>
  ${figures.join("\n  ")}
<path d="${line} L${W} ${base} L0 ${base} Z" fill="${t.accent}" fill-opacity=".1"/>
<path d="${line}" fill="none" stroke="${t.accent}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="5" fill="${t.accent}"/>
<line class="rule" x1="0" y1="${base}" x2="${W}" y2="${base}"/>
<text class="m" x="0" y="350" font-size="15">${month(s.weeks[0].start)}</text>
<text class="m" x="${W}" y="350" font-size="15" text-anchor="end">${month(s.weeks.at(-1).start)}</text>
  ${languages}`);
}

// ---------------------------------------------------------------- writing

async function writing() {
  // Straight from the site's CMS: tomlegg.com sits behind Vercel's bot challenge, which blocks Actions runners.
  const query = `*[_type == "post" && defined(slug.current)] | order(date desc) [0...${POSTS}] { title, "slug": slug.current, date, tags }`;
  const res = await fetch(`${SANITY}?query=${encodeURIComponent(query)}`);
  if (!res.ok) throw new Error(`Sanity returned ${res.status}`);
  const { result } = await res.json();
  if (!result?.length) throw new Error("Sanity returned no posts");

  const items = result.map((post) => {
    const date = new Date(post.date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
    const title = post.title.replace(/[[\]]/g, "\\$&");
    const tag = post.tags?.[0] ? post.tags[0][0].toUpperCase() + post.tags[0].slice(1) : "";
    const meta = [date, tag].filter(Boolean).join(" · ");
    return `- **[${title}](${SITE}/writing/${post.slug}/)**<br><sub>${meta}</sub>`;
  });

  const file = new URL("README.md", root);
  const readme = await readFile(file, "utf8");
  const marker = /(<!-- writing:start -->)[\s\S]*?(<!-- writing:end -->)/;
  if (!marker.test(readme)) throw new Error("README.md is missing the writing markers");
  await writeFile(file, readme.replace(marker, `$1\n${items.join("\n")}\n$2`));
}

// ---------------------------------------------------------------- run

const out = (name, body) => writeFile(new URL(`assets/${name}`, root), body);

async function step(name, fn) {
  try {
    await fn();
    console.log(`✓ ${name}`);
  } catch (err) {
    failures.push(name);
    // Shows up as an annotation on the Actions run without failing it.
    console.log(`::warning::${name} skipped: ${err.message}`);
  }
}

await step("header", () => Promise.all(Object.entries(THEMES).map(([k, t]) => out(`header-${k}.svg`, header(t)))));
await step("stack", () => Promise.all(Object.entries(THEMES).map(([k, t]) => out(`stack-${k}.svg`, stack(t)))));
await step("writing", writing);
await step("stats", async () => {
  if (!process.env.GITHUB_TOKEN) throw new Error("no GITHUB_TOKEN set");
  const s = await fetchStats();
  await Promise.all(Object.entries(THEMES).map(([k, t]) => out(`stats-${k}.svg`, stats(t, s))));
});

if (failures.length) console.log(`Done with ${failures.length} skipped: ${failures.join(", ")}`);
