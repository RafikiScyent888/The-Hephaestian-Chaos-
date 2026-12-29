#!/bin/bash
# verify/all.sh: every check, run from the repository root (needs Node, Playwright and Chromium; not needed to run the site).
#   The engine and the lab's data: node --test tests/*.test.js (Building 2's network, the register, the command lines; each with plants).
#   The objective tags against the doc's saved copy (objectives.mjs, and its plants).
#   Every page and pane in verify/pages.txt (a pane is hq.html#/...): AAA on painted pixels as it opens, desk and phone (aaa-detail),
#   after pressing every button (aaa-click), with every link and button focused and hovered (aaa-focus); the program footer
#   (footcheck); nothing under a pinned layer (covers); no words hidden by the layout (overlap); nothing wider than a phone and no words
#   off the left edge (wide); nothing fetched from outside the site (outside); the lab driven as a student uses it (drive.mjs); and
#   every model in Kedalion's own gear drawn on its own (gear.mjs).
# One browser check at a time. Exits non-zero if anything fails.
cd "$(dirname "$0")/.." || exit 2
export CHROME="${CHROME:-/opt/pw-browsers/chromium}"
mapfile -t PS < verify/pages.txt; fail=0
out=$(node --test tests/*.test.js 2>&1); echo "$out" | grep "^# pass\|^# fail\|^not ok"; echo "$out" | grep -q "^# fail 0" || fail=1
out=$(node verify/objectives.mjs 2>&1); echo "$out" | tail -2; echo "$out" | grep -q "every tag is the doc's own wording" || fail=1
out=$(node verify/objectives.mjs --plant 2>&1); echo "$out" | tail -1; echo "$out" | grep -q "every plant caught" || fail=1
for P in index.html "${PS[@]}"; do
  out=$(node verify/aaa-detail.mjs . "$P" both 2>&1); echo "$out" | grep "^== \| x "; echo "$out" | grep -q "^== .*: [1-9][0-9]* of" && fail=1
  echo "$out" | grep -q "^== " || { echo "aaa-detail gave no result for $P"; fail=1; }
done
for P in index.html "${PS[@]}"; do
  out=$(node verify/aaa-click.mjs . "$P" 2>&1); echo "$out" | grep "^== \| x "; echo "$out" | grep -q "; [1-9][0-9]* failing\|errors:" && fail=1
done
for P in index.html "${PS[@]}"; do
  out=$(node verify/aaa-focus.mjs . "$P" 2>&1); echo "$out" | grep "^== \|:1 "; echo "$out" | grep -q "FOCUS FAILURES 0" || fail=1
done
out=$(node verify/footcheck.mjs . index.html "${PS[@]}"); echo "$out" | grep -v "^ok"; echo "$out" | grep -q "FOOTER FAILURES 0" || fail=1
out=$(node verify/covers.mjs . index.html "${PS[@]}"); echo "$out" | grep -v ": clear"; echo "$out" | grep -q "COVERED 0" || fail=1
out=$(node verify/overlap.mjs . index.html "${PS[@]}"); echo "$out" | grep -v ": clear"; echo "$out" | grep -q "HIDDEN BY LAYOUT 0" || fail=1
out=$(node verify/wide.mjs . index.html "${PS[@]}"); echo "$out" | grep -v "+0px"; echo "$out" | grep -q "+[1-9]\|LEFT OF THE WINDOW" && fail=1
out=$(node verify/outside.mjs . index.html "${PS[@]}"); echo "$out" | grep -v "^ok"; echo "$out" | grep -q "OUTSIDE FAILURES 0" || fail=1
out=$(node verify/drive.mjs 2>&1); echo "$out" | tail -4; echo "$out" | grep -q "^drive passed" || fail=1
out=$(node verify/gear.mjs 2>&1); echo "$out" | tail -4; echo "$out" | grep -q ": pass$" || fail=1
echo "ALL CHECKS: $([ $fail = 0 ] && echo PASS || echo FAIL)"; exit $fail
