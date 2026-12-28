# The Hephaestian Chaos — project context

Read this with `/root/.claude/CLAUDE.md`, which sets the rules and wins over this file. Those rules are:
- push to GitHub after each verified change;
- AAA contrast, measured on painted pixels;
- the royal palette;
- the program footer;
- Easier reading everywhere;
- names chosen with the owner, never alone.

The full plan, every name chosen and the twenty settled questions are on the owner's plan page:
https://claude.ai/artifact/5JYRP2VHwYqWtKmwmqqwtB. A copy is in the private repo's `hephaestian-chaos/`.

## What this is

A static site (no build step; GitHub Pages serves `main`).

- `index.html`: the landing page with the crest.
- `about.html`: the creed and the identity.
- `hq.html`: the lab, a one-page app routed by the address's hash.
- Objectives: Network+ (V9), Security+ (V8) and CySA+ (V4), from the owner's doc.
  - Security+ is V8 here only. The owner, 22 December 2026: every other Security+ site stays on V7.
  - Saved copy: `verify/objectives-2026-12-28.md`, read 28 December 2026. It hasn't changed since the 24 December copy, which the
    owner confirmed on 26 December 2026: "Yes, these are current".
- The site never shows the repository's hyphens. Every title, heading, link and tile reads "The Hephaestian Chaos".

### Routes in `js/app.js`

- `#/`: the CIO's chair (`js/panes/cio.js`).
- `#/building/2`: Building 2 (`b2.js`).
- `#/device/<id>`: one device (`device.js`).
- `#/soc`: security operations (`soc.js`).
- `#/vulns`: the register, with filters `?status=&sev=&b=&cls=&q=&n=` (`vulns.js`).
- `#/vulns/<id>`: one finding.
- A plain `#name` scrolls to a section within the pane.
- A new pane focuses its `h1#pane-title`. The filters keep the focus where the student is typing.

### Data

- `js/kd/data.js`
  - The company, people, businesses, buildings, providers and software, each name chosen with the owner.
  - The objective tags (`TAGS`), in the doc's own words.
  - The risks, service levels, changes, costs (each with its source and the date it was read), the SOC's queues and sources, and the
    incidents.
- `js/kd/vulns.js`
  - The register: 25 kinds of finding, each with its CWE and CVSS 3.1 vector.
  - Scores are worked out by `cvss31` (FIRST's specification, Roundup in whole numbers), never typed in.
  - Made from fixed seeds, so it is the same every visit: 3,047 findings in all; 153 open (139 High, 14 Medium); 73 past their fix-by
    date; 40 risk accepted (the production floor's controllers and panels); 2,854 closed.
  - Fix-by dates follow the policy: Critical 15 days, High 30, Medium 90, Low 180.
  - The open findings match the risk register's numbers:
    - R-01: 14 MSW-1100 switches, each with sw-eos and sw-edge in remediation;
    - R-03: 41 cameras not yet on Overlook VMS;
    - R-07: 6 admin accounts outside Strongroom PAM;
    - plus the two oldest NVRs (CHG-1191).
- `js/kd/b2net.js`
  - Building 2's network, built by typing every device's commands into E4's engine.
  - `CONFIG_ERRORS` must stay empty.
  - `viewSession` and `viewLinux` are the read-only command lines. Every change is refused before it runs: configuration, write,
    reload and clear on the network devices; editors, deletes, restarts, sets, `>` and `tee` on the server.
  - Every clock is on NTP from kd-infra-01, the firewalls included.
  - Uptimes date from the 15 November 2026 maintenance window. The lab's "now" is Monday 28 December 2026, 10:42 UTC.

### The design choices made in slice 1

Shown to the owner in the preview and kept (the owner, 28 December 2026: "Keep the choices"). Change any with the owner's word.

- VLANs: core 1 is the gateway for the even VLANs and core 2 for the odd ones, each the other's standby. Production (VLANs 30 and 31)
  is gatewayed by the production firewall and never reaches the cores. Guest is VLAN 80.
- The way out: the edge router (BR-4200) in front of the edge firewall (FW-2110). Both providers are on BGP, announcing the
  documentation /24, with Crosswater preferred. Halloway's modem is bridged.
- The data centre sits on 10.20.110 to 127.
  - kd-infra-01 gives time and takes the logs.
  - Strongroom PAM is at 10.20.110.40.
  - SSH to the edge router only from the management networks.
- The IDFs and the production floor are drawn dashed, for the next slice.
- The distribution switch will need more fibre ports. A new model name is to be chosen with the owner.

### 3D models

- `js/kd/view3d.js` draws E4's models (`assets/models/`) with three.js (`assets/three`, MIT).
  - The layer 3 switch has its SFP+ cords in aqua. Also drawn: the firewall, the business router and the rack server.
  - A lit port has a live link.
- Photographs still needed for this slice: the MDF racks and IDF cabinets, the UPS and PDUs, and the console server. E4's models
  stand in until then.

## The engine (`js/net/`)

Copied from E4 (`main` at db1fa24). Changes for this lab are marked "The Hephaestian Chaos":
- the firewall keeps time from a server (`ntp server A.B.C.D [source IF]`, `show ntp`);
- the Linux server's dates come from the network (`net.date`, `net.setupAt`);
- `date` is a command;
- the path for a service is judged by its protocol and port;
- `sw.uptimeFixed` holds a device's uptime against the sync.

Without those settings the engine behaves exactly as E4's.

## Checks

`bash verify/all.sh` runs every check. It needs Node, Playwright and Chromium, and runs one browser check at a time. Each check was
shown to fail on a planted fault first.

- `node --test tests/*.test.js` (58 tests)
  - Building 2's network: 11 rules, 12 plants.
  - The register: CVSS against published scores, Roundup's floating-point cases, its rules, 15 plants.
  - The command lines: every suggested command answers on its device, and every change is refused with the device left byte for
    byte as it was; 5 plants.
  - Run `tests/*.test.js`, never `node --test tests/`.
- `node verify/objectives.mjs [--plant]`: every tag is an exam, domain and item exactly as the saved doc copy writes them; 7 plants.
- `node verify/drive.mjs [--plants | --plant=NAME]` drives the lab in a browser:
  - every pane, its heading, title and footer;
  - the nav marks where you are;
  - the command line answers, refuses a change, remembers (up arrow), and its suggestions run;
  - the running configuration;
  - the 3D model draws and turns;
  - the register's filters, search, Clear, Show more, a finding's page, Back;
  - Tab to a device in the diagram, Enter opens it, its heading is focused;
  - Easier reading kept across panes and reloads.
  - 10 plants, each changing one served file; also, on every pane and the not-found ones, no link in running text set against
    punctuation.
- The program's page checkers, the same as the sim repos'. They were changed here to keep a pane's `#` in the address (the sim repos
  encode it):
  - `aaa-detail.mjs`: AAA as each page opens, desk and phone. It also measures text on an SVG path (the crest's motto) glyph by glyph:
    the range's one box is the whole arc, which took in the orange ring it curves round. Calibrated: a faint motto is caught, and a
    motto moved onto the ring is caught.
  - `aaa-click.mjs`: AAA after every press. It also goes back to the pane being swept when a press changes the address, and leaves pane
    links alone, since each pane is swept on its own.
  - `aaa-focus.mjs`: AAA with every link and button focused (Tab, up to 120 stops) and hovered (60). Here it names a stop by its words
    and where it sits: it stopped at the first repeated name, so on every pane it ended after 8 stops, at the second "The CIO's chair".
  - `footcheck.mjs`, `covers.mjs`, `overlap.mjs`, `wide.mjs`, `outside.mjs`.
  - Calibrated on the lab's own panes:
    - footcheck's four plants are caught on `#/soc`;
    - overlap catches a block laid over the chair's opening paragraph (desk and phone) and lines cut off by a clipping box on `#/soc`.
      Its built-in plants don't land on these panes: the SOC pane has no buttons, and the first list item is in the nav.

Faults found by the checks and fixed before going live:
- `dl.facts dt` was 6.97:1 (the steel lightened to #b4bdc6);
- the burn-down's "153 open today" label sat on the chart's line (now on its own panel);
- with Easier reading on, the second provider's line touched its pill's edge (the pills are wider);
- the chair's heading showed `&rsquo;` as text;
- the production firewall's clock suggestion had no explanation;
- the focus ring on the link above a pane's heading ran into the heading (1.21:1) and the separator beside it: the ring now hugs the
  link, the heading has room below it, and each separator is its own spaced box;
- the ring on a focused scrolling table (Building 2's VLANs and devices) touched the heading above: it sits inside the table now, and
  the table's caption sits in from the edge as the cells do (inside, the ring had touched the caption, 1.18:1);
- on each device, the ring round a focused suggestion button ran under the second line of its explanation, set inline beside it: each
  suggestion is now the button and its explanation in two columns (one above the other on a phone);
- the ring on a link at the end of a sentence touched the full stop against it, and the space before it (part of the sentence's text
  box): a call to action is its own line (`p.cta`), with no stop. A link in running text has its ring hugging it, and is never set
  against punctuation: `verify/drive.mjs` checks every pane, with a plant (`link-against-stop`).
  A filled focus style (dark on yellow) was tried first and dropped: its edges blend with the panel where a link's box falls on a
  fractional pixel, which the checker reads as ground.

The local server used while building was `python3 -m http.server` on 127.0.0.1. The checks serve the repository themselves.
