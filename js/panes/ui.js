/* small helpers every pane uses: escaping, the state pills (words, colour and edge style together, never colour alone), objective
   chips, people's names, numbers */
import { TAGS, EXAMS, PEOPLE, BUSINESSES } from "../kd/data.js";

export function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
export const n = function (v) { return Number(v).toLocaleString("en-US"); };
export function pill(kind, words) { return '<span class="pill ' + kind + '">' + esc(words) + "</span>"; }
const SEV_CLASS = { Critical: "crit", High: "high", Medium: "med", Low: "low" };
export function sev(s) { return '<span class="pill sev ' + (SEV_CLASS[s] || "low") + '">' + esc(s) + "</span>"; }
export function who(id) { const p = PEOPLE[id]; return p ? esc(p.name) : esc(id); }
export function whoRole(id) { const p = PEOPLE[id]; return p ? esc(p.name) + ', <span class="muted">' + esc(p.role) + "</span>" : esc(id); }
export function biz(id) { if (id === "kedalion") return "Kedalion (IT&rsquo;s own)"; const b = BUSINESSES.find(function (x) { return x.id === id; }); return b ? esc(b.name) : esc(id); }
/* the objectives a section serves, each as the doc names it */
export function tags(keys) {
  if (!keys || !keys.length) return "";
  return '<ul class="objs" aria-label="Exam objectives this covers">' + keys.map(function (k) { const t = TAGS[k]; if (!t) throw new Error("no such objective tag: " + k);
    return '<li><span class="ex">' + esc(EXAMS[t.exam].name) + "</span> " + esc(t.domain) + ": " + esc(t.item) + "</li>"; }).join("") + "</ul>";
}
export function section(id, title, sub, body, tagKeys) {
  return '<section class="box" id="' + id + '" aria-labelledby="' + id + '-h"><h2 id="' + id + '-h">' + esc(title) + "</h2>" + (sub ? '<p class="sub">' + sub + "</p>" : "") + body + tags(tagKeys) + "</section>";
}
export function head(eyebrow, title, whoLine) {
  /* each separator its own box with room either side, so a focused link's ring never reaches it */
  eyebrow = eyebrow.replace(/ &middot; /g, '<span class="sep" aria-hidden="true">&middot;</span>');
  return '<header class="pane-head"><div><p class="eyebrow">' + eyebrow + '</p><h1 id="pane-title" tabindex="-1">' + esc(title) + "</h1></div>" + (whoLine ? '<p class="who">' + whoLine + "</p>" : "") + "</header>";
}
export function table(caption, cols, rows, o) {
  o = o || {};
  return '<div class="tbl"' + (o.id ? ' id="' + o.id + '"' : "") + ' tabindex="0" role="region" aria-label="' + esc(caption) + '"><table><caption>' + esc(caption) + "</caption><thead><tr>" +
    cols.map(function (c) { return '<th scope="col"' + (c.num ? ' class="num"' : "") + ">" + esc(c.t) + "</th>"; }).join("") + "</tr></thead><tbody>" +
    rows.map(function (r) { return "<tr>" + r.map(function (cell, i) { return (i === 0 && o.rowHead ? '<th scope="row">' : "<td" + (cols[i].num ? ' class="num"' : "") + ">") + cell + (i === 0 && o.rowHead ? "</th>" : "</td>"); }).join("") + "</tr>"; }).join("") +
    "</tbody></table></div>";
}
export function kpi(k, v, d, href) {
  const inner = '<p class="k">' + esc(k) + '</p><p class="v">' + v + '</p><p class="d">' + d + "</p>";
  return href ? '<a class="kpi" href="' + href + '">' + inner + "</a>" : '<div class="kpi">' + inner + "</div>";
}
export const mins = function (m) { if (m < 60) return m + " min"; const h = Math.floor(m / 60), r = m % 60; return h >= 24 && r === 0 && h % 24 === 0 ? h / 24 + (h === 24 ? " day" : " days") : h + " h" + (r ? " " + r + " min" : ""); };
