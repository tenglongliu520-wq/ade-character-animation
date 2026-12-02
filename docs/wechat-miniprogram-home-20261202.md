# 得体说微信小程序首页的阿德形象

2026-12-02，微信小程序原生首页复用网页版的阿德全身形象。首页使用 WXML 的 image 组件和 aspectFit 模式，在手机尺寸下保持原始比例。

- 素材位于 `models/ade-natural-hands-20261124/homepage/ade-poster.webp`，基于提交 `84aedc8039f02a96fde01307fffc2240cdd10446` 中的中性站姿导出。
- 小程序将该文件放在 `miniprogram/pages/home/ade-poster.webp`，由同目录的 `index.wxml` 引用。
- SHA-256 为 `3c00f7eefeffb46e4eadba3651f35efebae08e8cf8d408d3ce00662e310c21cb`。

小程序随原生包加载透明海报，网页版沿用现有的 3D 动作模块。
