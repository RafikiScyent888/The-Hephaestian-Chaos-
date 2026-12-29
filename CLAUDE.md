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
- `#/building/1`: Building 1's MDF (`b1.js`).
- `#/building/2`: Building 2 (`b2.js`).
- `#/device/<id>`: one device (`device.js`), the 41 closet switches among them (`i07s1` is IDF-07's switch 1), and Building 1's 15
  (`b1core1`, `fwhas`, `satkit`...) and its 34 closet switches (`b1i03s1` is Building 1's IDF-03 switch 1). A device's trail, nav mark and "Where" come from its own building (`x.building`, default 2).
- `#/idf/<NN>`: one of Building 2's closets, its switches and every port in use (`idf.js`).
- `#/building/1/idf/<NN>`: one of Building 1's closets (`b1idf.js`, using `idf.js`'s shared parts). A closet switch's "Where" and a
  finding's "Plugged into" lead to its own building's closet (`closetHref`).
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
- The distribution switch is the MSW-4800F (named with the owner, 28 December 2026).

### Slice 2: the twelve closets and the production floor (28 December 2026)

The owner: "Start slice 2 now". Read-only, like slice 1. Named with the owner that day, each searched: **MSW-4800F** (the distribution
switch, mostly fibre: 48 SFP+ and 4 copper) and **MSW-2900P** (48 PoE+ ports and 4 SFP+, layer 3: the switch that replaced the
MSW-1100s). `js/kd/b2idf.js` holds the closets' records (every switch and what's on each port); `b2net.js` types each switch's
configuration into the engine (`closetLines`), so every command line shows it.

The design choices made here (shown to the owner in the slice 2 preview; change any with the owner's word):
- IDF-01 to IDF-06 are the production floor, one per line (4 switches each, IDF-06 3): switch 1 has the line's 4 controllers (CTL-420),
  its operator panels (HMI-700), its 4 Linewright MES terminals (RVM-PC-0001 to 0024) and 4 access points; switch 2 its 20 cameras
  (two PTZ), its door controller and its NVR; the rest 30 floor-office desks (VLAN 40), no desk phones.
- IDF-07 to IDF-12 are the office block, 3 switches each: finance (VLAN 60, 60 desks), HR and executives (61 and 63, 40 and 30),
  Kedalion IT's own desks (62, 60, named KD-IT-PC-001 to 060), engineering (64, 90), customer care west and east (65, 100 each).
  Desk phones (KD-210, VLAN 70, voice VLAN on the desk's port, the computer behind the phone) for finance, HR, executives and IT
  only (190); the rest use softphones. Switch 3 holds the outdoor cameras (B2-CAM-121 to 213), 5 printers, the doors, NVR-7 and
  NVR-8, and 4 access points. 624 Rivermark computers are wired; the other 576 are laptops on the wireless or off the site.
- Every closet switch has its own fibre run (1000BASE-SX at both ends, OM3, 40 to 149 m) to the distribution switch (Te0/1 to 41).
- The five MSW-1100s still in service (the register's: switch 1 in IDF-07 to IDF-11) have 10/100 ports, no PoE (their desk phones
  have power adapters), and no port security, BPDU guard or DHCP snooping: the register's open "sw-edge" finding. Every MSW-2900P
  has port security (1 address, 3 with a phone, violation restrict) and BPDU guard on every port in use, and DHCP snooping on its
  desk and voice VLANs (uplink trusted). Every unused port is in VLAN 998 and shut. Telnet, SNMP and HTTP are off on all 41.
- Access points (AP-310) are in VLAN 10 and tunnel to the wireless controller (AC-5200) on the distribution switch's Gi0/4, so the
  wireless VLANs (31, 41, 80) never cross a closet trunk. The phone system (PX-3200) is on Gi0/3. The production firewall's two
  networks are on Gi0/1 and Gi0/2.
- The production firewall's rules: the floor (VLAN 30) reaches only the MES server (10.20.123.20, HTTPS) and kd-infra-01's time;
  the floor's wireless (31) only the MES server; the office reaches the controllers only from the MES server, on Modbus (TCP 502).
  Everything else from the floor is denied and logged.
- Badge readers (B2-RDR-01 to 36) are wired to their door controllers, not on the network: doors 1 to 8 have 3, the rest 2. Over
  OSDP, its secure channel on: the register's Wiegand findings on them are all closed, their fix "Readers moved to OSDP with secure
  channel" (this note and the closet page said Wiegand until 29 December 2026).
- MAC addresses are locally administered and made from the closet, switch and port.

The engine gained (each marked "The Hephaestian Chaos"; E4 behaves as before without a layout): per-switch port layouts (FastEthernet,
GigabitEthernet, TenGigabitEthernet), SFP+ slots and their rates, the voice VLAN, `show power inline`, devices plugged into a port
without a cable of their own (`attached`: link up, the MAC table, LLDP, PoE, port security, DHCP snooping's bindings), a ping
answered by such a device when the path to its VLAN works (a Windows desk computer doesn't answer), the port-security total, each
switch's own serial number, and a firewall rule's `log` kept as typed.

### Slice 3: Building 1's MDF (29 December 2026)

The owner: "keep building. Push through the night" (objectives read again that day, unchanged, 75 of 75 items:
`verify/objectives-2026-12-28.md` still holds). Read-only, like slices 1 and 2. `js/kd/b1net.js` builds it (imported by `b2net.js`, so
`makeB2Sim()` is the whole site, about 190 ms); `js/panes/b1.js` is its pane. Building 1's twelve closets are slice 4.

The design choices made here (change any with the owner's word):
- **Two tenants, each behind its own firewall.** Harrowgate Aerial Systems (the antenna half) has 10.10.96.0/19, VLANs 96 to 113;
  Prairie Point Systems (the satellite half) has 10.10.128.0/19, VLANs 128 to 145. Kedalion's own 9 VLANs in Building 1 (10
  management, 50 to 54 cameras and doors, 62 IT, 70 voice, 80 guest) are on the cores. 45 in all, as the owner's notes said.
  Each tenant's two switches (MSW-3900X, `hasw1`/`hasw2`, `ppsw1`/`ppsw2`) hold only its own VLANs and are its gateways, even VLANs
  led by switch 1 (HSRP), each with a routed link to its firewall (FW-2110, `fwhas`, `fwpps`), which has a routed link to each core.
  Prairie Point's four test bays (134 to 137) and its burn-in room (139) are layer 2 only: no gateway anywhere.
- **The tenants' rules.** In (OUTSIDE-IN, on both outsides): only Strongroom PAM (10.20.110.40) by SSH and the NMS (10.20.110.30) by
  ping reach the tenant's management network; everything else denied and logged. Out (INSIDE-OUT, on both insides): the tenant's own
  links' time and logs to kd-infra-01; from its own block only, its own data-centre network (Harrowgate 10.20.121.0/24, Prairie Point
  10.20.122.0/24) and the shared services (DNS 10.20.110.11 and .12, DHCP 10.20.110.15 through its switches' relay, time); then
  anything else in 10.0.0.0/8 denied and logged (the other half, every other tenant's servers, Building 2's networks, Kedalion's own);
  then the internet; any other source denied (no spoofing). First drafted with only the other half and the other data-centre networks
  denied, which let a Harrowgate desk reach Rivermark's finance network and Building 2's switches: found before going live.
- **The way out.** OSPF area 0 everywhere, the firewalls included. Each Building 1 core has a single-mode run (OS2, 1000BASE-LX at
  each end) to Building 2's core of its number on Gi0/26: north duct 380 m, south duct 415 m, 10.10.255.0/30 and .4/30. Building 1
  learns its default from Building 2 (O*E2) and goes out through Building 2's edge, translated onto Kedalion's block; Building 2's edge
  firewall routes 10.10.0.0/16 back, its edge router translates it, kd-infra-01 serves it time.
- **The satellite backup.** Corvus Orbital's OT-450 on the roof, its router in bypass mode, a BR-4200 edge router (`satedge`) holding
  the provider's shared address (100.79.208.14, from 100.64.0.0/10, RFC 6598) and translating, behind it a satellite firewall
  (`fwsat`) to both cores. Each core has a floating static default to `fwsat` at distance 250: in the table only when OSPF's default
  is gone, so only with both fibre runs down. Nothing gets in over it (the provider's address is shared): `fwsat` lets in only the
  edge router's time and logs.
- **The distribution switch** (MSW-4800F, `b1dist`, layer 2): Te0/43 to 46 the tenant switches (each trunk only its tenant's VLANs),
  Te0/47 and 48 the cores (Kedalion's VLANs); every other slot parked and shut, kept for the closets.
- Hostnames KD-B1-CORE1, -CORE2, -DIST, -HAS-SW1/2, -PPS-SW1/2, -FW-HAS, -FW-PPS, -FW-SAT, -SAT-EDGE. Every clock on kd-infra-01.
- Building 2's pane gained the two runs (its routed links and cable map) and a sentence on how Building 1 gets out.

The engine gained nothing for this slice. Its firewall's `packet-tracer` (already in E4) is suggested on each tenant firewall, so a
student can trace a desk to its own data-centre network (allowed) and to another tenant's (dropped).

The register's Building 1 camera count (140 cameras on 4 NVRs) is not the owner's 273 on 6: slice 4 reconciles them (below).

### Slice 4: Building 1's twelve closets (29 December 2026)

The owner: "keep building. Push through the night". Read-only, like the rest. `js/kd/b1idf.js` holds the closets' records; `b1net.js`
types each switch's configuration into the engine as `b2net.js` does Building 2's; `js/panes/b1idf.js` is a closet's page. Building 1's
pane gained a box for each half's closets in the diagram and a table of each half's closets (`#closets-harrowgate`,
`#closets-prairiepoint`).

What the register settles: 34 switches, B1-IDF-01-SW1 to B1-IDF-12-SW2 (three in IDF-01 to IDF-10, two in IDF-11 and IDF-12); switch 1
in IDF-01 to IDF-06 still an MSW-1100, with its sw-eos and sw-edge findings in remediation under CHG-1184, the other 28 MSW-2900Ps;
600 tenant computers, 18 printers, 10 door controllers and their 24 readers. **The cameras reconciled:** the owner's notes say 273 on 6
recorders; the register names the 140 cameras and 4 recorders that have had a finding (B1-CAM-001 to 140, B1-NVR-1 to 4, every
finding closed). The other 133 (B1-CAM-141 to 273, the perimeter's and the test range's) and the range's two recorders (B1-NVR-5 and
6) came later, on current firmware, and have none. No finding was added or changed.

The design choices made here (change any with the owner's word):
- IDF-01 to IDF-06 serve Harrowgate's half, IDF-07 to IDF-12 Prairie Point's, each closet a part of the business (its `serves`):
  Harrowgate's engineers and firmware benches, its programme office (where its controlled unclassified information is handled), flight
  operations facing the test range (IDF-03), the drone assembly line, stores and the facility security office, finance, HR and
  executives; Prairie Point's engineers, its production line (IDF-08), its four test bays and burn-in room (IDF-09), quality and
  shipping, offices (with Kedalion IT's 6 desks in Building 1, KD-IT-PC-061 to 066, on VLAN 62), finance, HR and executives.
- Every closet switch has its own fibre run (OM3, 1000BASE-SX at both ends) to the distribution switch's Te0/1 to 34, managed on
  Kedalion's VLAN 10 (10.10.10.11 to .44, its only address). A closet's trunk carries the tenant's VLANs it serves and Kedalion's
  (10, its camera VLANs, 52 for the doors, 70 for the phones), never the other tenant's; native VLAN 999.
- Spanning tree as Building 2's: each tenant's own switches are the roots for its VLANs (even VLANs switch 1, odd switch 2), the cores
  for Kedalion's (even core 1, odd core 2); every closet's root port is its uplink.
- Cameras: 140 inside the two halves (VLAN 50 Harrowgate's, 53 Prairie Point's), 83 outside on the car parks and the fence line (51), 50 over
  the drone test range (54), each powered by its switch: 116 domes, 34 PTZ, 87 bullets, 36 turrets. The recorders: B1-NVR-1 in IDF-01,
  NVR-2 in IDF-04, NVR-3 in IDF-07, NVR-4 in IDF-10, NVR-5 and NVR-6 (the range's) in IDF-03. The camera VLANs are Kedalion's: the
  tenants can't reach them.
- Desk phones (KD-210, voice VLAN 70) where the business needs them: Harrowgate's programme office, finance, HR and executives; Prairie
  Point's finance, HR and executives; Kedalion IT's desks (164 in all). The rest use softphones.
- 48 access points (AP-310) on VLAN 10, tunnelled to Building 1's own wireless controller (AC-5200, KD-B1-WLC, 10.10.10.60) on the
  distribution switch's Gi0/1, a trunk carrying the wireless VLANs (Harrowgate's 98 and 105, Prairie Point's 130 and 133, guest 80) to
  the switches that gateway them, so no wireless VLAN crosses a closet trunk.
- IDF-03: Harrowgate's two GCS-910 ground control stations and two GCS-400 field stations on VLAN 101; the GCS-910s' RF ports cabled by
  coax up the riser to the roof's drone link antennas (DLA-480, DLA-250), which are not on the network; the range's weather station and
  two range-safety displays on VLAN 103.
- IDF-08: Prairie Point's line: 8 controllers (CTL-420), 4 panels (HMI-700) and 24 Linewright MES terminals on VLAN 132. Unlike
  Rivermark's floor, it has no firewall of its own: Prairie Point's switches gateway it, behind Prairie Point's firewall.
- IDF-09: 24 AI servers under test in four bays and the burn-in room (VLANs 134 to 137, 139, layer 2 only), their 24 management
  controllers (BMCs) on VLAN 138, which has a gateway, and two imaging servers (RK-2650) each on a trunk: untagged on VLAN 140, tagged
  into every bay, handing out addresses and operating systems (PXE). A server under test answers a ping in its bay; nothing outside it
  can reach the bay.
- The six MSW-1100s as Building 2's five: 10/100, no power over their ports (phones on adapters), no port security, BPDU guard or DHCP
  snooping. Every MSW-2900P has port security on every access port in use (1 address, 3 with a phone), BPDU guard on every port in use
  (the imaging servers' trunks included) and DHCP snooping, uplink trusted. Telnet, SNMP and HTTP off on all 34.
- MAC addresses are locally administered (`0a..`), made from the kind, closet, switch and port.
- The closet's page: the switches (with the MSW-1100s, their change and their findings), "Kedalion's switches, the tenant's networks"
  (every VLAN on its switches, whose it is and its gateway), the closet's own section (IDF-03's flight operations, with the station and
  both antennas in 3D, one view, `#m3d4`, `window.__m3d4`; IDF-08's line; IDF-09's bays), the desk phone (where there are phones),
  every port in use, and the cameras, recorders and doors (Building 2's section, Building 1's words).

### 3D models

- `js/kd/view3d.js` draws E4's models (`assets/models/`) with three.js (`assets/three`, MIT).
  - The layer 3 switch has its SFP+ cords in aqua. Also drawn: the firewall, the business router and the rack server.
  - A lit port has a live link: a cable up, or a device plugged in (`attached`). The viewer's `ports()` and `lit()` give the checks
    every port the model has and the ones lit.
- `assets/models/kd-gear.js`: Kedalion's own gear, from the owner's photographs of 29 December 2026 (kept in the private repo's
  `hephaestian-chaos/photos/`), built with E4's parts. Where a photograph and the lab differ, the lab wins (as E4's models did):
  - MSW-1100 (`oldAccessSwitch`): the photo's beige chassis, its four lights, the DB9 console, the jacks in blocks of eight. The photo
    has 24 ports and a second console port; the lab's has 48 (Fa0/1 to 48) and two SFP slots (Gi0/1, Gi0/2) where that port was.
  - MSW-2900P (`poeSwitch`): as photographed (48 ports in four blocks of twelve, four SFP+ slots, USB and RJ45 console), the print
    the lab's (the photo's is garbled).
  - MSW-4800F (`fibreSwitch`): the photo's charcoal chassis, lights, MGMT and console. The photo has 24 SFP+ cages and 4 QSFP28; the
    lab's has 48 SFP+ (Te0/1 to 48) and 4 copper ports (Gi0/1 to 4) in the photo's printed box.
  - CTL-420 (`lineController`): the photo's CPU module on its DIN rail (mode switch, lights, Ethernet, USB-C under its flap) and its
    three input and output modules. The photo says CPU-200 and PROFINET; this says CTL-420 and Modbus TCP, the protocol the production
    firewall lets the MES server use.
  - HMI-700 (`operatorPanel`): the photo's housing, clips and controls. The photo's screen shows tanks and a mixer; this one shows
    Rivermark's line building telecommunications boards, station by station, at the lab's "now".
  - Brand names and logos are left off; serial numbers and MAC addresses are covered. A production closet's page shows a controller
    and a panel side by side (`lineKit`).
- From the owner's second photographs, the same day (also in the private repo):
  - PX-3200 (`phoneSystem`): the photo's 1U appliance: lights, the two-line display, USB, the DB9 console, WAN, LAN and OPT, four FXO
    ports over a red strip and four FXS over a green one, each group under its printed bracket. The photo reads PX-2200; this one
    PX-3200, its display the lab's (B2-PX3200, its address, the phones registered). The photo's FXO and FXS ports look like network
    jacks; here they are RJ11, the analogue phone jack. Nothing is plugged into them.
  - AC-5200 (`wirelessController`): as photographed (six lights, the three-line display and its buttons, the RJ45 console, USB 3,
    RESET, LAN 1 to 8, four SFP+ slots). The photo heads the slots "SFP+ 1-4" over the numbers 9 to 12; here they are 9 to 12
    throughout. Its display: KD-B2-WLC, the access points tunnelled to it, the clients at 10:42, its address.
  - The distribution switch's page shows both racked one over the other (`voiceWireless`), each on its LAN 1 to the switch's Gi0/3
    and Gi0/4, those the only ports lit; the controller's cord jogs to the blank stretch of the phone system's front so neither hides
    the other's ports.
  - KD-210 (`deskPhone`): as photographed (the handset in its cradle on a coiled cord, the screen, four line keys and lights, four soft
    keys, the keypad, the arrow keys round OK, MUTE, HEADSET, TRANSFER, HOLD, VOLUME, the stand). Its screen is the lab's phone: its
    extension, its name, its address, the lab's "now". The back isn't in the photo: LAN, PC, the handset's jack and a 5 V jack, either
    side of the stand so all four show. An office closet with desk phones (IDF-07 to IDF-09) shows its first phone on a switch that
    powers it, its LAN and PC ports lit, with how the voice VLAN carries it and the computer behind it.
  - LB-4100 (`loadBalancer`): as photographed (APPLICATION DELIVERY CONTROLLER / LOAD BALANCER, its lights, display and four buttons,
    MGMT and CONSOLE, USB 3, RESET, the vent band, LAN/WAN 1 to 8, the 10G SFP+ slots 9 to 12 marked UPLINK 1-4); the photo's
    display reads LB-4190, this one LB-4100. Built and kept for the web tier: nothing in the lab shows it yet.
- `assets/models/kd-security.js`: the closets' cameras, recorders and doors, from the owner's third photographs (29 December 2026,
  also in the private repo), built with E4's parts and kd-gear.js's helpers:
  - IPC-6200B (`bulletCamera`), IPC-6400T (`turretCamera`), IPC-6800P (`ptzCamera`): as photographed (the bullet's sun hood and arm,
    the turret's ball in its cradle, the PTZ's wall arm, body, head and bubble), each with its pigtail ending in a white waterproof
    coupler that takes the patch cord (`port:LAN`). No light on a camera: a lit port means nothing here; what's cabled does.
  - NVR-6432 (`videoRecorder`): the photo's 2U front (nine bays behind a perforated door, open on its hinge, the lights, USB, a
    display that reads the recorder's own name) and back (16 PoE camera ports, LAN 1 and 2, HDMI, VGA, audio, alarm terminals, USB,
    eSATA, two fans, two power supplies). The photo reads NVR-N22; this one NVR-6432. Only LAN 1 is cabled and lit: the lab's
    cameras are on the closets' switches, which power them, so the recorder's own PoE ports are empty.
  - SA-2400 (`videoStorage`): the photo's 4U, 24 bays, a control strip with its unit number, MGMT, two SFP+ data ports, two power
    supplies. The photo reads SA-8400; this one SA-2400. Built and kept for the video system (Overlook VMS): nothing shows it yet.
  - AXR-8 (`doorController`): the photo's cabinet, its door open, the board (four reader terminals, four lock relays, eight inputs,
    power, the network jack), the battery and the power supply's board. The photo reads AXR-6; this one AXR-8. Each reader terminal
    takes either kind of reader (+12V, GND, A/D0, B/D1, LED, BZR); the lab's readers are on OSDP (the register's closed Wiegand
    findings' fix), so four of its six are wired. A reader's light on the board is lit when a reader is wired to it.
  - PR-300 (`badgeReader`): as photographed, plus a keypad: the lab's reader takes a badge and a PIN (the photo's has no keypad).
    `doorKit` stands one beside its controller, cabled to the side knockout; the other readers' cables leave by the top.
  - The ceiling dome is E4's (`ceilingDome`, IPC-6300D here), its cable's flag the camera's own name (`o.flag`, marked "The
    Hephaestian Chaos"); it is seen from below the ceiling, and its close-up looks at the coupler above the tile.
  - The older PTZ-680s have no model: there is no photograph of one. A closet's page says so.
  - Each closet's page has "Cameras, the recorder and the doors" (`#security`): the counts and the doors in words, then one viewer
    (`#m3d3`, `window.__m3d3`) with a button for each kind the closet has (the first of each: production closets a PTZ camera, a
    dome, the recorder, the door; the office closets a bullet, a turret, the recorder on IDF-07 and IDF-08 only, the door). The one
    shown is marked three ways (filled, a yellow edge and "Showing:"). Beside it, what it is, its switch and port, its VLAN and address,
    its PoE class, and what each of its ports has; B2-NVR-1 and B2-NVR-2 are named the two oldest, retired by CHG-1191.
  - The viewer gained `swap` (another model in the same view, the old one's buffers freed), `model()`, `plugged()` (the ports with a
    plug in them, or wires a model marks) and `roles()` (every light with a role, on or off); a model may set its own views
    (`userData.views`, a direction or `{dir, at, dist}`), and a tall model backs off until it fits.
- `assets/models/kd-b1.js`: Building 1's gear, from the owner's photographs of 29 December 2026 (also in the private repo).
  Since slice 3 the OT-450 (`#/device/satkit`, its coax cabled; it has no lights) and its router (`#/device/corvus`, DISH and LAN 1 cabled,
  LAN 1 lit) are on their pages; since slice 4 the GCS-910, DLA-480 and DLA-250 on Building 1's IDF-03; the OT-200 and WX-800 aren't
  placed yet (`verify/gear.mjs` draws each):
  - OT-200 and OT-450 (`satelliteKit`): Corvus Orbital's white flat-panel antennas, CORVUS ORBITAL and the model on the face, the
    cable out of a gland at the foot (`port:CABLE`); the OT-200 on its folding tripod and tilt knob, the OT-450 larger on a tilt
    bracket, pedestal and base plate. The photo prints OT-100 on the smaller one; this one OT-200.
  - Their router (`satelliteRouter`): the black box in its rubber corners, its lights down the left of the front, and on its right
    side the dish's coax (DISH), LAN 1 to 4, USB and the power inlet, as photographed. The photo's model line is unreadable and the
    router has no name in the lab: it prints CORVUS ORBITAL and SATELLITE ROUTER only (a name, if wanted, is chosen with the owner).
  - DLA-250 and DLA-480 (`droneLinkAntenna`): Harrowgate's sealed panel antennas; the DLA-250 on a pole by two U-bolts and a swivel
    plate, ANT 1 and ANT 2 under it on their coax leads; the DLA-480 taller, on a tilt head on a tripod, its two ports on its right
    side. As photographed (the DLA-480's line under its name is unreadable: this one reads HIGH-GAIN DRONE LINK ANTENNA).
  - GCS-910 (`groundControlStation`): the open rugged case, two whip antennas on the lid, the screen (Harrowgate's Tetherline mission
    view at the lab's "now"), the two joysticks, keyboard, trackpad, status display, switches and knobs, the handle and latches. The
    photo shows no ports; the lab's are on its right side: ETH 1 (the network), ETH 2, USB, RF (the roof's drone link antenna; the
    LINK light is lit while it is cabled) and DC IN.
  - WX-800 (`cellRouter`): Wexford Wireless's finned 5G router on its flanges, as photographed: four antennas, the signal column,
    PWR, SYS, SIM 1, SIM 2, NET, WLAN and VPN, the SIM tray's cover, CONSOLE, RESET, WAN/LAN 1, LAN 2 to 4, the 9-36VDC terminal
    and the earth screw (the photo's line under its name is unreadable: this one reads INDUSTRIAL 5G ROUTER).
  - Each model's close-up of its ports is worked out from its own parts (`closeUp`, the viewer's `{dir, at, dist}`).
- Photographs still needed: the MDF racks and IDF cabinets, the UPS and PDUs, and the console server (slice 1); an older PTZ camera
  (the PTZ-680). Building 1's photographs came on 29 December 2026: their models are above, for Building 1.

## The engine (`js/net/`)

Copied from E4 (`main` at db1fa24). Changes for this lab are marked "The Hephaestian Chaos":
- the firewall keeps time from a server (`ntp server A.B.C.D [source IF]`, `show ntp`);
- the Linux server's dates come from the network (`net.date`, `net.setupAt`);
- `date` is a command;
- the path for a service is judged by its protocol and port;
- `sw.uptimeFixed` holds a device's uptime against the sync;
- `show interfaces status` cuts a port's name at 18 characters and leaves a space before the status, as a switch prints it. E4's
  column was 19 with no space, so a name of 19 or more ran into the status. E4's own names are all shorter: its whole unit suite gives
  the same results with this change.

Without those settings the engine behaves exactly as E4's.

## Checks

`bash verify/all.sh` runs every check. It needs Node, Playwright and Chromium, and runs one browser check at a time. Each check was
shown to fail on a planted fault first.

- `node --test tests/*.test.js` (166 tests)
  - Building 1's closets (`tests/b1idf.test.js`): 15 rules asked of the running switches (every line taken; the register's 34 switches
    and their models; every uplink a trunk on fibre at 1 Gb/s at both ends; each trunk only its closet's VLANs, never the other
    tenant's; a closet switch's one address on VLAN 10; the old switches' open finding and the new ones' port security and BPDU guard;
    every register asset on the port the switch says, its status in its own column, the 24 readers on the doors; every port in use
    connected; PoE classes and budgets; phones on the voice VLAN; spanning tree's roots and root ports; DHCP snooping; pings; the test
    bays reached only by the imaging servers' trunks; the counts); 22 plants.
  - Building 1 (`tests/b1net.test.js`): 12 rules asked of the running devices (every line taken; the 45 VLANs each only where it
    belongs; the trunks; each pair leading its half, no gateway on the five layer 2 networks; OSPF neighbours, Building 2's cores
    included; the routes; the fibre runs single-mode and LX; the tenants' firewalls by `packet-tracer`, both outsides, a spoofed
    source, Building 2's networks and the shared services; every clock; the way out through Building 2, then the satellite translated onto its shared address only with both runs cut;
    nothing in over the satellite; SSH only, the satellite edge router only from PAM); 23 plants.
  - Building 2's network: 11 rules, 12 plants.
  - The closets (`tests/b2idf.test.js`): 14 rules asked of the running switches (the register's 41 switches and their models, every
    uplink up at 1 Gb/s, each trunk's VLANs, production VLANs only where they belong, the old switches' open finding and the new
    ones' port security and BPDU guard, every register asset on the port the switch says, PoE classes and budgets, phones on the
    voice VLAN, spanning tree's roots, DHCP snooping, pings, the production firewall's rules, the counts); 20 plants.
  - The register: CVSS against published scores, Roundup's floating-point cases, its rules, 15 plants.
  - The command lines: every suggested command answers on its device (a few are meant to be refused, such as `show power inline`
    on an MSW-1100, and must be), and every change is refused with the device left byte for byte as it was; 6 plants.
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
  - the closets: the diagram's two closet boxes, the closets' table, a closet's switches and ports, a closet switch's command line,
    power, an MSW-1100 refusing `show power inline`, a finding linked to its switch;
  - the models: the MSW-2900P, MSW-1100 and MSW-4800F each have their own ports, and the ports lit are exactly the live ones (cables up
    and devices plugged in); a production closet's controller and panel draw, their Ethernet ports lit, the line's gear listed by port;
    beside the distribution switch, the phone system and the wireless controller draw with their own ports, only their uplinks lit, their
    words naming each, its port and what it serves, and their own Turn buttons turning them; IDF-07's desk phone draws with its four
    ports, LAN and PC lit, its words on the voice VLAN; no desk phone on IDF-10 (softphones) or a production closet.
  - the closets' cameras, recorder and doors: IDF-01's four buttons, each model swapped into the one view with its own ports, what's
    cabled exactly what the page says (the camera's LAN; the recorder's LAN 1, lit, with 16 PoE ports and LAN 2 empty; the door
    controller's network port and a reader terminal for each reader listed, its reader lights matching), the words (the camera's PoE
    class, B2-NVR-1 and CHG-1191, OSDP), Turn right turning it; IDF-07's bullet and turret, B2-NVR-7 with no retirement, the PTZ-680s
    said to have no model; no recorder offered on IDF-09.
  - Between panes the drive clears the model handles (`window.__m3d`, `__m3d2`, `__m3d3`, `__m3d4`), since a change of hash keeps the document.
  - Building 1: the diagram opens every device, the VLAN table marks the five layer 2 networks, both tenants' rules shown as their
    firewalls hold them, Enter on a firewall's box opens it with Building 1 in the trail and its "Where", its packet-tracer suggestions
    allow its own data-centre network and drop another tenant's, core 1's four OSPF neighbours and its floating static, the satellite
    kit's and router's models with exactly their ports, lights and cables, Building 2's cable map with only the two runs of Building 1's,
    the chair's tile.
  - Building 1's closets: the diagram's two closet boxes go to each half's list, every closet in it opens its page (Building 1 in the
    trail and the nav), every port on three closet pages shown connected, IDF-04's MSW-1100 with its change and findings, IDF-03's
    station and both antennas swapped into the one view with exactly their ports cabled (the station's ETH 1 lit, its LINK on), IDF-08's
    line, IDF-09's bays, a closet switch's "Where" and trail, and a finding's "Plugged into" leading to Building 1's closet;
  - every label in both buildings' diagrams inside its own box with 6px to spare, Easier reading off and on (measured once the fonts
    have loaded); every port in use on IDF-01's page shown Connected.
  - 46 plants (seven for Building 1's closets: the route gone, the diagram's closet boxes dead, a switch's "Where" pointing at Building
    2, the antennas' swap dead, the station's antenna lead gone, IDF-09's bays gone, a finding's "Plugged into" gone; three for the fixes below: Building 1's middle column and Building 2's closet boxes put back to their old widths, and
    the engine's old 19-character name column; nine for Building 1: its route gone, its diagram's boxes dead, a device's trail saying Building 2, its nav mark, a tenant's
    rules not shown, the satellite kit's model gone, its router dark, Building 1's cables in Building 2's map, a device's building
    always 2; five for the closets' security gear: the section gone, the picker's swap dead, the recorder's wrong LAN lit, a reader
    left off the controller, the PTZ camera uncabled); before them 22, each changing one served file (eight for the models: plugged-in ports unlit, a model missing, a port lit off by one, a
    production closet's model gone, the rack pair gone, the phone system's wrong port lit, the pair's buttons dead, the phone's PC port
    unlit); also, on every pane and the not-found ones, no link in running text set against
    punctuation.
- `node verify/gear.mjs [--plants | --list]`: every model in kd-gear.js, kd-security.js and kd-b1.js drawn on its own (32 cases, the
  LB-4100, the SA-2400 and Building 1's among them, which no page shows): each draws, carries its device name, has exactly its ports, lights only what is live, has a
  cord or wires in exactly the ports it should, and its lights with a role on or off as the device shows them; no page errors, nothing
  from outside; and its view and its close-up of the ports not empty (E4's layer 3 switch is a case too, its views the viewer's own).
  12 plants (Building 1's: the station's LINK lit without its antenna cable, a signal bar too many, the dish's coax unmarked, the
  satellite kit's port gone, a close-up pointed at nothing; and a model that throws,
  the storage lit with nothing live, a PoE port short, a reader light lit with no reader,
  a reader's wires unmarked, the load balancer gone, and an array's own .at method taken for a point to look at, which blanked
  every E4 model while this was built: the drive caught it on core 1).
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
- slice 2: a link one space from its words (the production lines' "Line 2 IDF-02") had its ring over the space, which is part of
  the words' text box (1.21:1). Such a label and its link sit in a flex row with a gap (`ul.lines li`, `dd.lk`): there, and in the
  same pattern on a finding's "Plugged into" and a closet switch's "Where"; a link that ended a sentence on a closet's page is its
  own `p.cta`. Building 2's focusable listing of the production firewall's rules had a paragraph flush under it, touched by its ring
  (1.16:1): whatever follows a `pre.cfg` starts 14px below it.
- slice 3: with Easier reading on, the diagram's labels take its wider letter and word spacing, and the satellite edge router's
  address ran onto its box's edge (1.10:1, found by the press sweep). Building 1's middle column is 264 wide (was 240), and Building 2's
  closet boxes 340 (were 330, a pixel short of their padding), centred where they were so no line moves.
- slice 3, live since slice 2: a door controller's port name ("DOOR B2-DOOR-01 (RDR-01 TO 03)") ran into its status in `show interfaces
  status` ("(RDconnected"), so Building 2's closet pages showed all 14 door controllers "not seen". The closets' unit test had read the
  row with `connected\s+52`, which matches inside the run-together text: it now reads the status in its own column (shown failing on the
  old engine first), and the drive checks IDF-01's page.

The local server used while building was `python3 -m http.server` on 127.0.0.1. The checks serve the repository themselves.
