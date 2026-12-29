/* Kedalion Industries as its CIO finds it: the finished IT department (the CIO's chair is read-only first; day one's mess comes after).
   Every company, product and person here is made up and was named with the owner, 22 to 24 December 2026; real operating systems and the
   free tools the exams name stay real. Money is in real-world ranges, each with where it was read and when. */

/* the objectives this lab is built from, in the owner's doc's own words (read 28 December 2026; the doc has no numbers, so none are used) */
export const EXAMS = {
  net: { name: "Network+", code: "N10-009" }, sec: { name: "Security+", code: "V8" }, cysa: { name: "CySA+", code: "CS0-004" }
};
/* a tag: exam, domain, item, each exactly as the doc writes it (verify/objectives.mjs checks every tag against the saved copy) */
const T = function (exam, domain, item) { return { exam: exam, domain: domain, item: item }; };
export const TAGS = {
  docs: T("net", "Network operations", "Documentation"), life: T("net", "Network operations", "Life-cycle management"), change: T("net", "Network operations", "Change management"),
  config: T("net", "Network operations", "Configuration management"), monitor: T("net", "Network operations", "Network monitoring"), dr: T("net", "Network operations", "Disaster recovery"),
  services: T("net", "Network operations", "Network services"), access: T("net", "Network operations", "Access and management"),
  routing: T("net", "Network implementation", "Routing technologies"), switching: T("net", "Network implementation", "Switching technologies"),
  topo: T("net", "Networking concepts", "Network topologies"), appliances: T("net", "Networking concepts", "Networking appliances"), ipv4: T("net", "Networking concepts", "IPv4 addressing"),
  media: T("net", "Networking concepts", "Transmission media"), segment: T("net", "Network security", "Network segmentation"), defense: T("net", "Network security", "Security features and defense"),
  terms: T("net", "Network security", "Security terminology"), compliance: T("net", "Network security", "Audits and compliance"),
  install: T("net", "Network implementation", "Physical installations"), wireless: T("net", "Network implementation", "Wireless devices"),
  connectors: T("net", "Networking concepts", "Transceivers and connectors"), physSec: T("net", "Network security", "Physical security"),
  attacks: T("net", "Network security", "Types of attacks"),
  controls: T("sec", "General Security Concepts", "Compare and contrast various types of security controls"),
  changeSec: T("sec", "General Security Concepts", "Demonstrate the impact of change management processes on security"),
  vulnsSec: T("sec", "Threats, Vulnerabilities, and Attacks", "Examine common vulnerabilities and associated risks"),
  surfaces: T("sec", "Threats, Vulnerabilities, and Attacks", "Explain common threat vectors and attack surfaces"),
  archSec: T("sec", "Security Architecture", "Compare and contrast security implications of different architecture models"),
  infraSec: T("sec", "Security Architecture", "Apply security principles to secure enterprise infrastructure"),
  resilience: T("sec", "Security Architecture", "Explain the importance of resilience and recovery in security architectures"),
  techniques: T("sec", "Security Operations", "Apply common security techniques to computing resources"),
  assets: T("sec", "Security Operations", "Explain asset management concepts and practices"),
  mitigate: T("sec", "Security Operations", "Analyze indicators of vulnerabilities and implement appropriate mitigation strategies"),
  alerting: T("sec", "Security Operations", "Describe security monitoring and alerting concepts"),
  iam: T("sec", "Security Operations", "Manage identity and access controls"),
  ir: T("sec", "Security Operations", "Implement incident response activities"),
  gov: T("sec", "Security Program Management and Oversight", "Define elements of an effective security governance program"),
  risk: T("sec", "Security Program Management and Oversight", "Manage security risk management processes and concepts"),
  third: T("sec", "Security Program Management and Oversight", "Explain third-party risk management concepts"),
  privacy: T("sec", "Security Program Management and Oversight", "Support security compliance and privacy considerations"),
  socArch: T("cysa", "Security Operations", "Explain system and network architecture concepts in security operations"),
  tools: T("cysa", "Security Operations", "Use tools to determine malicious activity"),
  efficiency: T("cysa", "Security Operations", "Describe efficiency and process improvement in security operations"),
  scanning: T("cysa", "Vulnerability Management", "Implement the appropriate vulnerability scanning method"),
  output: T("cysa", "Vulnerability Management", "Analyze output from vulnerability assessment tools"),
  prioritize: T("cysa", "Vulnerability Management", "Prioritize and mitigate vulnerabilities"),
  vmControls: T("cysa", "Vulnerability Management", "Explain concepts related to control types, risks, and vulnerability management"),
  irProcess: T("cysa", "Incident Response and Management", "Outline the incident response process"),
  vmReport: T("cysa", "Reporting and Communication", "Explain vulnerability management reporting and communication"),
  socReport: T("cysa", "Reporting and Communication", "Describe security operations, incident response reporting, and communication")
};

export const COMPANY = {
  name: "Kedalion Industries",
  what: "A contract electronics maker that owns the whole site: four buildings it leases to eight outside businesses, and an internal IT department that runs every tenant's network, servers and security as their infrastructure provider (IaaS).",
  site: "Four buildings on one campus. Building 2's main distribution frame (MDF) holds Kedalion's own data centre.",
  asOf: "Monday 28 December 2026"
};

/* people: the CEO, the CIO (whose chair the student sits in), the CISO (reporting to the CEO, beside the CIO), the five who started the
   department and now lead it, and each tenant's contact. The people under the leads are named with the owner as each stage is built */
export const PEOPLE = {
  voss: { name: "Harlan Voss", role: "Chief Executive Officer", org: "Kedalion" },
  thorne: { name: "Gideon Thorne", role: "Chief Information Officer", org: "Kedalion", me: true },
  castellanos: { name: "Imani Castellanos", role: "Chief Information Security Officer", org: "Kedalion", founder: true },
  delgado: { name: "Rosa Delgado-Finch", role: "Director of Infrastructure and Operations", org: "Kedalion", founder: true },
  mercer: { name: "Kenji Mercer", role: "Cloud Operations Lead", org: "Kedalion", founder: true },
  talbot: { name: "Owen Talbot", role: "Applications and Data Lead", org: "Kedalion", founder: true },
  vance: { name: "Marisol Vance", role: "Service Desk Manager", org: "Kedalion", founder: true },
  severin: { name: "Anton Severin", role: "Security Officer, Building 4", org: "Office of Special Acquisitions" },
  halvorsen: { name: "Ingrid Halvorsen", role: "Programme Manager", org: "Harrowgate Aerial Systems" },
  reyes: { name: "Tobias Reyes", role: "Site contact", org: "Prairie Point Systems" },
  brandt: { name: "Hollis Brandt", role: "Operations Director", org: "Rivermark Communications" },
  ashby: { name: "Wendell Ashby", role: "Site contact", org: "Coldspur Telecom Security" },
  ocampo: { name: "Jimmy Ocampo", role: "Owner and Manager", org: "Millbrook Supply Co." },
  garrow: { name: "Quentin Garrow", role: "Managing Partner", org: "Pell & Garrow" },
  nakamura: { name: "Felix Nakamura", role: "Founder and CTO", org: "Lanternfish Software" },
  ellery: { name: "Marcus Ellery", role: "Director", org: "Office of Special Acquisitions" }
};

/* the eight outside tenants, where each sits, what it does, and what its business means for the network that serves it */
export const BUSINESSES = [
  { id: "harrowgate", name: "Harrowgate Aerial Systems", building: 1, contact: "halvorsen", does: "Builds and test-flies one-way drones under defence contracts.",
    needs: "Its drone control link runs on its own antennas on the roof (DLA-250 and DLA-480), plugged into Kedalion's network; its ground control stations (GCS-400, GCS-910) run Tetherline.", rules: "Defence contracts: controlled unclassified information" },
  { id: "prairiepoint", name: "Prairie Point Systems", building: 1, contact: "reyes", does: "Builds AI servers and data-centre hardware.",
    needs: "Large test racks that pull heavy power; its own test networks kept apart from the office.", rules: "Customer confidentiality on designs" },
  { id: "rivermark", name: "Rivermark Communications", building: 2, contact: "brandt", does: "A telecommunications company: production lines and offices.",
    needs: "Two separate networks: the production floor (Linewright MES, the CTL-420 lines, HMI-700 panels) behind its own firewall, and the offices.", rules: "Production uptime; cameras kept 90 days on the floor, 30 days outside" },
  { id: "coldspur", name: "Coldspur Telecom Security", building: 3, contact: "ashby", does: "Makes Tollgate, a signalling firewall and fraud watch for phone carriers.",
    needs: "A lab network that mirrors carrier signalling, never joined to the office.", rules: "Carrier customers' data" },
  { id: "millbrook", name: "Millbrook Supply Co.", building: 3, contact: "ocampo", does: "Sells tools, workwear and parts; takes cards.",
    needs: "Its Ringwell POS tills on a network of their own (the cardholder data environment).", rules: "PCI DSS" },
  { id: "pellgarrow", name: "Pell & Garrow", building: 3, contact: "garrow", does: "A law firm.",
    needs: "Casebinder, its case and document system; staff working from home over the VPN.", rules: "Client confidentiality and legal hold" },
  { id: "lanternfish", name: "Lanternfish Software", building: 3, contact: "nakamura", does: "Builds and sells Photophore, a web app and its API.",
    needs: "A build pipeline and test servers in Harbour Cloud, reached from its office.", rules: "Secure coding; its customers' data in its app" },
  { id: "osa", name: "Office of Special Acquisitions", building: 4, contact: "ellery", does: "A government body: contracts and bids (Tenderbox), visitors and clearances (Watchbill), secure records (Muniment).",
    needs: "Its own line (Tallis Federal Communications) and its own firewall (FW-3150), never touching Kedalion's network. Its classified network, Cloister, is separate and off-limits.", rules: "Security clearance; CMMC and NIST SP 800-171 for its controlled unclassified side" }
];
export const BUILDINGS = [
  { n: 1, name: "Building 1", tenants: ["harrowgate", "prairiepoint"], state: "open", note: "Harrowgate's antenna half and Prairie Point's half, each behind its own firewall; 45 VLANs; Corvus Orbital's satellite line as a backup; twelve closets with 34 access switches, the drone stations, the production line and the test bays." },
  { n: 2, name: "Building 2", tenants: ["rivermark"], state: "open", note: "Rivermark Communications and Kedalion's data centre in the MDF; 17 VLANs; the site's internet edge." },
  { n: 3, name: "Building 3", tenants: ["coldspur", "millbrook", "pellgarrow", "lanternfish"], state: "later", note: "Four businesses in four spaces." },
  { n: 4, name: "Building 4", tenants: ["osa"], state: "later", note: "The government tenant: its own line and firewall, entered with clearance." }
];
export const PROVIDERS = [
  { name: "Crosswater Fiber", role: "The main line: dedicated fibre into Building 2's MDF, BGP", building: 2 },
  { name: "Halloway Cable", role: "The second line, on a different road into the site: business cable, BGP", building: 2 },
  { name: "Corvus Orbital", role: "Building 1's satellite internet: a backup behind the provider's shared address (an inbound VPN breaks on it)", building: 1 },
  { name: "Wexford Wireless", role: "5G: the last-resort backup, and IT's own way in when the network is down (WX-500, WX-800)", building: 0 },
  { name: "Tallis Federal Communications", role: "Building 4's own line, with its own firewall: never on Kedalion's network", building: 4 }
];
export const SOFTWARE = [
  ["Tidewall EDR", "Endpoint detection and response, on every computer"], ["Cairn SIEM", "Every log in one place, and the alerts it raises"], ["Switchyard SOAR", "The SOC's playbooks, automated"],
  ["Highmast Intel", "Threat intelligence"], ["Plumbline Scanner", "Vulnerability scanning"], ["Helmsman Service Desk", "Tickets and requests"], ["Latchkey ID", "Sign-in: the directory, single sign-on and MFA"],
  ["Strongroom PAM", "The vault for admin accounts, with recorded sessions"], ["Mooring MDM", "Phone management"], ["Keelson Backup", "Backups"], ["Overlook VMS", "Video: the one program the five old ones are being brought down to"],
  ["Postroom Mail", "Email and office"], ["Soundings NMS", "Network monitoring"], ["Purser", "HR and payroll"], ["Harbour Cloud", "The public cloud"]
];

/* the CIO's numbers. Those the register can give are worked out from it (panes/cio.js); these are the SOC's and the service desk's */
export const SOC_STATS = { mttdMin: 11, mttrMin: 142, incidentsQ4: 37, edrCover: { have: 1200, of: 1200, where: "Building 2's computers" }, alerts30d: 18406, autoClosed30d: 15122 };
/* the risk register: owner, inherent and residual risk (likelihood x impact, each 1-5), the key risk indicator against its threshold, and
   where the risk sits against the board's appetite. Words carry the state, never colour alone */
export const RISKS = [
  { id: "R-01", title: "Old access switches past end of support (MSW-1100)", owner: "delgado", inh: [5, 4], res: [3, 4], kri: "MSW-1100 switches still in service", now: 14, limit: 0, unit: "switches", appetite: "above",
    treat: "Mitigate: replace them (change waiting on the CIO); until then their management is reachable only from the management VLAN.", tags: ["life", "risk"] },
  { id: "R-02", title: "Ransomware arriving by phishing", owner: "castellanos", inh: [4, 5], res: [2, 5], kri: "Staff who clicked in the last phishing test", now: 3.1, limit: 5, unit: "%", appetite: "within",
    treat: "Mitigate: Tidewall EDR on every computer, Postroom Mail's filtering, monthly phishing tests, Keelson Backup copies kept offline.", tags: ["risk", "controls"] },
  { id: "R-03", title: "Cameras and the five old video programs", owner: "delgado", inh: [4, 3], res: [3, 3], kri: "Cameras not yet on Overlook VMS", now: 41, limit: 0, unit: "cameras", appetite: "above",
    treat: "Mitigate: cameras on their own VLANs (50 and 51), each NVR moved to Overlook VMS in turn; the two oldest NVRs to retire (change waiting).", tags: ["segment", "risk"] },
  { id: "R-04", title: "Losing the internet: a single line", owner: "delgado", inh: [3, 5], res: [1, 5], kri: "Lines into the site, on separate roads", now: 2, limit: 2, unit: "lines", appetite: "within", better: "high",
    treat: "Mitigate: Crosswater Fiber and Halloway Cable on BGP, Wexford Wireless's 5G as the last resort.", tags: ["resilience", "routing"] },
  { id: "R-05", title: "Backups that don't restore", owner: "mercer", inh: [3, 5], res: [2, 4], kri: "Days since the last full restore test", now: 26, limit: 90, unit: "days", appetite: "within",
    treat: "Mitigate: Keelson Backup restore tests every quarter, one copy offline and one in Harbour Cloud.", tags: ["dr", "resilience"] },
  { id: "R-06", title: "The office reaching the production floor", owner: "castellanos", inh: [3, 5], res: [1, 5], kri: "Paths from the office VLANs to production other than through the production firewall", now: 0, limit: 0, unit: "paths", appetite: "within",
    treat: "Mitigate: production VLANs 30 and 31 never reach the cores; the production firewall (FW-PROD) is their only way in or out.", tags: ["segment", "infraSec"] },
  { id: "R-07", title: "Admin accounts outside the vault", owner: "castellanos", inh: [4, 4], res: [2, 4], kri: "Admin accounts not in Strongroom PAM", now: 6, limit: 0, unit: "accounts", appetite: "above",
    treat: "Mitigate: move the last six (old service accounts on the NVRs) into Strongroom PAM, or remove them.", tags: ["iam", "risk"] },
  { id: "R-08", title: "Third parties with access", owner: "castellanos", inh: [3, 4], res: [2, 3], kri: "Suppliers with remote access and no review this year", now: 1, limit: 0, unit: "suppliers", appetite: "above",
    treat: "Mitigate: review the last one (the camera installer's support account); every supplier's access through the VPN with MFA and an end date.", tags: ["third", "risk"] }
];
/* service levels: what each tenant was promised, and what it got this quarter */
export const SLAS = [
  { biz: "harrowgate", target: 99.95, got: 99.97, p1Hrs: 1, p1Met: true, tickets: 214 }, { biz: "prairiepoint", target: 99.9, got: 99.94, p1Hrs: 2, p1Met: true, tickets: 167 },
  { biz: "rivermark", target: 99.95, got: 99.91, p1Hrs: 1, p1Met: false, tickets: 612, note: "A production line's switch failed on 9 November: 3 hours 40 minutes to replace (target 1 hour). The last MSW-1100 on the floor." },
  { biz: "coldspur", target: 99.9, got: 99.98, p1Hrs: 2, p1Met: true, tickets: 98 }, { biz: "millbrook", target: 99.9, got: 99.96, p1Hrs: 2, p1Met: true, tickets: 131 },
  { biz: "pellgarrow", target: 99.9, got: 99.92, p1Hrs: 2, p1Met: true, tickets: 156 }, { biz: "lanternfish", target: 99.9, got: 99.99, p1Hrs: 2, p1Met: true, tickets: 74 },
  { biz: "osa", target: 99.99, got: null, p1Hrs: 1, p1Met: null, tickets: null, note: "Reported by Building 4's own team, under clearance." }
];
/* changes waiting on the CIO's approval (read-only in this seat) */
export const CHANGES = [
  { id: "CHG-1184", title: "Replace the last 14 MSW-1100 access switches", by: "delgado", risk: "Medium", when: "Seven weekends from Saturday 16 January 2027, Saturday and Sunday nights, one IDF a night", rollback: "Each old switch stays racked and cabled beside its replacement until the next day's checks pass.", tags: ["life", "change", "changeSec"] },
  { id: "CHG-1191", title: "Retire the two oldest NVRs and move their 64 cameras to Overlook VMS", by: "delgado", risk: "Medium", when: "2 to 3 February 2027", rollback: "The old NVRs stay powered and recording until the new ones show 7 days of footage.", tags: ["change", "segment"] },
  { id: "CHG-1197", title: "Raise Halloway Cable's line so it can carry the whole site alone", by: "delgado", risk: "Low", when: "Provider's date: 21 January 2027", rollback: "The provider keeps the old speed's profile for 30 days.", tags: ["change", "resilience"] }
];
/* what it costs, in real-world ranges: each with where it was read, read 28 December 2026. The lab's products are made up; these are what
   their real-world kinds cost */
export const COSTS = [
  { item: "Endpoint detection and response (Tidewall EDR in the lab)", qty: "1,200 computers in Building 2", range: "$59.99 to $184.99 per computer a year: about $72,000 to $222,000 a year for 1,200",
    src: "CrowdStrike Falcon's published list prices (crowdstrike.com/en-us/pricing)" },
  { item: "The main line (Crosswater Fiber in the lab): dedicated 1 Gb/s fibre", qty: "1 line", range: "about $400 to $1,600 a month",
    src: "Meter's guide to dedicated internet access prices (meter.com); Lumen Fiber+ from $394 a month" },
  { item: "The second line (Halloway Cable in the lab): shared business internet, 1 Gb/s", qty: "1 line", range: "$115 to $160 a month",
    src: "Cox Business ($115 a month) and AT&T Business Fiber ($160 a month), their published offers" },
  { item: "A 48-port PoE+ layer 3 access switch, replacing an MSW-1100", qty: "14 to replace (CHG-1184)", range: "about $1,600 to $6,300 each: about $22,500 to $88,000 for 14",
    src: "CDW (TP-Link Omada SG5452XMPP, $1,604.99) and SHI (Cisco SG550X-48P, $6,287)" },
  { item: "A 64-channel network video recorder", qty: "2 to replace (CHG-1191)", range: "about $1,700 to $3,100 mid-range; about $5,700, and up to about $27,600 with 48 TB of storage, at the high end",
    src: "CCTV Camera World (Avalonix, $1,699.99); Newegg (LTS PRO-X 64CH, $1,899.89; Uniview NVR508-64B, $3,079); Avalonix NVR644KE ($5,699.99); American Dynamics VideoEdge 64-channel with 48 TB (about $27,615)" }
];
export const COSTS_READ = "28 December 2026";

/* the SOC: one for Kedalion, a queue per business; a separate, cleared SOC for Building 4 */
export const SOC_QUEUES = [
  { biz: "harrowgate", open: [0, 1, 3, 9] }, { biz: "prairiepoint", open: [0, 0, 2, 6] }, { biz: "rivermark", open: [0, 2, 7, 18] }, { biz: "coldspur", open: [0, 0, 1, 4] },
  { biz: "millbrook", open: [0, 1, 1, 5] }, { biz: "pellgarrow", open: [0, 0, 2, 7] }, { biz: "lanternfish", open: [0, 0, 3, 8] }, { biz: "kedalion", open: [0, 1, 4, 11] }
];   /* open alerts by severity: critical, high, medium, low */
export const SOC_SOURCES = [
  { tool: "Tidewall EDR", what: "What every computer runs, opens and connects to", feeds: "Cairn SIEM, and blocks on its own" },
  { tool: "Cairn SIEM", what: "Logs from every switch, router, firewall and server (by syslog through kd-infra-01), sign-ins from Latchkey ID, alerts from the rest", feeds: "The queues" },
  { tool: "Switchyard SOAR", what: "Playbooks: enrich an alert, close the known-good, isolate a computer on an analyst's word", feeds: "The queues, Helmsman Service Desk" },
  { tool: "Highmast Intel", what: "Known-bad addresses, domains and file hashes", feeds: "Cairn SIEM, Tidewall EDR" },
  { tool: "Soundings NMS", what: "SNMP, flow data and the mirrored ports' captures", feeds: "Cairn SIEM" },
  { tool: "Plumbline Scanner", what: "Weekly scans of every network, credentialed where it can sign in", feeds: "The vulnerability register" }
];
/* closed incidents this quarter, the SOC's own write-ups (a selection): when each was seen, contained and closed, minutes from the first sign */
export const INCIDENTS = [
  { id: "IR-2026-118", biz: "rivermark", sev: "High", title: "A production terminal beaconing to a known-bad address", seen: 6, contained: 31, closed: 1440,
    story: "Cairn SIEM matched the production firewall's log against Highmast Intel's list. The firewall's rule already blocked it; Tidewall EDR found the cause, a USB stick from a visiting engineer. Terminal rebuilt; USB ports locked on the floor.", tags: ["irProcess", "tools"] },
  { id: "IR-2026-121", biz: "pellgarrow", sev: "Medium", title: "A partner's account signed in from two countries in an hour", seen: 4, contained: 19, closed: 210,
    story: "Latchkey ID's impossible-travel rule. The second sign-in failed MFA. Password reset, sessions revoked; the phishing email found in three more mailboxes and pulled.", tags: ["irProcess", "iam"] },
  { id: "IR-2026-126", biz: "millbrook", sev: "High", title: "A till trying addresses outside the cardholder network", seen: 9, contained: 22, closed: 2880,
    story: "Soundings NMS's flow data showed a Ringwell POS till scanning. Isolated by Switchyard SOAR on the analyst's word; a remote-support tool left by a supplier. Removed from every till; the supplier's access reviewed (R-08).", tags: ["irProcess", "third"] },
  { id: "IR-2026-131", biz: "kedalion", sev: "Medium", title: "Logins tried on the edge router's SSH from the internet", seen: 2, contained: 2, closed: 45,
    story: "The edge router takes SSH only from Strongroom PAM's jump server (access-class 10 on its vty lines); every try was refused. Logged for the record; the addresses sent to Highmast Intel.", tags: ["alerting", "defense"] }
];
