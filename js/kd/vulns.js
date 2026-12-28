/* The vulnerability register: every finding Plumbline Scanner and the department's own reviews have raised since the first full scan
   (Monday 5 January 2026), across Buildings 1 to 3 and the data centre (Building 4 keeps its own, under clearance). Most came with the
   old equipment the site was bought with. Each finding has a CVSS 3.1 base vector and the score worked out from it by the
   specification's own formula (cvss31 below), never typed in. Made from fixed seeds: the same register every visit. */

/* ------------------------------------------------------------ CVSS 3.1, base score (FIRST's specification, section 7) */
const W = {
  AV: { N: 0.85, A: 0.62, L: 0.55, P: 0.2 }, AC: { L: 0.77, H: 0.44 }, UI: { N: 0.85, R: 0.62 },
  PR: { U: { N: 0.85, L: 0.62, H: 0.27 }, C: { N: 0.85, L: 0.68, H: 0.5 } }, CIA: { H: 0.56, L: 0.22, N: 0 }
};
export const METRIC_NAMES = {
  AV: ["Attack vector", { N: "Network", A: "Adjacent", L: "Local", P: "Physical" }], AC: ["Attack complexity", { L: "Low", H: "High" }],
  PR: ["Privileges required", { N: "None", L: "Low", H: "High" }], UI: ["User interaction", { N: "None", R: "Required" }],
  S: ["Scope", { U: "Unchanged", C: "Changed" }], C: ["Confidentiality", { H: "High", L: "Low", N: "None" }], I: ["Integrity", { H: "High", L: "Low", N: "None" }], A: ["Availability", { H: "High", L: "Low", N: "None" }]
};
/* the specification's Roundup: the smallest number, to one decimal place, equal to or higher than its input (done in integers, as
   Appendix A says, so floating point never pushes 4.0 up to 4.1) */
export function roundup(x) { const i = Math.round(x * 100000); return i % 10000 === 0 ? i / 100000 : (Math.floor(i / 10000) + 1) / 10; }
export function parseVector(v) {
  const m = /^CVSS:3\.1\/AV:([NALP])\/AC:([LH])\/PR:([NLH])\/UI:([NR])\/S:([UC])\/C:([HLN])\/I:([HLN])\/A:([HLN])$/.exec(v);
  if (!m) return null;
  return { AV: m[1], AC: m[2], PR: m[3], UI: m[4], S: m[5], C: m[6], I: m[7], A: m[8] };
}
export function cvss31(vector) {
  const m = parseVector(vector); if (!m) throw new Error("not a CVSS 3.1 base vector: " + vector);
  const iss = 1 - (1 - W.CIA[m.C]) * (1 - W.CIA[m.I]) * (1 - W.CIA[m.A]);
  const impact = m.S === "U" ? 6.42 * iss : 7.52 * (iss - 0.029) - 3.25 * Math.pow(iss - 0.02, 15);
  const expl = 8.22 * W.AV[m.AV] * W.AC[m.AC] * W.PR[m.S][m.PR] * W.UI[m.UI];
  const score = impact <= 0 ? 0 : m.S === "U" ? roundup(Math.min(impact + expl, 10)) : roundup(Math.min(1.08 * (impact + expl), 10));
  return { score: score, severity: severityOf(score), metrics: m, impact: Math.round(impact * 10) / 10, exploitability: Math.round(expl * 10) / 10 };
}
export function severityOf(s) { return s === 0 ? "None" : s < 4 ? "Low" : s < 7 ? "Medium" : s < 9 ? "High" : "Critical"; }

/* ------------------------------------------------------------ what was found, and on what */
/* each kind of finding: a plain title, the weakness (MITRE's CWE), its vector, how it was found, why it matters, and the fix the
   department settled on. Vectors are scored for where the asset actually sits (a camera on its own VLAN is Adjacent, not Network) */
export const KINDS = {
  "sw-eos": { title: "Switch software past end of support: no more security fixes", cwe: "CWE-1104", vector: "CVSS:3.1/AV:A/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H", found: "Plumbline Scanner (credentialed: version check)",
    why: "The maker stopped issuing fixes in 2019. Every flaw found since stays open for good.", fix: "Replace the switch (MSW-3900X or a current access switch).", cls: "MSW-1100" },
  "sw-telnet": { title: "Telnet management enabled: passwords cross the network in clear text", cwe: "CWE-319", vector: "CVSS:3.1/AV:A/AC:H/PR:N/UI:N/S:U/C:H/I:H/A:N", found: "Plumbline Scanner (port 23 open)",
    why: "Anyone who can capture traffic on the VLAN can read the admin password as it's typed.", fix: "transport input ssh on the vty lines; Telnet off.", cls: "MSW-1100" },
  "sw-snmp": { title: "SNMP v2c with the default community string", cwe: "CWE-1392", vector: "CVSS:3.1/AV:A/AC:L/PR:N/UI:N/S:U/C:L/I:N/A:N", found: "Plumbline Scanner (SNMP probe answered to 'public')",
    why: "Anyone on the VLAN can read the switch's configuration details, its neighbours and its address tables.", fix: "SNMPv3 with authentication and privacy; the v2c community removed.", cls: "MSW-1100" },
  "sw-http": { title: "Web management over HTTP", cwe: "CWE-319", vector: "CVSS:3.1/AV:A/AC:H/PR:N/UI:R/S:U/C:H/I:H/A:N", found: "Plumbline Scanner (port 80 open)",
    why: "A sign-in to the web page crosses the network unencrypted.", fix: "no ip http server; manage over SSH from Strongroom PAM.", cls: "MSW-1100" },
  "sw-edge": { title: "Access ports with no port security and no BPDU guard", cwe: "CWE-284", vector: "CVSS:3.1/AV:P/AC:L/PR:N/UI:N/S:U/C:L/I:L/A:H", found: "Configuration review (Soundings NMS backup compared with the baseline)",
    why: "A device plugged into any wall port joins the network; a switch plugged in can loop it.", fix: "Port security, BPDU guard and PortFast on every access port; unused ports shut and parked.", cls: "MSW-1100" },
  "cam-default": { title: "Camera still on its maker's default admin password", cwe: "CWE-1392", vector: "CVSS:3.1/AV:A/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H", found: "Plumbline Scanner (default credential check)",
    why: "The default is printed in the camera's public manual: anyone on the camera VLAN can sign in and change or stop it.", fix: "A unique password per camera, held in Strongroom PAM.", cls: "Camera" },
  "cam-fw": { title: "Camera firmware with a published remote command injection flaw", cwe: "CWE-78", vector: "CVSS:3.1/AV:A/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H", found: "Plumbline Scanner (firmware version)",
    why: "The maker's own advisory: a crafted request runs commands on the camera.", fix: "Update the firmware; cameras whose maker no longer issues it move to Overlook VMS's supported models.", cls: "Camera" },
  "cam-rtsp": { title: "Video stream served without a password (RTSP)", cwe: "CWE-306", vector: "CVSS:3.1/AV:A/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N", found: "Plumbline Scanner (unauthenticated stream)",
    why: "Anyone on the camera VLAN can watch the stream.", fix: "Stream authentication on; only the NVR's address allowed.", cls: "Camera" },
  "nvr-http": { title: "Recorder's web page over HTTP", cwe: "CWE-319", vector: "CVSS:3.1/AV:A/AC:H/PR:N/UI:R/S:U/C:H/I:H/A:N", found: "Plumbline Scanner (port 80 open)",
    why: "The guards' sign-ins cross the network unencrypted.", fix: "HTTPS only, with the site's certificate.", cls: "NVR" },
  "nvr-os": { title: "Recorder running an operating system past end of support", cwe: "CWE-1104", vector: "CVSS:3.1/AV:A/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H", found: "Plumbline Scanner (credentialed: version check)",
    why: "No more fixes for the system the recorder runs on.", fix: "Retire the recorder; its cameras to Overlook VMS.", cls: "NVR" },
  "nvr-svc": { title: "Shared admin account on the recorder, outside Strongroom PAM", cwe: "CWE-522", vector: "CVSS:3.1/AV:A/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:H", found: "Access review (Strongroom PAM against the directory)",
    why: "An old installer's account, one password known to several people, no record of who used it.", fix: "Into Strongroom PAM with a rotated password, or removed.", cls: "NVR" },
  "pc-patch": { title: "Computer missing more than 30 days of security updates", cwe: "CWE-1395", vector: "CVSS:3.1/AV:N/AC:L/PR:N/UI:R/S:U/C:H/I:H/A:H", found: "Plumbline Scanner (credentialed: missing updates)",
    why: "Published flaws, with exploits in circulation, that the month's updates fix.", fix: "Install the updates; Tidewall EDR's agent reports the computer patched.", cls: "Computer" },
  "pc-smb1": { title: "SMB version 1 turned on", cwe: "CWE-327", vector: "CVSS:3.1/AV:N/AC:H/PR:N/UI:N/S:U/C:H/I:H/A:H", found: "Plumbline Scanner (SMBv1 negotiated)",
    why: "The protocol that worms spread through in 2017; nothing here needs it.", fix: "SMBv1 removed by policy.", cls: "Computer" },
  "pc-admin": { title: "Everyday user with local administrator rights", cwe: "CWE-269", vector: "CVSS:3.1/AV:L/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:H", found: "Configuration review (local groups)",
    why: "Malware the user runs gets the whole computer.", fix: "Remove the rights; Strongroom PAM lends them for a task, recorded.", cls: "Computer" },
  "srv-tls": { title: "Server still accepts TLS 1.0 and 1.1", cwe: "CWE-326", vector: "CVSS:3.1/AV:N/AC:H/PR:N/UI:N/S:U/C:H/I:N/A:N", found: "Plumbline Scanner (TLS versions offered)",
    why: "Old versions with known weaknesses; a downgrade can expose the session.", fix: "TLS 1.2 and 1.3 only.", cls: "Server" },
  "srv-ssh": { title: "SSH allows root to sign in with a password", cwe: "CWE-1390", vector: "CVSS:3.1/AV:N/AC:H/PR:N/UI:N/S:U/C:H/I:H/A:H", found: "Configuration review (sshd_config)",
    why: "Root's password can be guessed from anywhere that reaches the server.", fix: "PermitRootLogin no; keys only, through Strongroom PAM.", cls: "Server" },
  "srv-cert": { title: "Expired certificate on an internal web service", cwe: "CWE-324", vector: "CVSS:3.1/AV:N/AC:H/PR:N/UI:R/S:U/C:H/I:L/A:N", found: "Plumbline Scanner (certificate check)",
    why: "Users learn to click through the warning, which is what an on-path attacker needs.", fix: "A certificate from the site's own certificate authority, renewed automatically.", cls: "Server" },
  "prn-default": { title: "Printer's admin page on its default password", cwe: "CWE-1392", vector: "CVSS:3.1/AV:A/AC:L/PR:N/UI:N/S:U/C:L/I:L/A:L", found: "Plumbline Scanner (default credential check)",
    why: "Anyone can read the printer's stored jobs and address book, or send its scans elsewhere.", fix: "A unique password; scans only to the site's own addresses.", cls: "Printer" },
  "prn-fw": { title: "Printer firmware out of date", cwe: "CWE-1395", vector: "CVSS:3.1/AV:A/AC:L/PR:N/UI:N/S:U/C:L/I:L/A:H", found: "Plumbline Scanner (firmware version)",
    why: "The maker's advisories list flaws this firmware still has.", fix: "Update the firmware.", cls: "Printer" },
  "plc-auth": { title: "Production line controller (CTL-420) accepts commands with no authentication (Modbus/TCP)", cwe: "CWE-306", vector: "CVSS:3.1/AV:A/AC:L/PR:N/UI:N/S:C/C:N/I:H/A:H", found: "Plumbline Scanner (passive, production network: no active probes)",
    why: "Anything on the production VLAN can stop a line or change its settings. The protocol has no sign-in at all.", fix: "Risk accepted with compensating controls: the production firewall lets only the Linewright MES servers talk to the controllers; reviewed every quarter.", cls: "PLC" },
  "hmi-os": { title: "Touch panel (HMI-700) runs an embedded Windows past end of support", cwe: "CWE-1104", vector: "CVSS:3.1/AV:A/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H", found: "Asset inventory (maker's support dates)",
    why: "No more fixes. The maker's new panel ships in the third quarter of 2027.", fix: "Risk accepted until then: no internet, no USB, the production firewall between it and everything else, Tidewall EDR's legacy agent.", cls: "HMI" },
  "door-http": { title: "Door controller (AXR-8) managed over HTTP with a shared password", cwe: "CWE-319", vector: "CVSS:3.1/AV:A/AC:H/PR:N/UI:N/S:U/C:H/I:H/A:N", found: "Plumbline Scanner (port 80 open)",
    why: "Whoever captures the password can open any door it controls.", fix: "HTTPS, a password per controller in Strongroom PAM, VLAN 52 reachable only from the security office.", cls: "Door controller" },
  "reader-wiegand": { title: "Badge reader (PR-300) wired with unencrypted Wiegand", cwe: "CWE-319", vector: "CVSS:3.1/AV:P/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:N", found: "Physical security review",
    why: "A small device spliced behind the reader records badges and replays them.", fix: "Readers moved to OSDP with secure channel; tamper switches wired.", cls: "Badge reader" },
  "voice-tftp": { title: "Desk phones fetch their settings over TFTP", cwe: "CWE-319", vector: "CVSS:3.1/AV:A/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N", found: "Packet capture (Soundings NMS, a mirrored port)",
    why: "The settings files carry each phone's SIP password in clear text.", fix: "Provisioning over HTTPS from the PX-3200.", cls: "Phone system" },
  "app-xss": { title: "Helmsman Service Desk: reflected cross-site scripting in a custom search page", cwe: "CWE-79", vector: "CVSS:3.1/AV:N/AC:L/PR:N/UI:R/S:C/C:L/I:L/A:N", found: "Web application scan (Plumbline Scanner)",
    why: "A crafted link runs script in the service desk as whoever clicks it.", fix: "The page's output encoded; the custom page rewritten.", cls: "Web application" }
};
/* how long a finding may stay open, by severity, from the day it was found (the department's policy) */
export const SLA_DAYS = { Critical: 15, High: 30, Medium: 90, Low: 180 };
export const TODAY = "2026-12-28", FIRST_SCAN = "2026-01-05";
const OWNERS = { "MSW-1100": "delgado", Camera: "delgado", NVR: "delgado", Computer: "vance", Server: "mercer", Printer: "vance", PLC: "delgado", HMI: "delgado",
  "Door controller": "castellanos", "Badge reader": "castellanos", "Phone system": "delgado", "Web application": "talbot" };

/* ------------------------------------------------------------ the register, made from seeds */
function rng(seed) { let a = seed >>> 0; return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const DAY = 86400000, d2s = function (ms) { return new Date(ms).toISOString().slice(0, 10); }, s2d = function (s) { return Date.parse(s + "T00:00:00Z"); };
const pad = function (n, w) { return String(n).padStart(w, "0"); };
/* the site's assets as the first scan found them (Building 4 apart), each kind's name pattern, and which buildings */
const POP = [
  { cls: "MSW-1100", per: [[1, 34], [2, 41], [3, 21]], name: function (b, i) { return "B" + b + "-IDF-" + pad(1 + (i % 12), 2) + "-SW" + (1 + Math.floor(i / 12)); }, kinds: ["sw-eos", "sw-telnet", "sw-snmp", "sw-http", "sw-edge"] },
  { cls: "Camera", per: [[1, 140], [2, 213], [3, 60]], name: function (b, i) { return "B" + b + "-CAM-" + pad(i + 1, 3); }, kinds: ["cam-default", "cam-fw", "cam-rtsp"], share: [1, 0.62, 0.55] },
  { cls: "NVR", per: [[1, 4], [2, 8], [3, 2]], name: function (b, i) { return "B" + b + "-NVR-" + (i + 1); }, kinds: ["nvr-http", "nvr-os", "nvr-svc"], share: [1, 0.5, 0.45] },
  { cls: "Computer", per: [[1, 600], [2, 1200], [3, 400]], name: function (b, i) { return ["", "B1", "RVM", "B3"][b] + "-PC-" + pad(i + 1, 4); }, kinds: ["pc-patch", "pc-smb1", "pc-admin"], share: [0.45, 0.05, 0.06] },
  { cls: "Server", per: [[0, 40]], name: function (b, i) { return "kd-srv-" + pad(i + 1, 2); }, kinds: ["srv-tls", "srv-ssh", "srv-cert"], share: [0.6, 0.35, 0.3] },
  { cls: "Printer", per: [[1, 18], [2, 30], [3, 12]], name: function (b, i) { return "B" + b + "-PRN-" + pad(i + 1, 2); }, kinds: ["prn-default", "prn-fw"], share: [0.8, 0.7] },
  { cls: "PLC", per: [[2, 24]], name: function (b, i) { return "RVM-LINE" + (1 + Math.floor(i / 4)) + "-PLC" + (1 + (i % 4)); }, kinds: ["plc-auth"] },
  { cls: "HMI", per: [[2, 16]], name: function (b, i) { return "RVM-LINE" + (1 + Math.floor(i / 3)) + "-HMI" + (1 + (i % 3)); }, kinds: ["hmi-os"] },
  { cls: "Door controller", per: [[1, 10], [2, 14], [3, 6]], name: function (b, i) { return "B" + b + "-DOOR-" + pad(i + 1, 2); }, kinds: ["door-http"] },
  { cls: "Badge reader", per: [[1, 24], [2, 36], [3, 16]], name: function (b, i) { return "B" + b + "-RDR-" + pad(i + 1, 2); }, kinds: ["reader-wiegand"] },
  { cls: "Phone system", per: [[2, 1]], name: function () { return "B2-PX3200"; }, kinds: ["voice-tftp"] },
  { cls: "Web application", per: [[0, 1]], name: function () { return "helmsman.kedalion.internal"; }, kinds: ["app-xss"] }
];
export const TOTAL = 3047;
/* what's still open at the CIO's chair, tied to the risk register: the 14 MSW-1100s left (CHG-1184), 41 cameras not yet on Overlook VMS,
   the two oldest NVRs (CHG-1191), six admin accounts outside the vault; the production floor's accepted risks; the latest scans' new ones */
export const STILL = { switches: { 1: [0, 1, 2, 3, 4, 5], 2: [6, 7, 8, 9, 10], 3: [0, 1, 2] }, cameras: 41, nvrs: ["B2-NVR-1", "B2-NVR-2"], vaultless: 6 };

let MEMO = null;
export function register() {
  if (MEMO) return MEMO;
  const r = rng(0x4b44), out = [], t0 = s2d(FIRST_SCAN), now = s2d(TODAY);
  const add = function (k, asset, b, opts) {
    const K = KINDS[k], c = cvss31(K.vector), o = opts || {};
    const found = o.found || d2s(t0 + Math.floor(Math.pow(r(), 2.2) * (now - t0 - 7 * DAY)));   /* most found early: the first scans */
    const due = d2s(s2d(found) + SLA_DAYS[c.severity] * DAY);
    let status = o.status, closed = null;
    if (!status) { const span = SLA_DAYS[c.severity] * (0.25 + r() * 0.9); closed = d2s(Math.min(s2d(found) + span * DAY, now - DAY)); status = "Closed"; }
    out.push({ kind: k, asset: asset, cls: K.cls, building: b, found: found, due: due, closed: closed, status: status, note: o.note || null, owner: OWNERS[K.cls], score: c.score, severity: c.severity });
  };
  let cams = 0, nvrSvc = 0;
  POP.forEach(function (P) {
    P.per.forEach(function (bn) {
      const b = bn[0];
      for (let i = 0; i < bn[1]; i++) {
        const asset = P.name(b, i);
        P.kinds.forEach(function (k, j) {
          const share = P.share ? P.share[j] : 1, roll = r();   /* drawn every time, so a forced finding doesn't shift the rest */
          let opts = null;
          if (P.cls === "MSW-1100" && (STILL.switches[b] || []).indexOf(i) >= 0 && (k === "sw-eos" || k === "sw-edge")) opts = { status: "In remediation", note: "CHG-1184: replaced with the rest of the last 14" };   /* software and port settings go with the switch; Telnet, SNMP and HTTP were fixed in place */
          if (P.cls === "Camera" && b === 2 && k === "cam-fw" && cams < STILL.cameras) { cams++; opts = { status: "In remediation", note: "Waiting for Overlook VMS (risk R-03)" }; }
          if (P.cls === "NVR" && STILL.nvrs.indexOf(asset) >= 0 && k === "nvr-os") opts = { status: "In remediation", note: "CHG-1191: retiring" };
          if (P.cls === "NVR" && k === "nvr-svc" && b === 2 && nvrSvc < STILL.vaultless) { nvrSvc++; opts = { status: "Open", note: "Risk R-07: admin account outside Strongroom PAM" }; }
          if (k === "plc-auth" || k === "hmi-os") opts = { status: "Risk accepted", note: k === "plc-auth" ? "Accepted by the CIO and CISO, 3 March 2026; reviewed every quarter" : "Accepted until the maker's new panel (third quarter of 2027)" };
          if (!opts && roll >= share) return;   /* what the risk register says is still open is always there */
          add(k, asset, b, opts);
        });
      }
    });
  });
  /* the last two weekly scans: computers that missed December's updates (found, not yet due) */
  const fresh = TOTAL - out.length;
  for (let i = 0; i < fresh; i++) { const b = [1, 2, 3][i % 3], n = 1 + ((i * 37) % [600, 1200, 400][b - 1]);
    add("pc-patch", ["", "B1", "RVM", "B3"][b] + "-PC-" + pad(n, 4), b, { status: "Open", found: i % 2 ? "2026-12-14" : "2026-12-21", note: "December's updates: due in 30 days" }); }
  out.sort(function (a, b) { return a.found < b.found ? -1 : a.found > b.found ? 1 : a.asset < b.asset ? -1 : 1; });
  out.forEach(function (f, i) { f.id = "KD-V-" + pad(i + 1, 5); f.overdue = f.status !== "Closed" && f.status !== "Risk accepted" && f.due < TODAY; });
  MEMO = out; return out;
}
export const OPEN_STATES = ["Open", "In remediation"];
export function isOpen(f) { return OPEN_STATES.indexOf(f.status) >= 0; }
/* how many were open at the end of each month: the burn-down the CIO's chair shows */
export function burnDown() {
  const R = register(), months = [];
  for (let m = 0; m < 12; m++) {
    const end = d2s(Date.UTC(2026, m + 1, 0)), at = m === 11 ? TODAY : end;
    months.push({ month: m, label: new Date(Date.UTC(2026, m, 1)).toLocaleString("en-US", { month: "short", timeZone: "UTC" }), open: R.filter(function (f) { return f.found <= at && (!f.closed || f.closed > at) && f.status !== "Risk accepted"; }).length });
  }
  return months;
}
export function summary() {
  const R = register(), S = { total: R.length, open: 0, accepted: 0, closed: 0, overdue: 0, bySev: {}, byBuilding: {}, byCls: {} };
  R.forEach(function (f) {
    if (isOpen(f)) { S.open++; S.bySev[f.severity] = (S.bySev[f.severity] || 0) + 1; S.byBuilding[f.building] = (S.byBuilding[f.building] || 0) + 1; S.byCls[f.cls] = (S.byCls[f.cls] || 0) + 1; }
    else if (f.status === "Risk accepted") S.accepted++; else S.closed++;
    if (f.overdue) S.overdue++;
  });
  return S;
}
