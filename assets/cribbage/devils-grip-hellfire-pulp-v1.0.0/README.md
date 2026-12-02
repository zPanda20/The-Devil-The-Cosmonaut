# Devil’s Grip — Hellfire Pulp 1.0.0

Open preview.html locally. It is self-contained and works offline, showing all four skull pegs with movement, occupancy/lane guards, reset, labels, zoom and coordinate download. This is a positioning prototype, not complete cribbage rules.

## Original corridor and crown gap
The supplied artwork stays unchanged. Two lanes follow its cream capsule corridor, leaving a gap at the crowned skull. Start to the right of the crown, move clockwise around the right end, across the bottom and around the left end, then finish to the left of the crown. No scoring surface is added. A uses crimson skulls in the outer lane; B uses ivory skulls in the inner lane.

246 holes: each player has two distinct starting slots, scores 1–120, and finish 121. Stable IDs separate the two score-zero slots. This is a board-specific registration of traditional_u_v1; it does not replace Signal Orange geometry or other registrations.

## Geometry and single coordinate transform
Full native canvas: 2172×724, transparent margins retained. Capsule arc centres=(355,400),(1770,400), radius=135, radial lane offsets A=+12,B=−12. The lower straight has a smooth 20px downward offset near the jaw: smoothstep ramps x760–900 and x1250–1400, full offset x900–1250. A 10,001-point polyline per lane is resampled by cumulative arc length. Open upper endpoints x=1280 (start),880 (finish). Each lane has 123 equal arc-length positions t=index/122. All coordinates are normalized in layouts/traditional-u-hellfire-pulp-v1.0.0.json.

Render the board, holes, interaction shapes and sprites inside ONE SVG with viewBox="0 0 2172 724" preserveAspectRatio="xMidYMid meet". pixelX=x×2172; pixelY=y×724. Peg anchors are (0.5,0.5), display footprint 18×18 source pixels, image origin (pixelX−9,pixelY−9). Do not crop or independently stretch layers. For pointer input use SVG getScreenCTM().inverse() as demonstrated, including scroll and letterboxing. For separate contain-fit rendering: s=min(cw/2172,ch/724), ox=left+(cw−2172s)/2, oy=top+(ch−724s)/2; screen=(ox+x×2172s,oy+y×724s). Invert these equations for pointer positions. The diagnostic and share SVG embed original artwork and share the same reference canvas.

## Peg preparation and checks
Original board and pair retained; skulls are separated left/right, cropped to alpha≥16 bounds and centred on squares without repainting. Validation checks 246 unique IDs, complete score ranges, all pairwise peg boxes and hit targets, source alpha beneath every peg footprint, and clearance of the protected crown/skull rectangle x910–1240,y60–530. A cream-colour coverage check requires at least 70% parchment pixels under each footprint, tolerating the original distressed ink; this is an image-based sanity check, supplemented by visual review. It is not a segmentation guarantee. Zoom is necessary on small screens, where 18 source pixels may be too small for direct touch. Provide a separate score selector or zoomed board in the final app. Never put two pegs in one hole.

## Package
layouts/: versioned coordinates and calibration. assets/: untouched originals and isolated player sprites. previews/: diagnostic PNG/SVG, transparent hole SVG, four-peg PNG/SVG and enlarged detail. preview.html: offline placement example. validation-v1.0.0.json: computed geometry and artwork checks. interaction-validation-v1.0.0.json: preview JavaScript checked using a DOM test double, not browser rendering. boards.json: registration. manifest.json: SHA-256 checksums. src/build_hellfire.py: reproducible builder (Python + Pillow), run directly from this package; Downloads locations are bootstrap fallbacks only. src/check_hellfire.cjs: interaction check (Node.js standard library).

Visual artwork registration is for digital scoring, not physical drilling. Versions and hashes are included; no repository commit or publication is implied.
