# 微信小程序阿德首页

2026-12-10 将网页版阿德 v79 使用的造型同步到小程序。造型来源为 `ade-c61c579.glb`，由同一模型导出的透明海报和 15 套 PNG 帧图在原生首页使用。待机随机动作和问答表情通过小程序页面逻辑驱动。文本回复使用轻点头，张口动作为素材。

将本目录的 `index.js`、`index.wxml`、`index.wxss`、`ade-poster.png`、`ade-motion.js` 和 `ade-motion/` 合入小程序 `pages/home/`。在 `project.config.json` 的 `packOptions.include` 加入 `{"value":"pages/home/ade-motion","type":"folder"}`，让动态引用的图片也进入预览包。
