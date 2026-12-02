# 得体说微信小程序场景卡片表情

2026-12-02，小程序「场景交流」的 81 个场景按预览站原始顺序展示。生成脚本 `scripts/build-wechat-miniapp.mjs` 复用站点 `public/ade-expressions.js` 的表情匹配规则，将实际用到的 `public/expressions/*.webp` 复制到 `miniprogram/assets/adventure/`。场景数据和表情来自得体说站点提交 `807e8f0d393ba658951dd3143e1928fdf2a9748a` 中的 `public/content-data.js` 与现有表情素材。

小程序使用 sorry、calm、ready、smile、nod、wave、heart 和 speechless。场景卡片和详情沿用同一张表情图。
