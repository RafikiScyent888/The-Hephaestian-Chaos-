/* the CIO's chair: the department as it runs today, read-only. Every number opens what's behind it */
import { COMPANY, PEOPLE, BUILDINGS, BUSINESSES, PROVIDERS, SOFTWARE, SOC_STATS, RISKS, SLAS, CHANGES, COSTS, COSTS_READ } from "../kd/data.js";
import { summary, burnDown, TOTAL, FIRST_SCAN } from "../kd/vulns.js";
import { esc, n, pill, who, whoRole, biz, section, head, table, kpi, tags, mins } from "./ui.js";

const level = function (lx) { const s = lx[0] * lx[1]; return s + ' <span class="muted">(' + lx[0] + " &times; " + lx[1] + ")</span>"; };
function appetite(r) { return r.appetite === "within" ? pill("ok", "Within appetite") : pill("bad", "Above appetite"); }
function kriText(r) { return esc(r.kri) + ": <b>" + esc(r.now) + (r.unit === "%" ? "%" : " " + esc(r.unit)) + "</b>, limit " + (r.better === "high" ? "at least " : "") + esc(r.limit) + (r.unit === "%" ? "%" : ""); }

/* the year's open vulnerabilities, month by month, drawn from the register itself */
function chart() {
  const B = burnDown(), W = 760, H = 270, L = 58, R = 24, T = 24, Bm = 40, max = Math.ceil(Math.max.apply(null, B.map(function (m) { return m.open; })) / 100) * 100;
  const x = function (i) { return L + i * (W - L - R) / (B.length - 1); }, y = function (v) { return T + (H - T - Bm) * (1 - v / max); };
  let grid = "", pts = B.map(function (m, i) { return x(i).toFixed(1) + "," + y(m.open).toFixed(1); });
  for (let v = 0; v <= max; v += max / 4) grid += '<line class="tick" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text x="' + (L - 8) + '" y="' + (y(v) + 5) + '" text-anchor="end">' + n(v) + "</text>";
  const months = B.map(function (m, i) { return '<text x="' + x(i) + '" y="' + (H - 12) + '" text-anchor="middle">' + m.label + "</text>"; }).join("");
  const last = B[B.length - 1], first = B[0];
  const svg = '<svg class="chart" viewBox="0 0 ' + W + " " + H + '" role="img" aria-labelledby="bd-t bd-d"><title id="bd-t">Open vulnerabilities at the end of each month, 2026</title><desc id="bd-d">From ' + n(first.open) + " at the end of January to " + n(last.open) + " today. The table under the chart gives every month.</desc>" + grid +
    '<polygon class="area" points="' + x(0) + "," + y(0) + " " + pts.join(" ") + " " + x(B.length - 1) + "," + y(0) + '"/><polyline class="lineplot" points="' + pts.join(" ") + '"/>' +
    '<circle class="end" cx="' + x(B.length - 1) + '" cy="' + y(last.open) + '" r="7"/><rect class="lblbg" x="' + (x(B.length - 1) - 170) + '" y="' + (y(last.open) - 50) + '" width="164" height="30" rx="4"/><text class="lbl" x="' + (x(B.length - 1) - 14) + '" y="' + (y(last.open) - 29) + '" text-anchor="end">' + n(last.open) + " open today</text>" + months + "</svg>";
  const tableHtml = table("Open at the end of each month", [{ t: "Month" }, { t: "Open", num: true }], B.map(function (m) { return [m.label + " 2026" + (m.month === 11 ? " (today)" : ""), n(m.open)]; }), { rowHead: true });
  return svg + '<details class="more"><summary>The same, as a table</summary>' + tableHtml + "</details>";
}

export function render() {
  const S = summary(), slaMet = SLAS.filter(function (s) { return s.p1Met === true && s.got >= s.target; }).length, slaOf = SLAS.filter(function (s) { return s.got != null; }).length;
  const blds = BUILDINGS.map(function (b) {
    const t = b.tenants.map(biz).join(", "), state = b.state === "open" ? pill("ok", "Open") : b.state === "next" ? pill("info", "Next") : pill("off", "Later");
    return b.state === "open" ? '<a class="tile" href="#/building/' + b.n + '"><b>' + esc(b.name) + " " + state + "</b><span>" + t + "</span><span>" + esc(b.note) + "</span></a>"
      : '<div class="tile locked"><b>' + esc(b.name) + " " + state + "</b><span>" + t + "</span><span>" + esc(b.note) + "</span></div>";
  }).join("");
  const risks = table("Risk register: inherent and residual risk, each likelihood times impact (1 to 5 each)", [{ t: "Risk" }, { t: "Owner" }, { t: "Inherent", num: true }, { t: "Residual", num: true }, { t: "Key risk indicator" }, { t: "Appetite" }, { t: "Treatment" }],
    RISKS.map(function (r) { return ["<b>" + esc(r.id) + "</b> " + esc(r.title), who(r.owner), level(r.inh), level(r.res), kriText(r), appetite(r), esc(r.treat)]; }), { rowHead: true });
  const above = RISKS.filter(function (r) { return r.appetite !== "within"; }).length;
  const slas = table("Service levels this quarter", [{ t: "Business" }, { t: "Availability promised", num: true }, { t: "Availability this quarter", num: true }, { t: "Priority 1 response" }, { t: "Tickets", num: true }],
    SLAS.map(function (s) {
      const ok = s.got == null ? pill("off", "Reported separately") : s.got >= s.target && s.p1Met ? pill("ok", "Met") : pill("warn", "Missed");
      return [biz(s.biz) + (s.note ? '<span class="note">' + esc(s.note) + "</span>" : ""), s.target + "%", s.got == null ? "&mdash;" : s.got + "%", s.got == null ? "&mdash;" : ok + " within " + s.p1Hrs + (s.p1Hrs === 1 ? " hour" : " hours"), s.tickets == null ? "&mdash;" : n(s.tickets)];
    }), { rowHead: true });
  const changes = CHANGES.map(function (c) {
    return '<article class="change" aria-labelledby="' + c.id + '-t"><h3 id="' + c.id + '-t"><span class="mono">' + esc(c.id) + "</span> " + esc(c.title) + "</h3>" +
      '<dl class="facts"><dt>Raised by</dt><dd>' + whoRole(c.by) + "</dd><dt>Risk</dt><dd>" + esc(c.risk) + "</dd><dt>When</dt><dd>" + esc(c.when) + "</dd><dt>If it goes wrong</dt><dd>" + esc(c.rollback) + "</dd><dt>Status</dt><dd>" + pill("warn", "Waiting on the CIO") +
      ' <span class="muted">Approving opens once you&rsquo;ve earned this seat.</span></dd></dl>' + tags(c.tags) + "</article>";
  }).join("");
  const P = PEOPLE, person = function (id) { const p = P[id]; return '<div class="person' + (p.me ? " me" : "") + '"><b>' + esc(p.name) + (p.me ? " (your seat)" : "") + "</b><span>" + esc(p.role) + (p.founder ? ": one of the five who started the department" : "") + "</span></div>"; };
  const org = '<div class="org"><div class="tier">' + person("voss") + '</div><div class="tier">' + person("thorne") + person("castellanos") + '</div><p class="small">The CISO reports to the CEO, beside the CIO, not to the CIO: security can say no to IT.</p><div class="tier">' +
    ["delgado", "mercer", "talbot", "vance"].map(person).join("") + '</div><p class="small">The people under each lead (SOC analysts, engineers, desk technicians) are named as each part of the lab is built.</p></div>';
  const tenants = table("The eight businesses Kedalion serves", [{ t: "Business" }, { t: "Building", num: true }, { t: "Contact" }, { t: "What it does" }, { t: "What its network needs" }, { t: "Rules it works under" }],
    BUSINESSES.map(function (b) { return ["<b>" + esc(b.name) + "</b>", b.building, whoRole(b.contact), esc(b.does), esc(b.needs), esc(b.rules)]; }), { rowHead: true });
  const costs = table("What it costs, in real-world ranges (read " + COSTS_READ + ")", [{ t: "Item" }, { t: "How many" }, { t: "Real-world range" }, { t: "Where it was read" }],
    COSTS.map(function (c) { return [esc(c.item), esc(c.qty), "<b>" + esc(c.range) + "</b>", '<span class="src">' + esc(c.src) + "</span>"]; }), { rowHead: true });
  const provs = '<ul class="plain">' + PROVIDERS.map(function (p) { return "<li><b>" + esc(p.name) + "</b>: " + esc(p.role) + "</li>"; }).join("") + "</ul>";
  const soft = '<ul class="plain cols">' + SOFTWARE.map(function (s) { return "<li><b>" + esc(s[0]) + "</b>: " + esc(s[1]) + "</li>"; }).join("") + "</ul>";
  return head("Kedalion Industries &middot; " + esc(COMPANY.asOf), "The CIO’s chair", "<b>Gideon Thorne</b>, Chief Information Officer. You&rsquo;re in his seat.") +
    '<div class="readonly"><p><b>Read-only.</b> This is the department as it runs today, finished. Every number opens what&rsquo;s behind it, down to a core switch&rsquo;s own command line. Nothing can be changed from here yet: that comes later, from the service desk up, each change approved in this chair.</p></div>' +
    '<p class="lede2">' + esc(COMPANY.what) + "</p>" +
    '<div class="kpis">' +
      kpi("Open vulnerabilities", n(S.open), "of " + n(TOTAL) + " found since " + "5 January", "#/vulns") +
      kpi("Past their fix-by date", n(S.overdue), "each with a plan and an owner", "#/vulns?status=overdue") +
      kpi("Incidents this quarter", n(SOC_STATS.incidentsQ4), "seen in " + mins(SOC_STATS.mttdMin) + " on average, resolved in " + mins(SOC_STATS.mttrMin), "#/soc") +
      kpi("Service levels met", slaMet + " of " + slaOf, "Building 4 reports its own", "#service") +
      kpi("Risks above appetite", above + " of " + RISKS.length, "each with a treatment", "#risks") +
      kpi("Changes waiting on you", CHANGES.length, "the change board&rsquo;s queue", "#changes") +
    "</div>" +
    section("buildings", "The site, building by building", "Open a building to go down through its network. Building 2 opened first, then Building 1&rsquo;s MDF; Buildings 3 and 4 come later.", '<div class="tiles">' + blds + "</div>", ["topo", "docs"]) +
    section("risks", "Risk register", "Inherent risk is before any control; residual is what&rsquo;s left with the controls in place. A key risk indicator is the number that warns the risk is growing.", risks, ["risk", "gov", "controls"]) +
    section("burn", "Vulnerabilities this year", n(TOTAL) + " found since the first full scan on Monday " + "5 January 2026" + ", most of them on the equipment the site was bought with. Risk-accepted findings aren&rsquo;t counted as open.", chart() + '<a class="go" href="#/vulns">Open the vulnerability register</a>', ["vmReport", "mitigate"]) +
    section("service", "Service levels", "What each business was promised, and what it got.", slas, ["docs", "socReport"]) +
    section("changes", "Changes waiting on you", "Every change to the network goes through the change board: what, when, the risk, and how it&rsquo;s undone if it goes wrong.", '<div class="changes">' + changes + "</div>", []) +
    section("people", "Who&rsquo;s who", "", org, ["gov"]) +
    section("tenants", "The businesses", "Kedalion runs every tenant&rsquo;s network, servers and security: their infrastructure provider (IaaS).", tenants, ["archSec", "third", "privacy"]) +
    section("costs", "What it costs", "The lab&rsquo;s products are made up. These are what their real-world kinds cost, each with where it was read and when.", costs, ["life", "risk"]) +
    section("lines", "Lines into the site", "", provs, ["media", "resilience"]) +
    section("software", "What the department runs", "Made-up names for the commercial products; real operating systems and the free tools the exams name (Windows, Linux, Wireshark, Nmap, tcpdump) stay real.", soft, ["socArch"]);
}
