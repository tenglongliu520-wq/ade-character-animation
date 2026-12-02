# 得体说微信小程序的心情冒险地图

2026-12-02，原生小程序接入预览站的阿德领航图、八站表情和四个导航图标。小程序把素材统一放在 `miniprogram/assets/adventure/`，其中领航图和表情使用本地 WebP。站点与关卡状态切换所需的图片由 WXML 按当前进度选取。

站点素材来源为得体说站点源码提交 `6ea210ea352ae8d370582714df4caa44e80ed49c` 的 `public/adventure-guide.webp` 和 `public/expressions/`。领航图的 SHA-256 为 `00879b4ffe35b25764213f4917a0d5bfbe198e7d6afa182181f56b47ef90f1e9`。八站与十关的路线按同版本 `public/adventure.js` 的曲线比例转成透明 PNG，叠在原站地图上。

八站依次使用 ready、speechless、wave、heart、hug、thanks、nod、calm。完成时使用 celebrate，待解锁的关卡使用 points。导航依次使用 smile、ready、letter、heart。
