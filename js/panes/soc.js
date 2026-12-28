/* the SOC: one for Kedalion with a queue per business, and a separate, cleared SOC for Building 4 */
import { SOC_STATS, SOC_QUEUES, SOC_SOURCES, INCIDENTS } from "../kd/data.js";
import { esc, n, pill, sev, biz, section, head, table, kpi, tags, mins } from "./ui.js";

export function render() {
  const S = SOC_STATS, auto = Math.round(100 * S.autoClosed30d / S.alerts30d);
  const tot = SOC_QUEUES.reduce(function (a, q) { q.open.forEach(function (v, i) { a[i] += v; }); return a; }, [0, 0, 0, 0]);
  const queues = table("Open alerts in each business's queue", [{ t: "Queue" }, { t: "Critical", num: true }, { t: "High", num: true }, { t: "Medium", num: true }, { t: "Low", num: true }, { t: "Open", num: true }],
    SOC_QUEUES.map(function (q) { const all = q.open.reduce(function (a, b) { return a + b; }, 0); return [biz(q.biz)].concat(q.open.map(function (v) { return String(v); }), ["<b>" + all + "</b>"]); })
      .concat([["<b>All queues</b>"].concat(tot.map(function (v) { return "<b>" + v + "</b>"; }), ["<b>" + tot.reduce(function (a, b) { return a + b; }, 0) + "</b>"])]), { rowHead: true });
  const srcs = table("Where the SOC's alerts come from", [{ t: "Tool" }, { t: "What it watches" }, { t: "Where its findings go" }],
    SOC_SOURCES.map(function (s) { return ["<b>" + esc(s.tool) + "</b>", esc(s.what), esc(s.feeds)]; }), { rowHead: true });
  const inc = INCIDENTS.map(function (i) {
    return '<article class="change" aria-labelledby="' + i.id + '-t"><h3 id="' + i.id + '-t"><span class="mono">' + esc(i.id) + "</span> " + esc(i.title) + "</h3>" +
      '<p class="meta">' + sev(i.sev) + " " + biz(i.biz) + " &middot; seen in " + mins(i.seen) + ", contained in " + mins(i.contained) + ", closed in " + mins(i.closed) + " " + pill("ok", "Closed") + "</p>" +
      "<p>" + esc(i.story) + "</p>" + tags(i.tags) + "</article>";
  }).join("");
  return head('<a href="#/">The CIO&rsquo;s chair</a> &middot; Security operations', "Security operations", "Run for the CISO, <b>Imani Castellanos</b>. One SOC for Kedalion, with a queue for each business.") +
    '<div class="readonly"><p><b>Read-only.</b> The SOC as it runs today. Working an alert comes later, from an analyst&rsquo;s seat.</p></div>' +
    '<div class="kpis">' + kpi("Alerts, last 30 days", n(S.alerts30d), n(S.autoClosed30d) + " (" + auto + "%) closed by Switchyard SOAR&rsquo;s playbooks as known-good") +
      kpi("Mean time to detect", mins(S.mttdMin), "first sign to an analyst on it, this quarter") + kpi("Mean time to respond", mins(S.mttrMin), "first sign to contained, this quarter") +
      kpi("Endpoint coverage", n(S.edrCover.have) + " of " + n(S.edrCover.of), esc(S.edrCover.where) + " with Tidewall EDR reporting") + kpi("Open in the queues", String(tot.reduce(function (a, b) { return a + b; }, 0)), tot[0] + " critical, " + tot[1] + " high") + "</div>" +
    section("queues", "The queues", "Each business&rsquo;s alerts are kept apart: its analysts see its queue, and a tenant&rsquo;s data never shows in another&rsquo;s.", queues, ["socArch", "efficiency", "alerting"]) +
    section("sources", "Where the alerts come from", "", srcs, ["tools", "socArch", "monitor"]) +
    section("incidents", "Incidents closed this quarter", "A few of the SOC&rsquo;s own write-ups. Times run from the first sign.", '<div class="changes">' + inc + "</div>", ["socReport", "ir"]) +
    section("b4", "Building 4&rsquo;s SOC", "", '<div class="tile locked"><b>Cleared staff only ' + pill("off", "Locked") + "</b><span>The Office of Special Acquisitions runs its own SOC on its own line and network, reported to its security officer, Anton Severin. Kedalion&rsquo;s SOC never sees it. The lab enters Building 4, with clearance, last.</span></div>", ["compliance", "privacy"]) +
    '<p><a class="go" href="#/vulns">Open the vulnerability register</a></p>';
}
