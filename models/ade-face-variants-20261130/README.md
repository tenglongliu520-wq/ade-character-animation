# 阿德三款双眼皮 3D 模型

| 版本 | 脸型与表情 |
| --- | --- |
| 01 温和椭圆脸 | 下脸收窄、下巴圆润、平和浅笑 |
| 02 灵动柔 V 脸 | 下颌收窄更明显、眼尾微扬、嘴角轻挑 |
| 03 亲切圆角方脸 | 下巴略宽、下颌转折柔和、笑意收敛 |

每款目录包含可打开查看和播放的 `.glb`、可编辑的 Blender `.blend`、全身正侧背渲染和脸部近景。GLB 自带贴图、原角色的动作节点、`RowingDance` 动作和表情形变。新建的两条双眼皮随眨眼形变。

三款以第 68 版首页所用的阿德为底，参照双眼皮三视图做了脸部几何调整、眼睛材质和眼睑褶皱。保留现有的服装、发型、红爱心及角色动作层级。三视图属于选型参考，渲染呈现以本文件夹的模型为准。

GLB 可以交给现有网页模型加载器。原生微信小程序接入还需要 3D 展示组件、资源加载和手机真机验证。

## 复现

用带 `bpy` 4.5、NumPy 和 Pillow 的 Blender Python 环境执行以下命令。源文件使用 `ade-rowing-minute.blend`，为原发布模型的可编辑版本。

```text
python build_variants.py /path/to/ade-rowing-minute.blend /path/to/output
python verify_variants.py /path/to/ade-rowing-minute.glb /path/to/output
```
