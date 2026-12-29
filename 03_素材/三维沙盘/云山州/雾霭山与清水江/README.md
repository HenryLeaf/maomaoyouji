# 云山州 · 雾霭山与清水江

山下镇与雾月渡共用一份地形。按用途选择 v03 文件。

| 内容类型 | 文件 | 用途 |
| --- | --- | --- |
| 交互成品 | [三维沙盘 HTML](云山州_雾霭山与清水江_山下镇与雾月渡_v03_三维沙盘.html) | 下载后用支持 WebGL 2 的浏览器打开，切换机位 |
| 静态成品 | [全域地图 PNG](云山州_雾霭山与清水江_山下镇与雾月渡_v03_全域地图.png) | 查看山路、聚落与街巷位置 |
| 可编辑源码 | [源码/v03](源码/v03/) | 重建两个成品，修改地形与机位 |
| 建模说明 | [尺度、机位与边界](源码/v03/atlas/README.md) | 区分作者确认的地点和试用数值 |

## 重建 v03

在本目录打开终端。已验证环境为 Linux、Python 3.12、Node.js 和 npm。安装 fonts-noto-cjk，字体路径见 plate.py。建议在独立 Python 虚拟环境里运行。

```sh
cd 源码/v03
python3 -m pip install -r requirements.txt
npm ci
npm run build
```

输出保存在源码下的 atlas/map.html、atlas/atlas.png，另有缩略图 preview.jpg。构建不会覆盖上层已发布的成品。依赖目录、高程缓存、地形网格与临时贴图可重新生成。

| 要改的内容 | 源文件 |
| --- | --- |
| 地形、河道、聚落和共用数据 | [map.py](源码/v03/atlas/map.py) |
| 山路折返、纵坡和沿路地形 | [trail.py](源码/v03/atlas/trail.py) |
| 平面制图、比例尺和标注 | [plate.py](源码/v03/atlas/plate.py) |
| Three.js 模型、材质和机位 | [terrain.js](源码/v03/atlas/terrain.js) |
| 界面与单文件打包 | [template.html](源码/v03/atlas/template.html) · [build.mjs](源码/v03/atlas/build.mjs) |
