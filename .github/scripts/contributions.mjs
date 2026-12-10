// Draws profile/contributions.svg from the GitHub contribution calendar.
// Usage: GH_TOKEN=... node .github/scripts/contributions.mjs <login> <out.svg>
import { writeFileSync } from "node:fs";

const [login, out] = process.argv.slice(2);
const res = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: { Authorization: `bearer ${process.env.GH_TOKEN}`, "Content-Type": "application/json" },
  body: JSON.stringify({
    query: `query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{
      totalContributions weeks{contributionDays{date contributionCount contributionLevel}}}}}}`,
    variables: { login },
  }),
});
const json = await res.json();
if (!res.ok || json.errors) throw new Error(JSON.stringify(json.errors ?? json));
const { totalContributions, weeks } = json.data.user.contributionsCollection.contributionCalendar;

const days = weeks.flatMap((w) => w.contributionDays);
let best = 0, run = 0;
for (const d of days) best = Math.max(best, (run = d.contributionCount ? run + 1 : 0));
// Today may have no commits yet, so it does not break the current streak.
let current = 0;
for (let i = days.length - 1 - (days.at(-1).contributionCount ? 0 : 1); i >= 0 && days[i].contributionCount; i--) current++;

const COLORS = { NONE: "#1C1C1C", FIRST_QUARTILE: "#4A2410", SECOND_QUARTILE: "#8A3E12", THIRD_QUARTILE: "#C2560F", FOURTH_QUARTILE: "#F97316" };
const X0 = 56, Y0 = 150, STEP = 13.5, SIZE = 10.5;
const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");

let cells = "", months = "";
weeks.forEach((w, i) => {
  const first = new Date(w.contributionDays[0].date + "T00:00:00Z");
  if (first.getUTCDate() <= 7) months += `<text x="${X0 + i * STEP}" y="${Y0 - 10}" class="m">${MONTHS[first.getUTCMonth()]}</text>`;
  for (const d of w.contributionDays) {
    const day = new Date(d.date + "T00:00:00Z").getUTCDay();
    cells += `<rect x="${X0 + i * STEP}" y="${Y0 + day * STEP}" width="${SIZE}" height="${SIZE}" rx="2" fill="${COLORS[d.contributionLevel]}"><title>${d.contributionCount} on ${d.date}</title></rect>`;
  }
});

const stat = (x, value, label) =>
  `<text x="${x}" y="96" class="n" text-anchor="end">${value.toLocaleString("en-US")}</text><text x="${x}" y="116" class="l" text-anchor="end">${label}</text>`;
const legend = Object.values(COLORS).map((c, i) => `<rect x="${680 + i * STEP}" y="268" width="${SIZE}" height="${SIZE}" rx="2" fill="${c}"/>`).join("");

writeFileSync(out, `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="310" viewBox="0 0 840 310" role="img" aria-label="${totalContributions} contributions in the last year">
<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#161616"/><stop offset="1" stop-color="#050505"/></linearGradient><filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/><feComposite operator="in" in2="SourceGraphic"/></filter></defs>
<style>text{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif}.mono,.l,.m{font-family:ui-monospace,SFMono-Regular,"SF Mono",Menlo,Consolas,monospace}.l{font-size:11px;fill:#737373;letter-spacing:2px}.m{font-size:11px;fill:#737373}.n{font-size:26px;font-weight:700;fill:#FAFAFA}</style>
<rect x="0.5" y="0.5" width="839" height="309" rx="24" fill="url(#bg)" stroke="#262626"/>
<rect x="0.5" y="0.5" width="839" height="309" rx="24" filter="url(#grain)" opacity="0.09"/>
<text x="56" y="68" class="mono" font-size="14" font-weight="700" fill="#F97316" letter-spacing="4">CONTRIBUTIONS</text>
<text x="56" y="92" font-size="14" fill="#A3A3A3">Last 12 months, public and private</text>
${stat(505, totalContributions, "TOTAL")}${stat(655, current, "CURRENT STREAK")}${stat(784, best, "BEST STREAK")}
${months}${cells}
<text x="56" y="277" class="m">Updated ${days.at(-1).date}</text>
<text x="672" y="277" class="m" text-anchor="end">Less</text>${legend}<text x="${680 + 5 * STEP + 4}" y="277" class="m">More</text>
</svg>
`);
console.log(`wrote ${out}: ${totalContributions} contributions, streak ${current}, best ${best}`);
