# Voxel Pagoda Garden with Pi and Splash

23 December 2026 · M2 Max · [Full benchmark](../../muse-glimmer.md) · [12 runs](garden.csv) · [47 model calls](turns.csv)

Qwen4 finished first in all six matched runs. All six Qwen4 gardens and four
of six Glimmer gardens showed a colored pagoda and garden. Chrome reported
no errors on any of the twelve originals. Looking at the screenshots caught
two Glimmer rendering failures that the error log missed.

Each image opens the original HTML. The smaller zoomed-out views show what
happened after 14 identical scroll steps. Some cameras hit a zoom limit or
move into fog. The HTML files load Three.js from a CDN.

## 64k · Low

| Muse Glimmer 1.5 30B INT4 | Qwen4 35B A3B Q4_K_M |
| --- | --- |
| [![Glimmer · 64k · Low original](voxel-pagoda-garden--pi--muse-glimmer-1.5-30b-int4--splash-64k-low.png)](voxel-pagoda-garden--pi--muse-glimmer-1.5-30b-int4--splash-64k-low.html)<br>**125.5 s** to final reply · 5,711 output tokens<br>Green roofs, a torii gate, flowers and a pond. Zoom out to see the full tower.<br>[HTML](voxel-pagoda-garden--pi--muse-glimmer-1.5-30b-int4--splash-64k-low.html) · [Initial view](voxel-pagoda-garden--pi--muse-glimmer-1.5-30b-int4--splash-64k-low.png) · [Zoomed out](voxel-pagoda-garden--pi--muse-glimmer-1.5-30b-int4--splash-64k-low-wide.jpg) | [![Qwen4 · 64k · Low original](voxel-pagoda-garden--pi--qwen4-35b-a3b--splash-64k-low.png)](voxel-pagoda-garden--pi--qwen4-35b-a3b--splash-64k-low.html)<br>**111.5 s** to final reply · 10,354 output tokens<br>A striped tower, a stream and a torii gate, all visible from the start.<br>[HTML](voxel-pagoda-garden--pi--qwen4-35b-a3b--splash-64k-low.html) · [Initial view](voxel-pagoda-garden--pi--qwen4-35b-a3b--splash-64k-low.png) · [Zoomed out](voxel-pagoda-garden--pi--qwen4-35b-a3b--splash-64k-low-wide.jpg) |

## 64k · Off

| Muse Glimmer 1.5 30B INT4 | Qwen4 35B A3B Q4_K_M |
| --- | --- |
| [![Glimmer · 64k · Off original](voxel-pagoda-garden--pi--muse-glimmer-1.5-30b-int4--splash-64k-off.png)](voxel-pagoda-garden--pi--muse-glimmer-1.5-30b-int4--splash-64k-off.html)<br>**124.6 s** to final reply · 5,693 output tokens<br>The original renders the garden in black. Only the petals, sky and interface keep their colors.<br>[HTML](voxel-pagoda-garden--pi--muse-glimmer-1.5-30b-int4--splash-64k-off.html) · [Initial view](voxel-pagoda-garden--pi--muse-glimmer-1.5-30b-int4--splash-64k-off.png) · [Zoomed out](voxel-pagoda-garden--pi--muse-glimmer-1.5-30b-int4--splash-64k-off-wide.jpg) | [![Qwen4 · 64k · Off original](voxel-pagoda-garden--pi--qwen4-35b-a3b--splash-64k-off.png)](voxel-pagoda-garden--pi--qwen4-35b-a3b--splash-64k-off.html)<br>**95.9 s** to final reply · 13,903 output tokens<br>A night scene with lanterns, clouds and cherry trees. Some objects float beyond the island.<br>[HTML](voxel-pagoda-garden--pi--qwen4-35b-a3b--splash-64k-off.html) · [Initial view](voxel-pagoda-garden--pi--qwen4-35b-a3b--splash-64k-off.png) · [Zoomed out](voxel-pagoda-garden--pi--qwen4-35b-a3b--splash-64k-off-wide.jpg) |

## 64k · High

| Muse Glimmer 1.5 30B INT4 | Qwen4 35B A3B Q4_K_M |
| --- | --- |
| [![Glimmer · 64k · High original](voxel-pagoda-garden--pi--muse-glimmer-1.5-30b-int4--splash-64k-high.png)](voxel-pagoda-garden--pi--muse-glimmer-1.5-30b-int4--splash-64k-high.html)<br>**418.2 s** to final reply · 14,415 output tokens<br>The turquoise pagoda, hills and orange trees are clearest after zooming out. The opening camera cuts off the upper floors.<br>[HTML](voxel-pagoda-garden--pi--muse-glimmer-1.5-30b-int4--splash-64k-high.html) · [Initial view](voxel-pagoda-garden--pi--muse-glimmer-1.5-30b-int4--splash-64k-high.png) · [Zoomed out](voxel-pagoda-garden--pi--muse-glimmer-1.5-30b-int4--splash-64k-high-wide.jpg) | [![Qwen4 · 64k · High original](voxel-pagoda-garden--pi--qwen4-35b-a3b--splash-64k-high.png)](voxel-pagoda-garden--pi--qwen4-35b-a3b--splash-64k-high.html)<br>**197.3 s** to final reply · 20,625 output tokens<br>A five-tier pagoda, a red bridge, a pond and rows of cherry trees.<br>[HTML](voxel-pagoda-garden--pi--qwen4-35b-a3b--splash-64k-high.html) · [Initial view](voxel-pagoda-garden--pi--qwen4-35b-a3b--splash-64k-high.png) · [Zoomed out](voxel-pagoda-garden--pi--qwen4-35b-a3b--splash-64k-high-wide.jpg) |

## 128k · Low

| Muse Glimmer 1.5 30B INT4 | Qwen4 35B A3B Q4_K_M |
| --- | --- |
| [![Glimmer · 128k · Low original](voxel-pagoda-garden--pi--muse-glimmer-1.5-30b-int4--splash-128k-low.png)](voxel-pagoda-garden--pi--muse-glimmer-1.5-30b-int4--splash-128k-low.html)<br>**161.5 s** to final reply · 8,708 output tokens<br>The camera starts among the trees. Even after zooming out, the top is cropped. The controls include wind and lanterns.<br>[HTML](voxel-pagoda-garden--pi--muse-glimmer-1.5-30b-int4--splash-128k-low.html) · [Initial view](voxel-pagoda-garden--pi--muse-glimmer-1.5-30b-int4--splash-128k-low.png) · [Zoomed out](voxel-pagoda-garden--pi--muse-glimmer-1.5-30b-int4--splash-128k-low-wide.jpg) | [![Qwen4 · 128k · Low original](voxel-pagoda-garden--pi--qwen4-35b-a3b--splash-128k-low.png)](voxel-pagoda-garden--pi--qwen4-35b-a3b--splash-128k-low.html)<br>**73.3 s** to final reply · 8,487 output tokens<br>The tower starts cropped. Zooming out reveals the whole garden inside a ring of mountains.<br>[HTML](voxel-pagoda-garden--pi--qwen4-35b-a3b--splash-128k-low.html) · [Initial view](voxel-pagoda-garden--pi--qwen4-35b-a3b--splash-128k-low.png) · [Zoomed out](voxel-pagoda-garden--pi--qwen4-35b-a3b--splash-128k-low-wide.jpg) |

## 128k · Off

| Muse Glimmer 1.5 30B INT4 | Qwen4 35B A3B Q4_K_M |
| --- | --- |
| [![Glimmer · 128k · Off original](voxel-pagoda-garden--pi--muse-glimmer-1.5-30b-int4--splash-128k-off.png)](voxel-pagoda-garden--pi--muse-glimmer-1.5-30b-int4--splash-128k-off.html)<br>**140.5 s** to final reply · 7,256 output tokens<br>A tall red and gold pagoda on a square island. Its upper floors come into view after zooming out.<br>[HTML](voxel-pagoda-garden--pi--muse-glimmer-1.5-30b-int4--splash-128k-off.html) · [Initial view](voxel-pagoda-garden--pi--muse-glimmer-1.5-30b-int4--splash-128k-off.png) · [Zoomed out](voxel-pagoda-garden--pi--muse-glimmer-1.5-30b-int4--splash-128k-off-wide.jpg) | [![Qwen4 · 128k · Off original](voxel-pagoda-garden--pi--qwen4-35b-a3b--splash-128k-off.png)](voxel-pagoda-garden--pi--qwen4-35b-a3b--splash-128k-off.html)<br>**82.5 s** to final reply · 10,802 output tokens<br>A pink sky, a pond and cherry blossoms around a dark pagoda. The spire fits in the opening view.<br>[HTML](voxel-pagoda-garden--pi--qwen4-35b-a3b--splash-128k-off.html) · [Initial view](voxel-pagoda-garden--pi--qwen4-35b-a3b--splash-128k-off.png) · [Zoomed out](voxel-pagoda-garden--pi--qwen4-35b-a3b--splash-128k-off-wide.jpg) |

## 128k · High

| Muse Glimmer 1.5 30B INT4 | Qwen4 35B A3B Q4_K_M |
| --- | --- |
| [![Glimmer · 128k · High original](voxel-pagoda-garden--pi--muse-glimmer-1.5-30b-int4--splash-128k-high.png)](voxel-pagoda-garden--pi--muse-glimmer-1.5-30b-int4--splash-128k-high.html)<br>**322.2 s** to final reply · 13,668 output tokens<br>The original shows lights, clouds and petals. Almost all the garden geometry is missing.<br>[HTML](voxel-pagoda-garden--pi--muse-glimmer-1.5-30b-int4--splash-128k-high.html) · [Initial view](voxel-pagoda-garden--pi--muse-glimmer-1.5-30b-int4--splash-128k-high.png) · [Zoomed out](voxel-pagoda-garden--pi--muse-glimmer-1.5-30b-int4--splash-128k-high-wide.jpg) | [![Qwen4 · 128k · High original](voxel-pagoda-garden--pi--qwen4-35b-a3b--splash-128k-high.png)](voxel-pagoda-garden--pi--qwen4-35b-a3b--splash-128k-high.html)<br>**193.1 s** to final reply · 17,783 output tokens<br>A red pagoda, pines and cherry trees on a floating island. The whole garden fits in the opening view.<br>[HTML](voxel-pagoda-garden--pi--qwen4-35b-a3b--splash-128k-high.html) · [Initial view](voxel-pagoda-garden--pi--qwen4-35b-a3b--splash-128k-high.png) · [Zoomed out](voxel-pagoda-garden--pi--qwen4-35b-a3b--splash-128k-high-wide.jpg) |

## Two repairs outside the timed runs

| Glimmer 64k · Off | Glimmer 128k · High |
| --- | --- |
| [![Glimmer 64k Off after repair](voxel-pagoda-garden--pi--muse-glimmer-1.5-30b-int4--splash-64k-off-fixed.png)](voxel-pagoda-garden--pi--muse-glimmer-1.5-30b-int4--splash-64k-off-fixed.html)<br>[Repaired HTML](voxel-pagoda-garden--pi--muse-glimmer-1.5-30b-int4--splash-64k-off-fixed.html) · [Screenshot](voxel-pagoda-garden--pi--muse-glimmer-1.5-30b-int4--splash-64k-off-fixed.png) | [![Glimmer 128k High after repair](voxel-pagoda-garden--pi--muse-glimmer-1.5-30b-int4--splash-128k-high-fixed.png)](voxel-pagoda-garden--pi--muse-glimmer-1.5-30b-int4--splash-128k-high-fixed.html)<br>[Repaired HTML](voxel-pagoda-garden--pi--muse-glimmer-1.5-30b-int4--splash-128k-high-fixed.html) · [Screenshot](voxel-pagoda-garden--pi--muse-glimmer-1.5-30b-int4--splash-128k-high-fixed.png) |

In the Off version, the material expected vertex colors on a box geometry
that had none. The copy uses the colors assigned to the instances. Its pond
animation also updates the visible instances. In the High version, nested
destructuring read two characters of a coordinate string instead of the
map's key and value. The copy reads each coordinate and color correctly and
labels the four tiers in the code. Both copies pull the camera back and
adjust fog to keep the building in view. Codex made these changes after
timing stopped. The CSV hashes identify the untouched originals.

## Prompt and timing

Pi received the [same user prompt](../../PROMPTS.md#sakura-sanctuary)
in an empty folder for each run.

> Design and create a very creative, elaborate, and detailed voxel art scene of a pagoda in a beautiful garden with trees, including some cherry blossoms. Make the scene impressive and varied and use colorful voxels. Use whatever libraries to get this done but make sure you write it all into a single HTML file and open it in Chrome.

The harness appended one system instruction.

> Work in this empty folder. Use a simple relative HTML filename and open the result with open_chrome.

Only `read`, `edit`, `write` and `open_chrome` were available. The tool
opened isolated Chrome 159 at 1280 × 800 and returned the title, canvas
count and errors to Pi. Pi received no screenshot. We opened each final
file again in Chrome for the views above. This second check and all repairs
are outside the timings.

The clock starts at the user message, after server and Pi startup. The
HTML time ends at the last successful write or edit. Total time runs to
the final assistant message and includes tool use. The output count
includes reasoning and calls. Each combination ran once. Differences in
length, scene design and prompt reuse affect the time.
