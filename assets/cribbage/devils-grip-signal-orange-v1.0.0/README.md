# Devil’s Grip — Signal Orange 1.0.0

Open preview.html locally: it is self-contained and works offline. Move four pegs, toggle labels, inspect adjacent pegs on the curved end, reset to parking, and download coordinates. Full cribbage rules are outside this positioning prototype.

## Layout and artwork
246 holes: 120 scoring, two distinct starting slots and one finish for each player. The approved additive U-shaped surface covers surrounding trim; the central emblem (protected rectangle x800–1370, y240–520) remains visible. The original PNG is retained unchanged. The surface has a 90px overall width. It forms a horseshoe from upper left, right along the top, clockwise round the right, then left along the bottom. A is the orange outer lane; B is the teal inner lane. Starting slots occupy the first two positions, scoring holes the next 120, and finish the last position.

This begins traditional_u_v1; it does not change the approved serpentine_v1 layout. Different artwork requires a separate registration. No claim is made that the U geometry is calibrated to Hellfire Pulp or any other board.

## Shared transform
Reference canvas is the full original 2172×724 PNG, transparent margins included. Canonical coordinates are normalized: pixelX=x×2172, pixelY=y×724. All holes, sprites and hit targets derive from layouts/traditional-u-signal-orange-v1.0.0.json. Use ONE SVG with viewBox="0 0 2172 724" and preserveAspectRatio="xMidYMid meet" for the artwork, surface, holes and pegs. Never stretch or crop layers independently.

For contain-fit rendering in a container (cw,ch), s=min(cw/2172,ch/724); ox=left+(cw−2172s)/2; oy=top+(ch−724s)/2. Screen coordinates are (ox+x×2172s,oy+y×724s). Invert these equations for hit input and reject points outside the canvas. The example instead uses SVG getScreenCTM().inverse(), handling both scrolling and letterboxing. Shared exports embed the board and use the same viewBox.

## Pegs and validation
Source pair retained; orange=A, teal=B. Each sprite is cropped to alpha≥16 bounds to exclude near-invisible edge noise, centred on a square and displayed at 20×20 source pixels with anchor (0.5,0.5). No repainting or generated substitute art. All 246 possible sprite bounding boxes and 10px-radius hit targets are checked for pairwise overlap, surface containment, canvas bounds, board alpha under every footprint pixel, complete scores, unique IDs and protected emblem clearance. Two pegs cannot occupy the same hole; the preview enforces this. At small display sizes, zoom is necessary; minimum practical touch target size should be handled by a zoomed board or separate score-selection control.

The U is sampled by arc length per lane: startX=300, arc centre=(1800,385), centreline radius=195, radial offsets A=17, B=−17. Each lane has 123 positions at t=index/122. Distances along each path are uniform; chord spacing on curves is slightly smaller. Future geometry changes require a new version.

## Package
- layouts/: versioned normalized master and calibration.
- assets/: original board and pair, isolated pegs, separate scoring surface SVG.
- previews/: diagnostic PNG/SVG, transparent surface-and-hole overlay SVG, board with four pegs PNG/SVG and enlarged clearance detail.
- preview.html: portable interactive example.
- validation-v1.0.0.json: computed geometry checks.
- boards.json: board registration.
- manifest.json: SHA-256 file checksums.
- src/build_signal.py: deterministic builder; Python + Pillow; run it directly from this package. Sources are reused from assets; Downloads paths are only bootstrap fallbacks.

This is digital scoring geometry, not a physical drilling template. Files are versioned and hashed; no repository commit or publication is implied. Diagnostic labels are for review; the gameplay preview can hide them.
