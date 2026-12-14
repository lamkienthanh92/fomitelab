# Prompts used to generate the interface artwork

Tool: Google Gemini, image generation (December 2026). These are the prompts supplied for the three sheets; short follow-up requests in the same conversation, if any, are not recorded here. The images were used as generated: `tools/slice_art.py` only crops them, flattens the tile background, scales them and removes the white page background of the illustrations.

## Sheet 1: navigation and section icons (`sources/sheet1_navigation_icons.png`)

```text
Create one square image (1:1, highest resolution) showing a sheet of 16 app icons arranged in a precise 4 × 4 grid on a pure white background (#FFFFFF). The icons are for FomiteLab, a scientific web app for microbial contamination surveys: swabs of reusable water bottles, plated on agar, with bacterial colonies counted.

STYLE, identical for all 16 icons:
- Each icon sits centred on its own soft rounded-square tile in pale blue-grey (#E2EEF1), all tiles the same size with equal white gaps between them.
- Flat vector illustration style, clean and modern, like the icons of a well-designed scientific journal website: friendly and lively but precise, never childish.
- Uniform medium-thick rounded outlines in deep teal (#125069), flat fills in light teal blue (#3A93AF) and white, and one small highlight per icon in muted gold (#C9A04E).
- Same line thickness, same visual weight and same perspective (straight front view) in every icon.
- Bacterial colonies are always drawn as round dots of mixed sizes; a petri dish is always a circle with a thin inner rim.
- No text, no letters, no numbers, no labels, no captions, no gradients, no drop shadows, no 3D, no people or faces, no cartoon germs with faces, no biohazard symbols.

THE 16 ICONS, row by row, left to right:
Row 1: (1) a clipboard with a small petri dish on its sheet; (2) a magnifying glass over three short horizontal error bars, like a mini forest plot; (3) a document with a folded corner showing a small bar chart, one bar gold; (4) a petri dish with colonies of three sizes in teal, light blue and gold.
Row 2: (5) a ruler with two dots above it and a small double-headed arrow between the dots; (6) a slider: a horizontal line with three vertical ticks of rising height and a round gold knob; (7) a rising S-shaped curve on a small L-shaped axis, reaching a dashed horizontal target line, with a gold dot where they meet; (8) a sheet of paper with text lines and a fountain-pen nib writing the last line.
Row 3: (9) a clipboard holding a small table grid, one cell gold; (10) two side-by-side stacked bars made of four blocks each, the top block of the right bar gold; (11) two overlapping bell curves with an arrow pointing right beneath them; (12) one bell curve cut by three vertical lines, with the right tail filled gold.
Row 4: (13) three bars all pressed against a horizontal ceiling line at the top; (14) a reusable sports water bottle with a cap and carry loop, with one gold droplet at the spout; (15) three laboratory test tubes whose liquid level falls from left to right; (16) a shield with a check mark.

Keep every icon simple enough to stay recognisable when shrunk to 32 pixels.
```

## Sheet 2: readings, outcomes and status icons (`sources/sheet2_status_icons.png`)

```text
Create one landscape image (4:3, highest resolution) showing a sheet of 12 app icons arranged in a precise grid of 4 columns and 3 rows on a pure white background (#FFFFFF). If an icon sheet is attached, match its style exactly: same tiles, line thickness, colours and level of detail.

STYLE, identical for all 12 icons:
- Each icon sits centred on its own soft rounded-square tile in pale blue-grey (#E2EEF1), all tiles the same size with equal white gaps between them.
- Flat vector illustration style, clean and modern, friendly but precise, for a scientific web app about bacterial contamination (colonies counted on agar plates).
- Uniform medium-thick rounded outlines in deep teal (#125069), flat fills in light teal blue (#3A93AF) and white, and one small highlight per icon in muted gold (#C9A04E).
- Same line thickness, same visual weight and straight front view in every icon.
- No text, no letters, no numbers, no labels, no captions, no gradients, no drop shadows, no 3D, no people or faces.

THE 12 ICONS, row by row, left to right:
Row 1, a family of three "result readings" that share the same frame (a narrow vertical band between two dashed vertical lines in the middle of the tile, with one horizontal error bar with end caps and a gold centre dot):
(1) "difference detected": the error bar lies completely to the right of the band;
(2) "within the margin": a short error bar lies completely inside the band;
(3) "inconclusive": a long error bar crosses the band edge;
(4) a semicircular gauge whose needle is pinned at the far right end, with a gold hub.
Row 2, a family of four "outcome" icons, all standing on the same baseline:
(5) two small petri dishes side by side, the left empty, the right holding one gold colony;
(6) four ascending bars, only the tallest filled gold, the others outlined;
(7) four ascending bars in light teal blue;
(8) seven narrow ascending bars, the top three filled gold.
Row 3:
(9) a smooth bell curve above a baseline with a fine row of tick marks, a gold dot at the peak;
(10) a round badge with a bold check mark;
(11) a rounded warning triangle with an exclamation mark;
(12) a cotton swab touching the mouth of a reusable sports water bottle.

Keep every icon simple enough to stay recognisable when shrunk to 32 pixels.
```

## Sheet 3: spot illustrations (`sources/sheet3_illustrations.png`)

```text
Create one landscape image (3:2, highest resolution) showing 6 spot illustrations arranged in a precise grid of 3 columns and 2 rows on a pure white background (#FFFFFF), with generous equal white space around each illustration. They are for FomiteLab, a scientific web app for microbial contamination surveys: swabs of reusable water bottles, plated on agar, with bacterial colonies counted. If an icon sheet is attached, use the same drawing language and colours, at a larger and slightly richer scale.

STYLE, identical for all 6 illustrations:
- Flat editorial vector illustration, calm, warm and inviting, like the empty-state illustrations of a modern scientific website. Lively but precise, never childish.
- Uniform rounded outlines in deep teal (#125069); flat fills in light teal blue (#3A93AF), pale blue-grey (#E2EEF1), white, and muted gold (#C9A04E) as the highlight colour.
- Each illustration stands on its own soft pale blue-grey ground ellipse.
- Bacterial colonies are always round dots of mixed sizes in teal, light blue and gold; a petri dish is always a shallow round dish with a thin inner rim; the bottle is always a reusable sports water bottle with a cap and carry loop.
- No text, no letters, no numbers, no labels, no captions, no gradients, no drop shadows, no photorealism, no people or hands, no cartoon germs with faces, no biohazard symbols.

THE 6 ILLUSTRATIONS, row by row, left to right:
Row 1:
(1) "Start planning": a reusable sports water bottle, a cotton swab lying in front of it and a petri dish with a few colonies, neatly arranged.
(2) "Paste your data": a clipboard holding a small table, with a magnifying glass hovering over one gold-highlighted cell and two colony dots nearby.
(3) "Almost everything is positive": a row of six petri dishes, five crowded with colonies and one with only two colonies; above them a small bar chart whose bars all touch a horizontal ceiling line.
Row 2:
(4) "Count beyond the top category": a tenfold dilution series, i.e. three test tubes connected by small curved arrows, each above a petri dish; the dishes go from a crowded lawn of colonies to a few countable colonies.
(5) "Something went wrong": a petri dish tipped onto its edge with its lid lying beside it and three colony dots rolling away; gentle and friendly, not alarming.
(6) "Reproduce the paper": an open scientific manuscript showing a chart on one page, with a petri dish and a pencil beside it.
```
