# The Hephaestian Chaos

*Forged in Logic. Unleashed in Fury.*

A hands-on lab for the Cyber Warrior Program, for the Supplementary tile. It covers **Network+ (N10-009)**, **Security+ (V8)** and
**CySA+ (CS0-004)** in one made-up enterprise: Kedalion Industries, a contract electronics maker that owns its site and runs IT for
eight outside tenants across four buildings. Students learn it from the CIO's chair down to the cable.

Live at **https://rafikiscyent888.github.io/The-Hephaestian-Chaos-/**. The repository keeps its hyphens because GitHub needs them;
the site never shows them.

## What's here (slices 1 to 3)

- **The CIO's chair** (`hq.html#/`). The department as it runs today, read-only: the risk register, the vulnerability burn-down,
  service levels, changes waiting on the CIO, the people, the tenants, the costs, the lines in and the software.
- **Building 2** (`#/building/2`). Rivermark Communications and Kedalion's data centre in the MDF, drawn from the running network,
  from the providers down to the core switches, the twelve closets (IDFs) and the production floor. Each device opens its own page, with:
  - a read-only command line on the device itself;
  - its running configuration;
  - a 3D model, from photographs of the real kind of equipment, every port with a live link lit (the distribution switch's page also
    has the phone system and the wireless controller racked beside it).
- **Building 1** (`#/building/1`). Its MDF: Harrowgate Aerial Systems and Prairie Point Systems, each behind its own firewall, 45
  VLANs, two single-mode fibre runs to Building 2, and Corvus Orbital's satellite line as the backup way out (a 3D antenna and router).
  Each tenant's firewall can trace a packet, so a student sees its own data-centre network allowed and another tenant's dropped.
- **Building 1's closets** (`#/building/1/idf/01` to `12`). The same as Building 2's (switches, fibre runs, every port in use, the
  cameras, recorders and doors in 3D), with whose network each VLAN on a closet's trunk is, and each closet's own gear: the drone
  ground control stations and the roof's drone link antennas in 3D (IDF-03), Prairie Point's production line (IDF-08), the test bays
  reached only by the imaging servers (IDF-09).
- **Building 2's closets** (`#/idf/01` to `#/idf/12`). Each IDF's switches, its fibre runs back to the MDF, and every port in use: desks,
  phones, cameras, access points, printers, door controllers, and on the floor the line controllers and operator panels (a 3D
  controller and panel on each production closet's page, a 3D desk phone on the office closets with desk phones). Each closet's
  cameras, recorder and doors in 3D too, one at a time: the cameras, the video recorder, the door controller and its badge reader.
- **Security operations** (`#/soc`). The SOC's queues, its sources and some of its incidents. Building 4's cleared SOC is shown
  locked.
- **The vulnerability register** (`#/vulns`). 3,047 findings since the first full scan, each with a CVSS 3.1 vector and its score
  worked out by the specification's formula. It can be filtered by status, severity, building, kind of asset or words.

Buildings 3 and 4 come in later slices.

## Running it

It is a static site with no build step. Serve the folder over HTTP: the pages are ES modules, so opening them from disk won't work.

```
python3 -m http.server 8000
```

Then open http://localhost:8000/.

## Made with

- The network engine in `js/net/` is the E4 Mafia Network's (RafikiScyent888/The-E4-Mafia-Network, `main` at db1fa24). Changes
  made for this lab are marked "The Hephaestian Chaos".
- The 3D models in `assets/models/` are E4's, built from the owner's photographs.
- three.js (MIT, `assets/three/LICENSE`).
- The fonts are Atkinson Hyperlegible, IBM Plex Mono and Big Shoulders (SIL Open Font License, each with its licence in
  `assets/fonts/`).

## Checks

`bash verify/all.sh` runs everything. It needs Node, Playwright and Chromium, none of which are needed to run the site. See
`CLAUDE.md`.

---

Cyber Warrior Program — built by an instructor, for students, to make certification study more interactive. For educational
purposes only. Not affiliated with, endorsed by, or sponsored by CompTIA®. All trademarks belong to their respective owners.
Every company, person and product in the lab is made up, apart from real operating systems and free tools the exams name.
