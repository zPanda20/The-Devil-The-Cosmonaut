# Devil’s Grip — Neon Riot 1.0.0

Open preview.html locally: self-contained, offline positioning prototype with four pegs, adjacent-position inspection, reset, finish positions, lane/occupancy checks and coordinate download. Full cribbage rules are outside this preview.

## Geometry and artwork registration
246 holes: 120 scoring, two distinct score-zero starting slots and one score-121 finish for each player. Five runs of 24 alternate right/left/right/left/right. A is the upper row with magenta star pegs; B is the lower row with lime chevron pegs. Original board artwork is unmodified. The five selected runs end above the bottom suit artwork, with a clear margin from both skulls.

This is a Neon Riot registration of the serpentine_v1 score topology, using board-specific calibrated coordinates rather than substituting Glitch Runner pixel locations. It preserves IDs and score order. Canvas is 1672×941 including original transparent margins. Band centres: 183,274,390,506,622. Lane offsets ±16. Scoring x=370..1240 inclusive, step 870/23. Parking x=290,330; finish x=1300. The first run is lower in its decorative band to clear top-border graphics. Conservative per-band safe rectangles are recorded in JSON. Original master remains unchanged; do not use these registered coordinates for another board without calibration.

## Shared transform
Use layouts/serpentine-neon-riot-v1.0.0.json as the single source for holes, hits, peg placement and exports. xPixel=xNormalized×1672; yPixel=yNormalized×941. Put the original image and every overlay/sprite into ONE SVG with viewBox="0 0 1672 941", preserveAspectRatio="xMidYMid meet". Never crop transparent margins or independently stretch layers. Peg anchor=(0.5,0.5), footprint=28×28 source pixels. Place sprite at (xPixel−14,yPixel−14).

For a contain-fit container (cw,ch) at (left,top): s=min(cw/1672,ch/941), ox=left+(cw−1672s)/2, oy=top+(ch−941s)/2. Screen position=(ox+xNormalized×1672s,oy+yNormalized×941s). Invert those equations for pointer input; reject normalized coordinates outside [0,1]. SVG preview uses getScreenCTM().inverse(), including scroll and letterbox offsets. Diagnostic SVG embeds original board; transparent SVG uses the identical viewBox. PNGs use the same JSON values.

## Sprites and validation
Original pair retained. Sprites are separated left/right, cropped to alpha≥16 bounds to omit invisible edge noise, and centred on squares without repainting. All 246 possible 28×28 peg boxes are checked pairwise for overlap and against band safe rectangles. Full pixel footprints are checked for source alpha≥240. Each lane has every score exactly once and 24 scoring holes per band. Minimum centre separation=32 source pixels, minimum peg-box gap=4 pixels. Prevent two pegs occupying one hole. Zoom is required on small screens; at half scale a peg is only 14 CSS pixels. Larger accessible touch targets need a separate score selector or zoomed board to avoid ambiguous hits.

## Files
- layouts/: normalized registered coordinates, calibration and peg anchors.
- assets/: original board and pair; isolated magenta-star and lime-chevron sprites.
- previews/: diagnostic PNG/SVG, transparent SVG overlay, four-peg PNG and enlarged detail.
- preview.html: portable interactive integration example.
- boards.json: board registration.
- validation-v1.0.0.json: computed geometry checks.
- interaction-validation-v1.0.0.json: actual preview JavaScript checked with a DOM test double; does not assert browser rendering.
- manifest.json: SHA-256 checksums.
- src/build_neon.py: deterministic builder, Python + Pillow. Run directly from package; packaged assets are reused, Downloads paths are bootstrap fallbacks.
- src/check_neon.cjs: interaction checks, Node.js standard library only. Run after rebuilding.

This is digital scoring geometry, not a physical drilling specification. Versioning and hashes are provided; no repository commit or publication is implied.
