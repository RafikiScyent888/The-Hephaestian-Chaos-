/* the vulnerability register: every finding since the first full scan, filtered, and each one opened to its CVSS vector explained */
import { register, summary, KINDS, SLA_DAYS, TODAY, FIRST_SCAN, METRIC_NAMES, cvss31, isOpen, TOTAL } from "../kd/vulns.js";
import { esc, n, pill, sev, who, whoRole, section, head, table, kpi } from "./ui.js";
import { whereIs } from "../kd/b2idf.js";
import { whereIs1 } from "../kd/b1idf.js";

const STATUS_PILL = { Open: "bad", "In remediation": "warn", "Risk accepted": "info", Closed: "ok" };
export function statusPill(f) { return pill(STATUS_PILL[f.status], f.status) + (f.overdue ? " " + pill("bad", "Past its fix-by date") : ""); }
const BLD = { 0: "Data centre (Building 2's MDF)", 1: "Building 1", 2: "Building 2", 3: "Building 3" };
const SEVS = ["Critical", "High", "Medium", "Low"];
const day = function (s) { return s ? new Date(s + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).replace(/ /g, "\u00a0") : "&mdash;"; };
export const PAGE = 50;

/* what the filters pick: status (open, overdue, accepted, closed, all), severity, building, kind of asset, words in the asset or title */
export function pickRows(q) {
  const R = register(), want = q.status || "open";
  return R.filter(function (f) {
    if (want === "open" && !isOpen(f)) return false;
    if (want === "overdue" && !f.overdue) return false;
    if (want === "accepted" && f.status !== "Risk accepted") return false;
    if (want === "closed" && f.status !== "Closed") return false;
    if (q.sev && f.severity !== q.sev) return false;
    if (q.b !== undefined && q.b !== "" && String(f.building) !== String(q.b)) return false;
    if (q.cls && f.cls !== q.cls) return false;
    if (q.q) { const w = q.q.toLowerCase(); if ((f.asset + " " + KINDS[f.kind].title + " " + f.id).toLowerCase().indexOf(w) < 0) return false; }
    return true;
  }).sort(function (a, b) {   /* the order the department works them: past due first, then the highest score, then the soonest due */
    if (a.overdue !== b.overdue) return a.overdue ? -1 : 1;
    if (a.score !== b.score) return b.score - a.score;
    return a.due < b.due ? -1 : a.due > b.due ? 1 : a.id < b.id ? -1 : 1;
  });
}
function opt(v, label, cur) { return '<option value="' + esc(v) + '"' + (String(cur == null ? "" : cur) === String(v) ? " selected" : "") + ">" + esc(label) + "</option>"; }
export function rowsHtml(rows, shown) {
  return table("Findings: " + n(rows.length) + (rows.length === 1 ? " matches" : " match") + "; showing " + n(Math.min(shown, rows.length)),
    [{ t: "Finding" }, { t: "Asset" }, { t: "What was found" }, { t: "Score", num: true }, { t: "Status" }, { t: "Found" }, { t: "Fix by" }, { t: "Owner" }],
    rows.slice(0, shown).map(function (f) {
      return ['<a href="#/vulns/' + f.id + '" class="mono">' + f.id + "</a>", '<span class="mono">' + esc(f.asset) + "</span>", esc(KINDS[f.kind].title), f.score.toFixed(1) + " " + sev(f.severity), statusPill(f), day(f.found), f.status === "Closed" ? "closed " + day(f.closed) : f.status === "Risk accepted" ? "&mdash;" : day(f.due), who(f.owner)];
    }), { rowHead: true, id: "vtable" });
}
export function render(q) {
  const S = summary(), cls = Array.from(new Set(register().map(function (f) { return f.cls; }))).sort();
  const rows = pickRows(q), shown = Math.max(PAGE, +q.n || PAGE);
  const filters = '<form class="filters" id="vfilter" role="search" aria-label="Filter the register">' +
    '<label>Status <select name="status">' + opt("open", "Open and in remediation", q.status || "open") + opt("overdue", "Past their fix-by date", q.status) + opt("accepted", "Risk accepted", q.status) + opt("closed", "Closed", q.status) + opt("all", "All " + n(TOTAL), q.status) + "</select></label>" +
    '<label>Severity <select name="sev">' + opt("", "Any", q.sev) + SEVS.map(function (s) { return opt(s, s, q.sev); }).join("") + "</select></label>" +
    '<label>Where <select name="b">' + opt("", "Anywhere", q.b) + [0, 1, 2, 3].map(function (b) { return opt(b, BLD[b], q.b); }).join("") + "</select></label>" +
    '<label>Kind of asset <select name="cls">' + opt("", "Any", q.cls) + cls.map(function (c) { return opt(c, c, q.cls); }).join("") + "</select></label>" +
    '<label>Asset or words <input name="q" type="search" value="' + esc(q.q || "") + '" placeholder="e.g. B2-CAM or Telnet"></label>' +
    '<button type="button" class="btn-plain sm" id="vreset">Clear the filters</button></form>';
  const sevCounts = SEVS.map(function (s) { return s + " " + n(S.bySev[s] || 0); }).join(" &middot; ");
  const sla = '<ul class="plain">' + SEVS.map(function (s) { return "<li>" + sev(s) + " fixed within <b>" + SLA_DAYS[s] + " days</b> of being found</li>"; }).join("") + "</ul>";
  return head('<a href="#/">The CIO&rsquo;s chair</a> &middot; Vulnerability register', "Vulnerability register", n(TOTAL) + " findings since the first full scan on Monday 5 January 2026. Building 4 keeps its own, under clearance.") +
    '<div class="kpis">' + kpi("Open", n(S.open), sevCounts, "#/vulns?status=open") + kpi("Past their fix-by date", n(S.overdue), "each waiting on a change or a replacement", "#/vulns?status=overdue") +
      kpi("Risk accepted", n(S.accepted), "the production floor&rsquo;s controllers and panels", "#/vulns?status=accepted") + kpi("Closed", n(S.closed), "fixed and confirmed by a later scan", "#/vulns?status=closed") + "</div>" +
    section("rules", "How fix-by dates are set", "The department&rsquo;s policy: the deadline follows the CVSS score&rsquo;s severity. A finding that can&rsquo;t be fixed in time gets a change, compensating controls, or a risk acceptance signed by the CIO and CISO.", sla, ["prioritize", "vmControls"]) +
    section("list", "The findings", "Worked in this order: past due first, then the highest score, then the soonest due. Open one to see its score worked out.", filters + '<div id="vrows">' + rowsHtml(rows, shown) + "</div>" +
      (rows.length > shown ? '<button type="button" class="btn-plain" id="vmore">Show ' + Math.min(PAGE, rows.length - shown) + " more</button>" : ""), ["output", "prioritize", "vmReport", "scanning"]);
}
export function mount(root, q, go) {
  const f = root.querySelector("#vfilter"); if (!f) return;
  const read = function () { const o = {}; new FormData(f).forEach(function (v, k) { if (v !== "" && !(k === "status" && v === "open")) o[k] = String(v); }); return o; };
  let t = null;
  f.addEventListener("change", function () { go(read()); });
  f.querySelector("input[name=q]").addEventListener("input", function () { clearTimeout(t); t = setTimeout(function () { go(read(), true); }, 350); });
  f.addEventListener("submit", function (e) { e.preventDefault(); go(read()); });
  root.querySelector("#vreset").addEventListener("click", function () { go({}); });
  const more = root.querySelector("#vmore"); if (more) more.addEventListener("click", function () { const o = read(); o.n = String((+q.n || PAGE) + PAGE); go(o, false, true); });
}

/* one finding, its vector explained metric by metric */
const MEANS = {
  AV: { N: "from anywhere that reaches it over the network, the internet included", A: "only from the same network segment (here, the VLAN it's on)", L: "only by someone already signed in on it, or tricking its user into running something", P: "only by someone touching it" },
  AC: { L: "nothing special has to line up", H: "something outside the attacker's control has to line up first (catching traffic, a race, knowing a setting)" },
  PR: { N: "no account needed", L: "an ordinary user's account", H: "an administrator's account" }, UI: { N: "no one has to do anything", R: "someone has to click, open or sign in" },
  S: { U: "the damage stays in the thing that has the flaw", C: "the damage reaches beyond it, into something it controls or serves (a production line from its controller, a user's browser from a web page)" },
  C: { H: "everything it holds can be read", L: "some of it can be read", N: "nothing is exposed" }, I: { H: "anything on it can be changed", L: "some things can be changed", N: "nothing can be changed" },
  A: { H: "it can be stopped altogether", L: "it can be slowed or partly stopped", N: "it keeps running" }
};
export function renderOne(id) {
  const f = register().find(function (x) { return x.id === id; });
  if (!f) return head('<a href="#/vulns">Vulnerability register</a>', "No such finding", "") + '<p>There&rsquo;s no finding <span class="mono">' + esc(id) + '</span>.</p><p class="cta"><a href="#/vulns">Back to the register</a></p>';
  const K = KINDS[f.kind], c = cvss31(K.vector), m = c.metrics;
  const rows = Object.keys(METRIC_NAMES).map(function (k) { return [esc(METRIC_NAMES[k][0]), '<span class="mono">' + k + ":" + m[k] + "</span> " + esc(METRIC_NAMES[k][1][m[k]]), esc(MEANS[k][m[k]])]; });
  const vec = table("The base metrics", [{ t: "Metric" }, { t: "Value" }, { t: "What it means here" }], rows, { rowHead: true });
  const w = f.building === 2 ? whereIs(f.asset) : f.building === 1 ? whereIs1(f.asset) : null;   /* in a closet (Building 2's; Building 1's since slice 4): the switch, or the switch and port it's on */
  const at = !w ? "" : w.port ? '<dt>Plugged into</dt><dd class="lk"><span>Port <span class="mono">' + esc(w.port) + '</span> of</span> <a href="#/device/' + w.sw.id + '">' + esc(w.sw.closet.name + " switch " + w.sw.s) + "</a>" + (w.p.name !== f.asset ? " <span>(wired to door controller " + esc(w.p.name) + ")</span>" : "") + "</dd>"
    : f.cls === "MSW-1100" && w.sw.model !== "MSW-1100" ? '<dt>There now</dt><dd class="lk"><span>Replaced by an ' + esc(w.sw.model) + ':</span> <a href="#/device/' + w.sw.id + '">' + esc(w.sw.closet.name + " switch " + w.sw.s) + "</a></dd>"
    : '<dt>Its page</dt><dd class="lk"><a href="#/device/' + w.sw.id + '">' + esc(w.sw.closet.name + " switch " + w.sw.s) + "</a> <span>with its own command line</span></dd>";
  const facts = '<dl class="facts"><dt>Asset</dt><dd class="mono">' + esc(f.asset) + "</dd>" + at + "<dt>Kind</dt><dd>" + esc(f.cls) + "</dd><dt>Where</dt><dd>" + esc(BLD[f.building]) + "</dd><dt>Found</dt><dd>" + day(f.found) + " by " + esc(K.found) + "</dd>" +
    "<dt>Fix by</dt><dd>" + (f.status === "Risk accepted" ? "&mdash; (risk accepted)" : day(f.due) + " (" + SLA_DAYS[f.severity] + " days, " + f.severity + ")") + "</dd><dt>Status</dt><dd>" + statusPill(f) + (f.closed ? " " + day(f.closed) : "") + "</dd>" +
    (f.note ? "<dt>Note</dt><dd>" + esc(f.note) + "</dd>" : "") + "<dt>Owner</dt><dd>" + whoRole(f.owner) + "</dd><dt>Weakness</dt><dd>" + esc(K.cwe) + " (MITRE&rsquo;s list of weakness types)</dd></dl>";
  const how = '<ol class="steps"><li>The impact, from confidentiality, integrity and availability: <b>' + c.impact.toFixed(1) + "</b></li><li>How exploitable it is, from the attack vector, complexity, privileges and user interaction: <b>" + c.exploitability.toFixed(1) + "</b></li>" +
    "<li>Scope " + (m.S === "C" ? "changed: (impact + exploitability) &times; 1.08, rounded up to one decimal place, at most 10" : "unchanged: impact + exploitability, rounded up to one decimal place, at most 10") + ": <b>" + c.score.toFixed(1) + " (" + c.severity + ")</b></li></ol>" +
    '<p class="small">Worked out here from the vector by the CVSS 3.1 specification&rsquo;s formula, not typed in.</p>';
  return head('<a href="#/">The CIO&rsquo;s chair</a> &middot; <a href="#/vulns">Vulnerability register</a>', f.id, esc(K.title)) +
    '<div class="g2">' + section("fact", "The finding", "", facts + '<p class="prose1"><b>Why it matters:</b> ' + esc(K.why) + '</p><p class="prose1"><b>The fix:</b> ' + esc(K.fix) + "</p>", ["vulnsSec", "mitigate"]) +
      section("score", "Its score: " + c.score.toFixed(1) + " " + c.severity, '<span class="mono vector">' + esc(K.vector) + "</span>", vec + how, ["output", "prioritize"]) + "</div>" +
    '<p><a class="go" href="#/vulns">Back to the register</a></p>';
}
