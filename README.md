# 云港市智慧城市运行中心

[在线体验 3D 智慧城市](https://webvueblog.github.io/yungang-smart-city/)

独立的 Three.js 与 Vite 前端项目。虚构城市由代码生成，无需 Blender 或地图密钥。人口、设备、趋势、楼宇和事件均为演示数据，时钟使用本机时间。车流按预设路线循环。

![大屏预览](preview.png)

## 本地运行

使用 Node.js 24 和支持 WebGL 2 的浏览器。在仓库根目录内运行以下命令。已安装依赖时可跳过第一行。

```sh
npm ci
npm run dev -- --port 5186 --strictPort
```

访问 http://127.0.0.1:5186/ 。左键拖动旋转，右键拖动平移，滚轮缩放。点楼体、地标或事件查看详情，Esc 关闭。底部按钮依次控制放大、缩小、复位、自动巡航、标注和面板。

## 修改与验证

- data.js 定义三套面板数据。series 为昨日每小时的 24 个数值，counts 各项之和应等于 total。
- scene.js 生成建筑、河道和车流，管理相机和拾取。修改 tower 调用可调整地标。
- app.js 处理视图联动、图表和详情。接入外部数据时需同步替换详情中的模拟值，并对动态文本做转义或用 textContent 渲染。
- style.css 定义桌面及窄屏布局。
- 启动上述服务后，在另一个终端运行 npm test。测试使用本机 Chrome，重新生成 preview.png。
- npm run build 生成 dist/，可放入静态网站服务器。npm run preview 可预览构建结果。
