/* The vulnerability register (js/kd/vulns.js): the CVSS 3.1 arithmetic against scores the specification and NVD publish, and the
   register's own rules (fix-by dates from the policy, what the risk register says is still open). Every rule is also run against a copy
   with one fault planted, and must fail there (node --test tests/*.test.js). */
import test from "node:test";
import assert from "node:assert/strict";
import { cvss31, roundup, severityOf, parseVector, KINDS, SLA_DAYS, TODAY, FIRST_SCAN, TOTAL, STILL, register, summary, burnDown, isOpen } from "../js/kd/vulns.js";
import { RISKS } from "../js/kd/data.js";

/* ------------------------------------------------------------ the arithmetic */
/* base scores as FIRST's calculator and NVD give them */
const KNOWN = [
  ["CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H", 9.8], ["CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:C/C:H/I:H/A:H", 10],
  ["CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:C/C:H/I:H/A:H", 9.9], ["CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:H", 8.8],
  ["CVSS:3.1/AV:N/AC:L/PR:N/UI:R/S:U/C:H/I:H/A:H", 8.8], ["CVSS:3.1/AV:A/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H", 8.8],
  ["CVSS:3.1/AV:N/AC:H/PR:N/UI:N/S:U/C:H/I:H/A:H", 8.1], ["CVSS:3.1/AV:L/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:H", 7.8],
  ["CVSS:3.1/AV:L/AC:L/PR:N/UI:R/S:U/C:H/I:H/A:H", 7.8], ["CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:N/A:H", 7.5],
  ["CVSS:3.1/AV:N/AC:L/PR:H/UI:N/S:U/C:H/I:H/A:H", 7.2], ["CVSS:3.1/AV:A/AC:L/PR:N/UI:N/S:U/C:N/I:N/A:H", 6.5],
  ["CVSS:3.1/AV:N/AC:L/PR:N/UI:R/S:C/C:L/I:L/A:N", 6.1], ["CVSS:3.1/AV:N/AC:H/PR:N/UI:N/S:U/C:H/I:N/A:N", 5.9],
  ["CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:L/I:N/A:N", 5.3], ["CVSS:3.1/AV:P/AC:H/PR:H/UI:R/S:U/C:L/I:N/A:N", 1.6],
  ["CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:N/A:N", 0]
];
test("CVSS 3.1: every published score worked out the same", function () {
  for (const [v, s] of KNOWN) assert.equal(cvss31(v).score, s, v);
});
test("CVSS 3.1: Roundup is the specification's, in whole numbers", function () {
  assert.equal(roundup(4.0), 4.0);            /* a whole tenth stays put */
  assert.equal(roundup(4.02), 4.1);           /* anything above goes up */
  assert.equal(roundup(0.1 + 0.2), 0.3);      /* 0.30000000000000004 in floating point: a plain ceiling gives 0.4 */
  assert.equal(roundup(4.000000000000001), 4.0);   /* a plain ceiling gives 4.1 */
  assert.equal(roundup(4.000001), 4.0);       /* within 0.00001 counts as equal (Appendix A) */
  assert.equal(roundup(9.9999), 10);
});
test("CVSS 3.1: severity bands and the vector's form", function () {
  assert.deepEqual([0, 0.1, 3.9, 4, 6.9, 7, 8.9, 9, 10].map(severityOf), ["None", "Low", "Low", "Medium", "Medium", "High", "High", "Critical", "Critical"]);
  assert.equal(parseVector("CVSS:3.0/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H"), null);
  assert.throws(function () { cvss31("AV:N/AC:L"); });
});
test("plant caught: a Roundup that is a plain ceiling", function () {
  const ceil = function (x) { return Math.ceil(x * 10) / 10; };
  assert.notEqual(ceil(0.1 + 0.2), roundup(0.1 + 0.2));
  assert.notEqual(ceil(4.000000000000001), roundup(4.000000000000001));
});

/* ------------------------------------------------------------ the register's rules, each a function of a register */
const fixBy = function (found, sev) { const d = new Date(found + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + SLA_DAYS[sev]); return d.toISOString().slice(0, 10); };
const inRemediation = function (R, cls, kind) { return R.filter(function (f) { return f.cls === cls && f.kind === kind && f.status === "In remediation"; }); };
const risk = function (id) { return RISKS.find(function (r) { return r.id === id; }); };
const RULES = {
  "every finding is counted, each with its own id": function (R) {
    assert.equal(R.length, TOTAL);
    R.forEach(function (f, i) { assert.equal(f.id, "KD-V-" + String(i + 1).padStart(5, "0")); });
  },
  "every kind is fully described": function (R) {
    for (const [k, K] of Object.entries(KINDS)) {
      assert.ok(parseVector(K.vector), k + ": vector");
      assert.match(K.cwe, /^CWE-\d+$/, k);
      for (const f of ["title", "found", "why", "fix"]) assert.ok(K[f] && String(K[f]).length > 3, k + ": " + f);
      assert.ok(typeof K.cls === "string" && K.cls.length > 1, k + ": cls");
    }
    for (const f of R) assert.ok(KINDS[f.kind], f.id + ": unknown kind " + f.kind);
  },
  "every score is worked out from its vector, never typed in": function (R) {
    for (const f of R) { const c = cvss31(KINDS[f.kind].vector); assert.equal(f.score, c.score, f.id); assert.equal(f.severity, c.severity, f.id); }
  },
  "every fix-by date follows the policy": function (R) {
    for (const f of R) assert.equal(f.due, fixBy(f.found, f.severity), f.id + " " + f.severity + " found " + f.found);
  },
  "dates fall between the first scan and today, in order": function (R) {
    for (const f of R) {
      assert.ok(f.found >= FIRST_SCAN && f.found <= TODAY, f.id + " found " + f.found);
      if (f.status === "Closed") assert.ok(f.closed && f.closed >= f.found && f.closed < TODAY, f.id + " closed " + f.closed);
      else assert.equal(f.closed, null, f.id + " is " + f.status + " but has a closed date");
    }
  },
  "past its fix-by date means still open and the date gone by": function (R) {
    for (const f of R) assert.equal(f.overdue, isOpen(f) && f.due < TODAY, f.id);
  },
  "what the risk register says is still open is in the register": function (R) {
    const sw = inRemediation(R, "MSW-1100", "sw-eos");
    assert.equal(sw.length, risk("R-01").now, "MSW-1100s still in service (R-01)");
    assert.equal(sw.length, Object.values(STILL.switches).flat().length);
    assert.equal(inRemediation(R, "MSW-1100", "sw-edge").length, sw.length, "each old switch's port settings too");
    assert.equal(inRemediation(R, "Camera", "cam-fw").length, risk("R-03").now, "cameras not yet on Overlook VMS (R-03)");
    assert.deepEqual(inRemediation(R, "NVR", "nvr-os").map(function (f) { return f.asset; }).sort(), STILL.nvrs.slice().sort(), "the two oldest NVRs");
    assert.equal(R.filter(function (f) { return f.kind === "nvr-svc" && f.status === "Open" && /R-07/.test(f.note || ""); }).length, risk("R-07").now, "admin accounts outside the vault (R-07)");
    for (const f of R) if (f.kind === "plc-auth" || f.kind === "hmi-os") assert.equal(f.status, "Risk accepted", f.id);
  },
  "the totals agree with the findings": function (R) {
    const S = summary(), open = R.filter(isOpen).length;
    assert.equal(S.total, R.length); assert.equal(S.open, open); assert.equal(S.open + S.accepted + S.closed, S.total);
    assert.equal(S.overdue, R.filter(function (f) { return f.overdue; }).length);
    assert.equal(Object.values(S.bySev).reduce(function (a, b) { return a + b; }, 0), open);
    const B = burnDown(); assert.equal(B.length, 12); assert.equal(B[11].open, open, "the burn-down ends at today's open count");
  }
};
for (const [name, rule] of Object.entries(RULES)) test("register: " + name, function () { rule(register()); });

/* each plant: a copy of the register with one fault a hand-kept list would have, and the rule that must catch it */
const copy = function () { return register().map(function (f) { return Object.assign({}, f); }); };
const first = function (R, test) { return R.find(test); };
const PLANTS = [
  ["a score typed in", "every score is worked out from its vector, never typed in", function (R) { first(R, function (f) { return f.kind === "sw-eos"; }).score = 9.1; }],
  ["a severity left over from an older score", "every score is worked out from its vector, never typed in", function (R) { first(R, function (f) { return f.severity === "Medium"; }).severity = "High"; }],
  ["a fix-by date a day late", "every fix-by date follows the policy", function (R) { const f = first(R, function (f) { return f.severity === "High"; }); f.due = fixBy(f.found, "High").replace(/\d\d$/, function (d) { return String(Math.min(28, +d + 1)).padStart(2, "0"); }); if (f.due === fixBy(f.found, "High")) f.due = "2027-12-31"; }],
  ["a Critical given the High deadline", "every fix-by date follows the policy", function (R) { const f = first(R, function (f) { return f.severity === "Critical"; }); f.due = fixBy(f.found, "High"); }],
  ["a finding closed before it was found", "dates fall between the first scan and today, in order", function (R) { const f = first(R, function (f) { return f.status === "Closed" && f.found > "2026-02-01"; }); f.closed = "2026-01-20"; }],
  ["an open finding with a closed date", "dates fall between the first scan and today, in order", function (R) { first(R, isOpen).closed = "2026-06-01"; }],
  ["an overdue finding not flagged", "past its fix-by date means still open and the date gone by", function (R) { first(R, function (f) { return f.overdue; }).overdue = false; }],
  ["a risk-accepted finding flagged overdue", "past its fix-by date means still open and the date gone by", function (R) { first(R, function (f) { return f.status === "Risk accepted"; }).overdue = true; }],
  ["one of the last 14 switches marked closed", "what the risk register says is still open is in the register", function (R) { const f = first(R, function (f) { return f.cls === "MSW-1100" && f.kind === "sw-eos" && f.status === "In remediation"; }); f.status = "Closed"; }],
  ["a camera left off", "what the risk register says is still open is in the register", function (R) { R.splice(R.findIndex(function (f) { return f.kind === "cam-fw" && f.status === "In remediation"; }), 1); }],
  ["a controller's accepted risk marked open", "what the risk register says is still open is in the register", function (R) { first(R, function (f) { return f.kind === "plc-auth"; }).status = "Open"; }],
  ["a finding dropped from the count", "every finding is counted, each with its own id", function (R) { R.pop(); }],
  ["two findings with one id", "every finding is counted, each with its own id", function (R) { R[5].id = R[4].id; }],
  ["a finding of a kind nobody described", "every kind is fully described", function (R) { R[0].kind = "sw-telnet2"; }]
];
for (const [what, name, plant] of PLANTS) test("plant caught: " + what, function () {
  const R = copy(); plant(R);
  assert.throws(function () { RULES[name](R); }, undefined, name + " passed with " + what);
});
