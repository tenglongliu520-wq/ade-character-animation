# Ade B+ 2.8 heads, 2026-12-14

Based on ade-c61c579.glb (SHA256 c61c5793458f23fcf3e03d2b9cde6ced37bc25d10ee0588da9dcca19092fdf53) and the 2026-12-07 expression preview. Run node render.cjs beside the original preview directory (home-avatar.js, expressions, vendor and GLB) with Playwright Chromium and sharp installed, then node pack.cjs. The base is a reconstructed toy reference, not a rigged garment mesh. The robe uses the original animated rig.

mini contains the 216 rpx home framing and 64 rpx chat framing for the December 10 WeChat home page. Copy its contents into miniprogram/pages/home retaining the existing JS and brand files. All 15 sheets have 5 columns and 2 rows with 128 px square cells. The poster uses the first idle frame. Speech uses an illustrative mouth cycle.

![Robe](robe-preview.png)

![Base](base-preview.png)
