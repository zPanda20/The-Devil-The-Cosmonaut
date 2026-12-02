# Devil’s Grip — Purple Pixel 1.0.0

Purple Pixel is the lavender chess-themed board previously called Lilac Pixel. Open preview.html locally for the self-contained offline positioning prototype: four pegs, movement, lane and occupancy guards, start/reset, finish and zoom. Full cribbage scoring is outside this prototype.

## Artwork and registration
Original board is unchanged. Original RGB peg-pair image has a baked checkerboard, not transparency. A separate background-extracted transparent pair was made with the built-in image editor; this is a derived image and is not guaranteed pixel-identical to the source. Both images are retained. Left sprite=A raspberry rook; right sprite=B purple royal knight. Sprites are cropped, centred and displayed at 28×28 using nearest-neighbor scaling. The board and preview sprites use pixelated rendering where supported.

This board-specific registration preserves serpentine_v1 IDs and score order; other registered layouts remain unchanged. 246 holes: each player has 120 scoring holes (five runs ×24), two distinct score-zero parking slots, and a score-121 finish. Directions alternate right/left/right/left/right. Canvas=1774×887 including transparent margins. Band centres=308,396,490,586,670; lane offsets A=−16,B=+16; scoring x=320..1460, step1140/23; parking x=240,285; finish x=1520. Safe rectangles are recorded in JSON and avoid the border pieces.

## Single shared transform
Use layouts/serpentine-purple-pixel-v1.0.0.json for holes, interaction targets, peg placement and exports. pixelX=xNormalized×1774; pixelY=yNormalized×887. Artwork, holes and sprites must live inside ONE SVG viewBox="0 0 1774 887" preserveAspectRatio="xMidYMid meet". Do not crop transparent margins or stretch layers independently. Sprite anchor=(0.5,0.5); bounds=28×28; position=(pixelX−14,pixelY−14). For pointer input use SVG getScreenCTM().inverse(), as shown in preview.html.

Separate contain-fit rendering: s=min(cw/1774,ch/887), ox=left+(cw−1774s)/2, oy=top+(ch−887s)/2; screen=(ox+x×1774s,oy+y×887s). Invert for pointer input and reject positions outside [0,1]. Diagnostic/share SVG embeds board and uses the same native viewBox. PNG previews derive from the same JSON geometry.

## Checks and practical limits
All 246 potential peg boxes and hit targets checked pairwise and against safe rectangles. Full peg footprints checked against original-board alpha≥240. Score counts, unique IDs and alternating directions checked. Minimum centre separation=32 source pixels; minimum peg-box gap=4 pixels. Two pegs may not occupy the same hole. Use zoom on small screens: 28 source pixels become14 CSS pixels at half scale. The final app should provide zoom or a separate accessible score selector for touch input.

## Package
assets/: untouched originals, derived transparent pair, isolated sprites. layouts/: normalized coordinates, calibration and peg anchors. previews/: diagnostic PNG/SVG, transparent SVG overlay, board-with-four-pegs PNG/SVG and enlarged detail. preview.html: offline prototype. boards.json: registration. validation-v1.0.0.json: geometry checks. interaction-validation-v1.0.0.json: actual JavaScript executed with a DOM test double, not a browser-rendering assertion. sprite-preparation-v1.0.0.json: source/derived distinction and image-edit prompt. manifest.json: SHA-256 hashes. src/build_purple.py: Python/Pillow builder; run directly from package, reusing packaged assets. src/check_purple.cjs: interaction checks with Node.js standard library.

Image-edit prompt: Remove ONLY the baked white/light-grey checkerboard background and replace background around/between tokens with genuine alpha; preserve the raspberry rook, purple royal knight, composition, grid, outlines, highlights and dithering. Background extraction only. Built-in image editing tool used. Original retained for comparison.

Digital artwork registration, not a physical drilling template. Versions and checksums are provided; no repository commit or publication is implied.
