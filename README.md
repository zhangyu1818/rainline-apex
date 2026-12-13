# 雾港环线 · 夜燕 07 / Apex

[在线体验 · 需要 WebGPU](https://zhangyu1818.github.io/rainline-apex/) · [Blender 工程](model/Rainline-Apex.blend)

![列车与夜燕 07 并行驶过雨夜的雾港](docs/rainline.png)

一段用 React Three Fiber、Three.js 和 WebGPU 制作的 60 秒雨夜摩托动画。从雾港街出发，经过临海铁路、海底隧道、霓虹街、跨海大桥和立交桥，再回到起点。单一正交镜头从侧后方跟车，俯角约 38° 到 43°，方位角随道路的朝向连续变化。摩托可以在画幅中左右移动。镜头没有拖动、手动切换或正面特写。

## 播放和调试

用支持 WebGPU 的浏览器打开在线体验，或在本地执行 `pnpm build` 后打开 `dist/Rainline-Apex.html`。单文件内含模型、贴图、配乐、场景音效和运行代码，可离线播放。缺少 WebGPU 或设备初始化失败时会显示提示。系统开启「减少动态效果」时，按空格开始。

| 操作 | 按键 |
| --- | --- |
| 播放或暂停 | 空格 |
| 依次切换 1、1.5、0.5 和 0.25 倍速 | S |
| 开启声音或静音 | M 或喇叭按钮 |
| 分别调节配乐和音效 | 喇叭旁的箭头 |
| 全屏 | F 或双击 |
| 显示或隐藏控制栏 | H |

网页默认静音。点喇叭后会从画面当前时刻开始播放声音，配乐初始音量为 56%，音效为 100%。展开调音区，把配乐拉到最左侧就可以单听环境声。切入后台会暂停画面和声音，返回后沿用之前的播放状态。切换倍速会同时改变声音速度和音高。

从起点开始能连续看到左弯、回正和右弯。第 1.31 秒骑手向左压弯，第 5.9 秒向右压弯。第 9～15 秒在直线上与列车并行。可从[第 37 秒](https://zhangyu1818.github.io/rainline-apex/?time=37)开始，看跨海大桥上的右弯。第 0.65、2.81、5.91、34.21 和 37.98 秒附近有明显的路面起伏。地址末尾加 `?time=9.2` 可以从该处播放。加 `?capture&time=9.54` 可隐藏控制栏并定格。

拍摄模式支持 `window.rainline(秒数, 取景编号)`。取景 0 是正片机位，1 跟随骑手，2 拍摄与列车同框的画面，3 拍街边细节。后三个只用于导出特写，保持原来的侧后方向。大跨度跳转会先预热三秒的发束解算。

## 构建和检查

使用 Node 24 和 pnpm 12 测试。工程内已有 GLB、三套街道纹理和发束引导曲线。运行网页时无需安装建模软件。

```sh
pnpm install --frozen-lockfile
node tools/check.mjs
pnpm dev
```

生产构建命令为 `pnpm build`。可将 `dist/index.html` 连同资源目录部署到支持 WebGPU 的安全上下文中，也可直接使用生成的 `dist/Rainline-Apex.html`。检查脚本会核对模型的法线贴图、关节、12 米分段接缝、主坑分布、平路对照、整圈悬挂位移、速度范围、侧倾角、首弯动作的先后次序和循环接缝。侧倾超过 25° 时，脚本还会检查横移方向与曲率符号，并按每秒 60 次的频率对照前方 6 米处的道路、车架、头盔和尾灯轨迹。

## GitHub Pages

推送到 `main` 后，GitHub Actions 自动运行检查、执行 `pnpm build:pages` 并发布 `dist/`。网页使用相对资源路径，可在仓库子目录下运行。首次打开需加载约 56 MB 的模型、纹理和程序。第一次开声音时再加载约 3.9 MB 的两条 MP3。

## 声音与循环

`audio/score.mp3` 是为这段骑行创作的 96 BPM 电子配乐。`audio/ambience.mp3` 收录合成的电机、风噪、列车、轮胎与悬挂等声音。合成时参照了场景中的车速曲线、两节车厢的位置、26 处主坑的前后轮响应和隧道范围。声音预先渲染成固定音轨，修改路线、坑位或列车时序后需重新对齐音效。

`src/sound.js` 用 Web Audio 解码两条 48 kHz 立体声音轨，按同一个音频时钟和相同偏移启动。每条 MP3 的前后各包含 0.24 秒从另一端复制的声音，播放区间为 0.24 到 60.24 秒。浏览器在音频缓冲区内循环这 60 秒，画面按输出时间戳取样。调整音量只改变增益，暂停、切速和恢复会在当前画面位置重新同步。拍摄模式保留逐帧控制，不加载声音。

## 画面和尺度

- 模型以米为单位，车长约 2.27 米，轴距约 1.534 米，两条车道各宽 3.25 米。一圈 2,304 米，均速 138.24 公里/小时，速度范围约 105～169 公里/小时，包含 6 个左弯和 6 个右弯。
- 骑手、车体和路灯共 1,801 个建模零件，网页模型合并为 101 个网格，共 1,039,854 个三角面。40 种 GLB 材质均附法线贴图。额外的道路、建筑、护栏、列车和雨水在运行时生成。
- `src/guardrail.js` 创建有折弯截面的钢梁、搭接板、支柱、紧固件、反光片、混凝土底座和泄水格栅。`src/districts.js`、`src/drawing.js` 和 `src/infrastructure.js` 负责站台、轨道、隧道、通风设备、临港吊机、桥塔、吊索和立交桥。
- `model/street.py` 生成可平铺的 1536 像素沥青纹理、1024 像素水泥和镀锌钢纹理。红绿通道记录法线的两个水平分量，蓝通道存明度变化，透明通道存粗糙度。路面裂缝、车道标线和湿反光笔触另由 `src/paint.js` 绘制。雨丝、灯轨和水花使用叠加图元。

## 入弯和回正

`src/route.js` 用行驶里程同时确定道路朝向、曲率和车道内的横向位置。每个弯的方向变化约 20.6°，横移从外侧开始并在内侧结束。由曲率、横移速度、偏航变化和车速求横向加速度，再用 `atan2(横向加速度, 9.81)` 得到准静态的目标侧倾角。铁路并行段的轨道保持笔直。

`src/bend.js` 每帧从车身前后各取 48 米道路，以 1 米间隔对切线积分。中心线和横向单位向量写入同一张浮点纹理。路面、护栏、弯道外侧的导向标和街景在顶点阶段读取它，尾灯轨迹和水花在 CPU 端使用相同的数据。侧后方镜头保留道路转向在画面里的角度变化。真实尺度下，一帧能看到的路段很短，弯向在连续播放时更容易辨认。

`src/roll.js` 以 240 Hz 积分，分别用带阻尼的二阶系统处理车架、髋部、肩部、头部和俯身动作。前轮转向叠加入弯反打。上身、膝盖和髋部在顶点着色器中按位置混合，手套和靴子附近限制位移。左右侧倾极值约为 −40.8° 和 +40.9°，累计约 18.94 秒超过 25°。首个弯道的车架、髋、肩和头部控制量分别在 1.30、1.53、1.55 和 1.61 秒附近达到峰值。

车架和骑手分别求解的设计参考了[骑手侧倾与摩托车滚转时序研究](https://www.ifz.de/wordpress/wp-content/uploads/2022/10/ifz_Forschungsheft_20-1.pdf#page=40)。角度计算的简化假设见[摩托车倾角公式的实车验证](https://static1.squarespace.com/static/5dc9c7180417d3127fdab3bc/t/5dd05b7bfbae9d7217844e61/1573936005047/2015-01-1422.pdf#page=6)。路线、时差、阻尼和入弯预判为此动画设计，未求解完整的轮胎侧向力、附着极限及人车多体动力学。

## 店铺和列车

`src/market.js` 有 12 种店面，以 16 种顺序组合。面馆的瓦檐、分片暖帘和纸灯笼，花店的斜玻璃棚、托架与盆栽，咖啡店的波浪篷布，还有放映厅、唱片店、维修铺等都有独立造型。街区循环复用这些模块。店内较深的货架、墙上海报、招牌和字样用程序纹理绘制。

`src/express.js` 用变化的横截面构建两节总长约 40 米的电车。风挡、车鼻灯组、车门窗框、车间风挡、车顶风机、线槽、受电弓和转向架有独立几何细节。车窗里的乘客、吊环与座椅使用绘制的贴图。网页通过 `src/kit.js` 按材质合批，列车的金属纹理使用车厢局部坐标。

## 路面和减震

`src/pavement.js` 将 2,304 米路面分成 192 段。网格间距约 4.17 厘米，包含路拱、车辙、接缝、修补层和不规则浅坑。骑行轨迹上布置了 26 处主要坑洼，设计深度约 2.6 到 4.5 厘米，另有偏离轨迹的破损。路面网格和轮胎高度查询使用相同的顶点与三角形划分，细颗粒与裂缝靠贴图表现。

`src/suspension.js` 参考 [Falah 与 Khorshid 的摩托车与骑手垂向模型](https://journals.sagepub.com/doi/10.1177/16878132261497942)，分别求解车架升沉、车架俯仰、前轮、后轮和骑手的垂向位移。加载时以 480 Hz 预计算一圈，预热 4 秒后取样，播放时插值。前后轮根据车速、轴距、横移和偏航分别取样。前叉沿自身方向伸缩，摇臂绕轴转动，后弹簧随两端距离改变，圆弧胎冠截面参与压弯的车架高度修正。近地阴影和灯束跟随车身，拖尾使用一段历史轨迹。

质量、刚度和阻尼为这台虚构摩托的动画参数。模型使用简化的轮胎接触包络、线性弹簧与阻尼、有限的座椅形变和近似连杆。轮胎网格不模拟橡胶变形。该模型用于动画，未经实车标定。

## 雨夜灯光和倒影

`src/lighting.js` 从车架变换取前后灯位置。前灯随悬挂俯仰和弯向调整，减速时尾灯和水雾中的红光同步增强。两条灯轨分别使用左右发光点的历史位置。路灯光池对应场景中实际装有灯具的位置。

光束采用简化的单次散射，沿正交相机的视线在可见深度范围内取 12 个样本，计算车灯和路灯在空气里的散射亮度。雨丝在穿过光束时提亮。计算思路参考 [Frostbite 的体积光讲解](https://media.contentapi.ea.com/content/dam/eacom/frostbite/files/s2016_pbs_frostbite_sky_clouds.pdf#page=10)。主相机深度限制了可见光程，场景未逐灯求解体积阴影或多重散射。

`src/director.js` 用镜像相机渲染车体、骑手、护栏、灯具、列车和街景，裁掉桥面以下的背景。`src/asphalt.js` 按路面高度对齐镜像采样位置，结合积水、沥青法线和粗糙度调节局部反射强度与模糊范围。接地阴影单独作用于路面底色。反射基于平均路面平面，凹坑和细碎水纹通过采样偏移近似。

## 披肩长发

65 条引导曲线、1,209 个控制点驱动 281 束主发和 648 根细发。CPU 以 120 Hz 解算引导曲线，用 21 × 65 浮点纹理传给 WebGPU。顶点阶段执行三次插值、细发摆动和法线修正。发根跟随头部，发梢保留速度，受加减速、转弯、风力、重力、阻尼、回弹和骑手垂向加速度影响。肩侧短发的约束更强。

长度约束和速度修正参考 [Müller 等人的 DFTL 论文](https://matthias-research.github.io/pages/publications/FTLHairFur.pdf)。引导与跟随发束的分工参考 [AMD TressFX 开发指南](https://gpuopen.com/download/TressFX5.0_DeveloperGuide.pdf)。背部接触采用简化约束，没有逐发接触和摩擦求解，发丝可能局部穿插。

## 赛璐璐着色

`src/bands.js` 根据屏幕导数调整分界的过渡宽度。`src/cel.js` 按材质分别配置暗部、中间色、受光色和高光，使用局部遮罩控制受光门槛和反光形状。发束高光沿发流分段，车漆使用条状高光，路面通过分层取色和破碎反射绘制。这一设计参考了 [本村纯也的 GDC 分享](https://media.gdcvault.com/gdc2015/presentations/Motomura_Junya_GuiltyGearXrd.pdf#page=18)、[Unity Toon Shader 的分色与高光参数](https://github.com/Unity-Technologies/com.unity.toonshader/blob/master/com.unity.toonshader/Runtime/Shaders/UnityToon.shader) 和 [屏幕导数抗锯齿示例](https://www.ronja-tutorials.com/post/046-fwidth/)。

`src/ink.js` 与 `src/director.js` 将几何法线、深度、材质线宽和主体遮罩用于轮廓检测，先处理背景速度模糊，再合成线条和光晕。几何缓冲区的思路参考 [Saito 与 Takahashi 的论文](https://www.eecs.umich.edu/courses/eecs498-2/papers/saito90.pdf)。着色代码通过 Three.js TSL 实现。

## 模型和纹理重建

`model/Rainline-Apex.blend` 含三个可编辑的静态场景。用 Blender 顶栏的场景选择框切换骑手与机车、海岸快速、雾港街。后两个场景各有 Overview 和 Detail 两台相机，物件按车厢、店铺和材质分组。所有图像资源已打包。网页版使用同一套模型源数据，街道编排、动态解算、赛璐璐描线和湿路反射在浏览器中实现。Blender 棚拍的光影与视角有所区别。

`model/pattern.py` 使用 Sculta 生成基础形体，`model/fabricate.py` 在 Blender 中加工、细分、装配、建立悬挂关节，并输出 GLB 与引导曲线。以下命令会重建同名文件，有手工修改时请先另存。macOS 测试使用 Sculta CLI 0.4.6 和 Blender 5.2.2。可用环境变量 `SCULTA` 指定命令路径。如继续使用现有 OBJ，可跳过第一行。

```sh
python3 model/pattern.py
BLENDER=/Applications/Blender.app/Contents/MacOS/Blender
"$BLENDER" -b --factory-startup --python-exit-code 1 -P model/fabricate.py
"$BLENDER" -b --factory-startup model/Rainline-07.blend --python-exit-code 1 -P model/studio.py
"$BLENDER" -b --factory-startup --python-exit-code 1 -P model/street.py
node tools/check.mjs
pnpm build
```

仓库里的 `model/Train.glb` 和 `model/Shops.glb` 是列车和商铺的独立模型。若修改了造型，可在第一个终端运行 `pnpm exec vite --host 127.0.0.1 --port 5579 --strictPort`，再在第二个终端运行 `node tools/modules.mjs` 重新导出。需要 Google Chrome，招牌字体由系统提供。最后用生成的棚拍工程合并三场景。

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup model/Rainline-Cel.blend --python-exit-code 1 -P model/modules.py
```

## 逐帧导出

先运行 `pnpm build`。本机需要支持 WebGPU 的 Google Chrome 和带 libx264 编码器的 FFmpeg。第一条命令生成 60 秒无声正片，第二条生成 25 秒近景慢放，第三条演示如何指定时间和速率。输出为 1920 × 1080、每秒 60 帧。编码器会保留已有文件，请使用新文件名。

```sh
node tools/film.mjs Rainline-Apex.mp4
DETAIL=1 node tools/film.mjs Detail.mp4
START=37.7 RATE=.125 FRAMES=360 node tools/film.mjs Bridge.mp4
```
