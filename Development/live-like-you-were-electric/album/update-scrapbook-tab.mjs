// Updates the board's Scrapbook tab (tracker/index.html) to the current list of spreads in final/web/.
// Run: node update-scrapbook-tab.mjs
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const file = path.join(here, "..", "index.html");
let s = readFileSync(file, "utf8");

const rep = (a, b) => { if (!s.includes(a)) throw new Error(`missing: ${a.slice(0, 70)}`); s = s.replace(a, b); };
rep("thirteen spreads that run from childhood (both of us, including Felicity growing up) to Harvard, built on our Canva template with our own photos.",
  "ten spreads that run from childhood to Harvard, with both of our photos mixed together on every page, built on our Canva template.");
rep("<li><b>51 seconds</b>, 1920×1080", "<li><b>39 seconds</b>, 1920×1080");
rep(" Too long for one spot? Split it: the childhood pages in one place, the Harvard pages in another.</li>",
  " To split it: spreads 1–5 are childhood, 6–10 are us now.</li>");

const pages = [
  ["01_where-it-all-started", "Where it all started", "Baby photos, the bucket hat, birthday balloons, the duck hug, the pedal car and the school-uniform trio"],
  ["02_dressed-for-the-occasion", "style, established early", "The plaid outfit, the Easter dress, the Backyardigans look and the Grinch dress"],
  ["03_silly-since-day-one", "Silly since day one", "The dog-filter selfie, three little kids in a row and a big laugh"],
  ["04_looking-back", "Looking back", "The bandana photo, arms up in the yard, a piggyback: “Some things you only see clearly when you look back.”"],
  ["05_the-early-years", "The early years", "Snow days and sunshine: the family on the bench, the pink jackets, the snowsuit"],
  ["06_best-friends", "Best friends &amp; a lot of sunsets", "Lying on the pavement at night, the helmets selfie, a beach sunset and the jellyfish"],
  ["07_our-bucket-list", "Our Bucket List", "The plane selfie and the suitcase at dusk: the list starts now"],
  ["08_lets-go-on-an-adventure", "Let's go on an Adventure!", "Ski summit, the dunes walk, the frozen lake and the climb"],
  ["09_our-harvard-stories", "Our Harvard Stories", "The team on the grass, the stadium selfie, the H pyramid and a rooftop sunset"],
  ["10_so-much-to-see", "So much to see", "The sunset group by the water, Fenway, the firepit and a bike ride by the Charles"],
];
const alt = (t) => t.replace(/&amp;/g, "and").replace(/[“”"]/g, "");
const figs = pages.map(([f, t, d], i) =>
  `    <figure><a href="scrapbook/${f}.jpg" target="_blank" rel="noopener"><img src="scrapbook/${f}.jpg" alt="Spread ${i + 1}, ${alt(t)}: ${alt(d)}" loading="lazy"></a><figcaption><b>${i + 1} · ${t}</b>${d}</figcaption></figure>`).join("\n");
const a = s.indexOf('<div class="scrap-pages">');
const b = s.indexOf("</div>", a);
if (a < 0 || b < 0) throw new Error("scrap-pages block not found");
s = `${s.slice(0, a)}<div class="scrap-pages">\n${figs}\n  ${s.slice(b)}`;

new Function(s.match(/<script>([\s\S]*)<\/script>/)[1]); // the page's script still parses
writeFileSync(file, s);
console.log("updated", (s.match(/<figure>/g) || []).length, "figures");
