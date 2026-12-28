/* Every objective tag the lab shows (js/kd/data.js TAGS) names an exam, a domain and an item exactly as the owner's objectives doc
   writes them (verify/objectives-2026-12-28.md, the saved copy). Run: node verify/objectives.mjs; --plant runs the plants, each of
   which must fail. Exit code 1 on any failure. */
import fs from "node:fs";
import { TAGS, EXAMS } from "../js/kd/data.js";

const SECTION = { net: "Network+ (V9)", sec: "Security+ (V8)", cysa: "CySA+ (V4)" };
const doc = fs.readFileSync(new URL("./objectives-2026-12-28.md", import.meta.url), "utf8");
/* the doc as { exam: { domain: [items] } } */
function parse(text) {
  const out = {}; let exam = null, dom = null;
  for (const line of text.split("\n")) {
    let m;
    if ((m = /^## \*\*(.+?) exam objectives summary\*\*/.exec(line))) { exam = m[1]; out[exam] = {}; dom = null; }
    else if ((m = /^### \*\*(.+?) \(\d+%\)\*\*/.exec(line)) && exam) { dom = m[1]; out[exam][dom] = []; }
    else if ((m = /^\s*- \*\*(.+?):\*\*/.exec(line)) && exam && dom) out[exam][dom].push(m[1]);
  }
  return out;
}
export function check(tags, D) {
  const bad = [], used = new Set();
  for (const [key, t] of Object.entries(tags)) {
    const sec = SECTION[t.exam];
    if (!sec || !D[sec]) { bad.push(key + ": no exam " + t.exam); continue; }
    if (!D[sec][t.domain]) { bad.push(key + ": " + sec + " has no domain \"" + t.domain + "\""); continue; }
    if (D[sec][t.domain].indexOf(t.item) < 0) { bad.push(key + ": " + sec + " / " + t.domain + " has no item \"" + t.item + "\""); continue; }
    const id = t.exam + "|" + t.domain + "|" + t.item; if (used.has(id)) bad.push(key + ": the same objective as another tag"); used.add(id);
  }
  for (const k of Object.keys(SECTION)) if (!EXAMS[k]) bad.push("EXAMS has no " + k);
  return bad;
}
const D = parse(doc);
const counts = Object.entries(D).map(function ([e, ds]) { return e + ": " + Object.keys(ds).length + " domains, " + Object.values(ds).reduce(function (a, b) { return a + b.length; }, 0) + " items"; });
if (process.argv.includes("--plant")) {
  const PLANTS = {
    "a word changed in an item": function (T) { T.routing = Object.assign({}, T.routing, { item: "Routing technology" }); },
    "an item under the wrong domain": function (T) { T.routing = Object.assign({}, T.routing, { domain: "Network operations" }); },
    "a Security+ V7 item": function (T) { T.x = { exam: "sec", domain: "General Security Concepts", item: "Summarize fundamental security concepts" }; },
    "an exam the lab doesn't cover": function (T) { T.x = { exam: "core1", domain: "Mobile devices", item: "Laptop hardware" }; },
    "two tags on one objective": function (T) { T.x = Object.assign({}, T.routing); },
    "a domain with its weight left on": function (T) { T.routing = Object.assign({}, T.routing, { domain: "Network implementation (20%)" }); }
  };
  let missed = 0;
  for (const [what, plant] of Object.entries(PLANTS)) { const T = Object.assign({}, TAGS); plant(T); const b = check(T, D); console.log((b.length ? "caught " : "MISSED ") + what + (b.length ? ": " + b[0] : "")); if (!b.length) missed++; }
  /* and a doc that lost an item */
  const D2 = parse(doc.replace(/^\s*- \*\*Routing technologies:\*\*.*$/m, "")); const b = check(TAGS, D2); console.log((b.length ? "caught " : "MISSED ") + "the doc without Routing technologies"); if (!b.length) missed++;
  console.log(missed ? "PLANTS MISSED " + missed : "every plant caught"); process.exit(missed ? 1 : 0);
}
const bad = check(TAGS, D);
console.log(counts.join("; ")); console.log(Object.keys(TAGS).length + " tags checked");
for (const b of bad) console.log("  " + b);
console.log(bad.length ? "OBJECTIVE FAILURES " + bad.length : "every tag is the doc's own wording"); process.exit(bad.length ? 1 : 0);
