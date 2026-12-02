# Devil’s Grip — Serpentine 1.0.0

Open preview.html locally. It is self-contained, offline, and supports all four pegs, adjacent-position inspection, starting slots, finish positions, occupancy checks and coordinate download. This is a positioning prototype; scoring rules and turn management belong to the application.

## Geometry
246 holes: each player has 120 scoring holes, two distinct score-zero parking slots, and one score-121 finish. Five horizontal runs of 24 alternate right/left/right/left/right. Stable IDs distinguish parking slots. Lane A is the upper row in each band; B is lower. Connectors between bands communicate sequence only, without extra scoring holes. Colour and symbols identify players; neither implies movement direction.

Reference canvas: 1774 × 887 including transparent margins. Band centres at y = 256, 354, 451, 549, 646 pixels. Lane centres at ±17 pixels. Scoring x = 320 through 1480 inclusive, step 1160/23. Parking x = 230,280; finish x = 1540. Calibration safe rectangles are recorded in JSON. These are conservative visual registrations against the supplied board, not a physical drill specification. Other board artwork needs its own registration before sharing geometry.

## Shared image / overlay / peg / interaction transform
Use the exported JSON for every position. xPixel = xNormalized × 1774, yPixel = yNormalized × 887. Put the board image, holes, interaction shapes and pegs inside ONE SVG with viewBox="0 0 1774 887" and preserveAspectRatio="xMidYMid meet". Do not crop transparent margins or stretch individual layers. Peg images are centred at each hole using x−14,y−14 with width=height=28. Crops and anchors are in the master.

For a separate contain-fit renderer with container (cw,ch) and origin (left,top): s=min(cw/1774,ch/887), ox=left+(cw−1774s)/2, oy=top+(ch−887s)/2. Screen position is (ox+xNormalized×1774s, oy+yNormalized×887s). Invert those equations for pointer input, rejecting normalized points outside [0,1]. For SVG use getScreenCTM().inverse() as demonstrated in preview.html; this also handles scrolling. Keep board and overlay in this same transform when exporting or sharing previews. Diagnostic SVG embeds the original artwork; transparent SVG has the identical viewBox.

## Peg preparation and clearance
Original transparent pair is retained. Left sprite is player A, right is B; each is alpha-bounds cropped and centred on a square without repainting the art. Display footprint is at most 28×28 source pixels. Minimum centre distance is 34 pixels; neighbouring lane peg boxes have 6 pixels clearance. All 246 potential peg/hit boxes were checked pairwise and against band safe rectangles. Display four pegs, never two on the same hole. Keep pointer targets within the verified footprint, or implement explicit nearest-target selection if larger targets are required. Use zoom for smaller screens; 28 source pixels become 14 CSS pixels at half scale.

## Files and continuation
- layouts/serpentine-v1.0.0.json: canonical normalized geometry, calibration, anchors and sizes.
- previews/diagnostic-v1.0.0.png and .svg: all IDs and score order, with board.
- previews/overlay-transparent-v1.0.0.svg: reusable overlay without board.
- previews/board-with-pegs-v1.0.0.png: both sprites, four pegs, adjacent occupancy example.
- preview.html: portable interactive integration example.
- validation-v1.0.0.json: computed checks and practical limits.
- assets/: original board and pair, plus isolated player sprites.
- boards.json: board registration.
- manifest.json: SHA-256 hashes. Preserve originals and version all future coordinate changes.
- src/build_master.py: deterministic builder and validation. Requires Python and Pillow. Run python src/build_master.py from this package. Existing packaged source images are reused; original temporary source paths are only bootstrap fallbacks.

All outputs derive from the master values. Geometric checks passed; inspect the diagnostic before locking artwork registration for production. No repository was supplied: version identifiers and checksums are included, but no Git commit or remote publication was performed.
