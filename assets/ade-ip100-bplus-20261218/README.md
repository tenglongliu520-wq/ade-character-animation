# 阿德 B+ 主题服饰三视图

以 2026-12-14 的 B+ 2.8 头身素体脚本和 ade-c61c579.glb 为基础，沿用 2026-11-02 版阿德 IP 素材总表的 100 个编号。模型与脚本来自本仓库 9d0dda1。服装由 dress.js 参数化生成，民族与历史主题为创意造型，部分款式共用版型，不作考据用途。

catalog.json 按编号、系列、主题排列。rendered 目录中每款各有三张 520 × 660 的 PNG，编号后缀 0 为正面，1 为左侧，2 为背面。三张图由同一模型旋转渲染。

在本目录用 Node.js 和 Playwright（已安装 Microsoft Edge）运行 node build.cjs 1 2 3 即可重绘指定编号。在 PowerShell 中使用 node build.cjs (1..100) 重绘全套。
