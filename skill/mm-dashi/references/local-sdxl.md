# 本地 SDXL 模型台账（local-sdxl）—— RealVisXL V5.0 Lightning · RTX 3060 Laptop 6GB

> ⚠️ **模型隔离铁律**：本文件只记 **本地 ComfyUI / SDXL（RealVisXL-Lightning + ControlNet + IP-Adapter）** 的实测经验。
> Seedream 5.5 / 5.0（云端 API）的一切经验只写 `learnings.md` 与 `api-seedream.md`——**两套模型的参数、价格、行为、修法绝不混记，也不互套**。
> 本地提示词≠Seedream 提示词；本地失败≠Seedream 失败；本地免费耗电，Seedream 按张计费。

---

## 一、环境（2026-12-19 已落地）

- 硬件：RTX 3060 Laptop **6GB** / 系统内存 15.6GB / Windows。
- 程序：`D:\ComfyUI` 0.48.0，`.venv` Python 3.13 + torch **2.9.1+cu130**（实测 6GB 必须 cu130，旧 cu121 会崩 → 参考社区 3060 Laptop 实测）。
- 数据（全在 **F 盘**，12GB+）：`F:\ComfyUI_Studio\models\{checkpoints,controlnet,ipadapter,clip_vision,outputs,inputs,workflows}`。
- 启动（服务 127.0.0.1:8188）：
  `D:\ComfyUI\.venv\Scripts\python.exe main.py --listen 127.0.0.1 --port 8188 --models-directory F:/ComfyUI_Studio/models --output-directory F:/ComfyUI_Studio/outputs --input-directory F:/ComfyUI_Studio/inputs --temp-directory F:/ComfyUI_Studio/temp --lowvram --reserve-vram 0.6`
  （DynamicVRAM 自动启用；6GB 下实时 1–2 秒/步。）
- 模型来源（**ModelScope 实测 ~11–12MB/s，hf-mirror 仅 ~90KB/s 不可用**）：
  - 主模型：`ModelsLab/RealVisXL_V5.0_Lightning` → `RealVisXL_V5.0_Lightning_fp16.safetensors` 6.94GB（RealVisXL V5 + Lightning 8步蒸馏合并版，6.46G 下载 9分57秒）
  - 地形锁：`AI-ModelScope/controlnet-canny-sdxl-1.0` → `diffusion_pytorch_model.fp16.safetensors` 2.5GB（3分37秒）
  - 角色锁：`AI-ModelScope/IP-Adapter` → `sdxl_models/ip-adapter-plus_sdxl_vit-h.safetensors` 847MB + `models/image_encoder/model.safetensors` 2.53GB（改名 `CLIP-ViT-H-14-laion2B-s32B-b79K.safetensors` 放 clip_vision）
  - depth ControlNet 已下（`AI-ModelScope/controlnet-depth-sdxl-1.0` fp16 2.5GB），但**深度预处理节点未启用**（`comfyui_controlnet_aux` 缺 cv2/timm 等依赖且 pip 被策略拦截；GitHub 克隆也常断）→ 用**核心 `Canny` 节点**（纯 torch，无需 cv2）走 Canny 地形锁，实测可用。
- 自定义节点：`ComfyUI_IPAdapter_plus`（F 盘代码 + D→F 目录联接）已正常加载；ComfyUI 核心自带 `Canny`、`ControlNetApplyAdvanced`、`ImageScale/ImageBlur`、`LoadImageMask`、`VAEEncodeForInpaint`、`ImageCompositeMasked`。

---

## 二、RealVisXL Lightning 本地实测基线

| 项目 | 实测值 |
|---|---|
| 采样 | **8 步、CFG 1.5、dpmpp_sde + karras**（Lightning 蒸馏，不要拉到 25–30 步；CFG 过高会过饱和） |
| 分辨率 | 1024×576（16:9）；要 1920×1080 只能生成后放大（Real-ESRGAN/免费放大） |
| 速度（6GB，含加载） | 纯 txt2img 17.7s；txt2img+ControlNet Canny ≈ 24–26s；img2img 0.38–0.42 ≈ 10–14s；IP-Adapter 首次 40.7s；带 IP+CN ≈ 48.5s；**24.5–25.9s**（地形锁纯 CN 无 IP） |
| 画风倾向（必须防） | **默认偏暖（golden hour/橙色天空）、偏亮**；复杂屋顶面容易画成**插画/概念图**甚至**梯田**；必须用冷调提示 + 负向压暖 + 负向压插图词 |
| 优点 | 6GB 可跑、迭代快、IP-Adapter 角色锁有效（镜6 裁图→虎斑/白胸/披挂/背剑） |

**提示词配方（本地 SDXL 用英文；不要直接搬 Seedream 的中文 7 标签块）**
- 正向主体：`Cinematic film still, photorealistic, shot on 35mm, fine film grain, ...`
- 冷调天气前缀：`overcast blue hour just before dawn, cold desaturated grey-blue palette, low-key, desaturated`
- 负向：`warm sunrise, golden light, orange sky, yellow sunlight, bright daytime, blue sky, oversaturated, illustration, painting, watercolor, anime, terraced fields, miniature, modern buildings, people, cat, animal, text, watermark, extra limbs, deformed paws`
- **本地 1024×576 的猫咪角色（2026-12-19 改为春季装束，旧「灰褐粗麻布破旧披挂/短剑」版本已废）**：`a one-year-old grey-brown tabby cat with white chest, white muzzle and four white paws, wearing a conical woven bamboo hat with chin cords, a pale sage-green linen shawl (sleeveless cape tied in a knot at the chest, frayed hem), a small woven bamboo basket on its back, and a one-foot short sword with dark wrapped hilt and wooden scabbard slung diagonally across its back`（English 描述比中文稳定）；负向加 `sleeves, trousers, shoes, cloak, winter coat`，**不要写 `hat, basket`**（它们是正式装束，F-29）

---

## 三、地形锁（ControlNet Canny）经验

1. **纯 ControlNet（无 IP-Adapter）时有效**：镜1 用 `plate_j1`→Canny(0.35/0.75)+CN 1.0 → 24–28s，崖右石阶、松竹、云海左的布局贴近原图（远镇/远江细节仍可能丢 → 提示词要写死“tiny town under cloud gap”，但仍常失败）。
2. **Canny 参数**：稀疏结构（镜1/镜5）用 `low 0.35 / high 0.75`、不模糊；密屋顶（镜4/镜9）**加 `ImageBlur radius 1`** 或放宽阈值，否则边缘过密。
3. **text2img + Canny 的坑**：在密屋顶板（镜9）上会把瓦片边缘读成**梯田/水田**（0.55 img2img + Canny 也出现梯田感）；纯 txt2img + Canny 对复杂城镇构图不稳。
4. **最稳的地形底稿：`img2img（VAEEncode 原图）+ denoise 0.38–0.42 + 冷调提示`，不用 Canny**：
   - 镜1 v4（denoise 0.38）保留崖壁石阶、云海、山下镇、远江，最接近镜1 且是真实感；
   - 镜4 v4 / 镜9 v4（denoise 0.42）保住镇子/屋顶/主街/江的布局，但**质感偏插画**（材料氛围后置 Seedream 无妨）；
   - 镜5 v2（CN 0.8）本身已像实景；v4 img2img 0.38 也不错。
   - 用 img2img 底稿 + Canny 双锁（0.55）→ 更容易变插画/梯田，不推荐。
5. **地形锁验收三层清单（F-28 后修订，缺一不可）**：
   - ① 单镜贴板还原：崖/石阶位置、镇/屋顶布局、主街走向、江河位置、远近层次；
   - ② **跨镜同物体并排对比**：镇、雾霭山、江各拉三联图逐一看——同一座镇必须同一套建筑语言（以最写实一张为母版），对向机位只允许左右翻转、不允许换建筑群；
   - ③ 全片光向罗盘：朝山上=右上光、朝山下/江面=左上光、对向机位反向。
   - 「材质氛围后置 Seedream」只豁免材质/氛围/颗粒，**不豁免建筑语言、体量尺度、方位关系**（结构性锚必须底稿阶段锁定）。

---

## 四、角色锁（IP-Adapter Plus SDXL）经验

1. **别用整张场景图当角色参考**：用 `镜6` 整图做 IP-Adapter（0.6–0.68）会把「岩台+云海+坐姿」一起带进来 → 压过 Canny，导致：镜1 丢石阶/镇、镜4 变岩台山坳、镜9 猫被屋脊挡只剩尾巴、镜5 前景变岩台。
2. **必须裁紧到只剩角色**：`ref_sangeng_char.png`（镜6 裁 x 0.52–0.83, y 0.10–0.95，595×918）→ 岩石/云海泄漏大幅下降。
3. **权重-地形权衡**：IP 0.60–0.68 + CN 0.75–0.8 → 角色强、地形丢；IP 0.55 + CN 1.0 → 地形准、角色小而虚/鬼影。**同一张图里两者不可能同时 100% 兼顾** → 走两阶段（见下）。
4. **VAEEncodeForInpaint 局部重绘（在闪电模型上）不可靠**：不管 denoise 1.0、steps 8→14、CFG 1.5→2.0、IP 0.72→0.9、蒙版放大，蒙版洞里只会生成周围纹理（屋顶/木板/岩石），**画不出猫**（IP-Adapter 对 inpainting 掩膜内引导弱）。不要在此烧时间；改用「抠像 + 合成」或训 LoRA。
5. **抠像合成（实测 100% 可控）**：
   - 用内置 `buddy-image-processing` 的 `matting`（一次成功，RGBA 透明底干净，猫+披挂+背剑完整；剑柄若被画框裁掉，用顶部像素沿斜率向上补 70px 渐变收尖）。
   - 合成：按底稿位置贴（1024×576 内猫高 150–205px）；左右翻转让猫面向画面兴趣点（镇/江/谷）；**接触阴影**（椭圆 1.05×0.18 猫尺寸、高斯模糊 12、黑 45–55% 不透明度）；**冷调上色**（乘 R0.86–0.90/G0.90–0.94/B0.98–1.0，降饱和到 0.72–0.92，镜5 剪影压到 0.62–0.72 亮度）。
   - 结果：角色位置/大小/可见性/姿势完全确定，地形像素零改动 → 「角色+地形」双达标；姿势用镜6 坐姿剪影（**不是蹲姿**，留待材质重绘或以后换素材）。
6. 若必须「AI 在指定位置生成角色」：优先考虑 **角色 LoRA（SDXL，租 4090 训 20–30 分钟）** 或先用纯 CN 出图再局部补；不要指望 Lightning + 8 步 + inpainting 一次到位。

---

## 五、标准两阶段流程（本地只做一致性底稿 → Seedream 5.5 做材质氛围）

**阶段 A：地形底稿**
- 已有实景/成图板：`LoadImage(plate) → ImageScale(1024×576, lanczos) → VAEEncode → KSampler(denoise 0.38–0.42, 8步, cfg1.5, dpmpp_sde/karras) → VAEDecode`，配冷调提示与负向；约 10–14s。
- 新机位/无板：`LoadImage→ImageScale→(ImageBlur1)→Canny(0.35/0.75)→ControlNetApplyAdvanced(CN 1.0)→KSampler(8步)`，约 24–26s；密屋顶慎用纯 CN（易梯田）。

**阶段 B：角色合成**
- `matting(ref_sangeng_char.png)` → RGBA 抠像 → PIL 按镜头缩放/翻转/冷调/接触阴影合成到阶段 A 底稿（脚本 `.workbuddy/composite_sangeng_local.py`）。
- 或角色强依赖时：IP-Adapter（裁紧角色，0.65–0.75）+ 地形 Canny 1.0，但只作草稿，不追 100%。

**阶段 C（后期交给 Seedream 5.5）**
- 把「本地成图 + 原始设定图」一起作为参考，Seedream 重做雨后初晴·通透材质、冷灰蓝低调、光向与空气感——本地只保证角色/地形/构图一致。

---

## 六、本次四镜结果（2026-12-19）

| 镜 | 阶段 A 底稿 | 三更合成 | 结果 |
|---|---|---|---|
| 镜1 | v4 img2img 0.38：崖右湿石阶/松竹/云海/山下镇/远江 ✓ | 石阶上侧坐望谷，高 205px，冷色 | P0 级（本地阶段） |
| 镜4 | v4 img2img 0.42：山坡镇/屋顶/石阶主街/右上云隙光/远山云带 ✓（略插画） | 左下屋脊侧坐望镇，高 180px | P0（材质留 Seedream） |
| 镜9 | v4 img2img 0.42：满幅湿瓦/S 主街/右江/低山 ✓（略插画，缺明显小船） | 左下屋脊侧坐望江，高 190px | P0（材质留 Seedream） |
| 镜5 | v2 CN 0.8：三弯江/层叠远山/前景松林 ✓（左上光偏亮） | 前景山脊背影望江，高 150px、压暗成剪影 | P0 |

失败资产留档（勿再踩）：`本地测试_镜*_三更地形锁_1024x576.png`（v1 IP 整图翻车）、`本地重做_镜*_三更_1024x576.png`（inpaint 翻车：镜1 白团、镜4 木板、镜9 糊块、镜5 岩石）。

### 6.1 镜4 v5：跨镜建筑语言统一 + 免费像素手术埋峰（2026-12-19 补）
- **背景**：F-28 暴露镜4（宫殿式山城）与镜9（黑瓦民居）是两套建筑语言。以镜9 为城镇母版重出镜4。
- **配方**：img2img 低噪 **0.42**（0.52 变体复发梯田病，见 F-26），正向全改 `plain wet dark-tiled farmhouses, rectangular black roof tiles in regular rows, grey plaster walls, one and two-storey common houses only`，负向追加 `ornate palace, multi-tier eaves, upturned curved eaves, red pillars, pagoda, visible rocky summit, tents`。
- **提示词到顶的实证**：0.42 低噪下原板**结构性元素（露头岩峰）提示词压不动**——v5a/v5c 两轮只换提示词，山形几乎不变。结构性锚要改只有两条路：更高 denoise（会梯田/漂移）或**像素手术**。
- **免费像素手术（雾化埋峰，实测有效）**：对峰值区域做①羽化椭圆蒙版（GaussianBlur 22-25）→②重度模糊雾层（GaussianBlur 38-45 + 提亮 1.06-1.10 + 降饱和 0.45-0.55）合成 →③横贯云带（图内云区取样铺 y92-175 再羽化）→④第二轮窄蒙版收残脊。两次手术后峰顶全埋入云海，镇子像素零改动。脚本内联在会话中，参数可直接复用。
- **结果**：`本地底稿_镜4v5_1024x576.png` + `本地成图_镜4_三更_v5_1024x576.png`（三更合成参数沿用 v4：h180/cx192/by544/flip/冷调）。同镇屋顶对比 `_对比_镜4v5_镜9_同镇屋顶.jpg`：建筑语言已收敛为同一套黑瓦民居，跨镜 PASS。
- **工程教训**：旧脚本 `run_stageA_fix49.py` 等带**模块级执行循环**，import 复用其 NEG/JOBS 会连带重新跑图（本次覆盖了 v3 历史底稿，幸为已归档失败版）。以后抽公共常量到独立 `common.py`，或复制常量不 import。

---

## 七、待办 / 不要做
- `comfyui_controlnet_aux` 深度预处理（装 6 个依赖）需用户放行；不启用前**不要用 depth ControlNet**。
- 不要用整张场景图做 IP-Adapter 角色参考。
- 不要用 Lightning 做 VAEEncodeForInpaint 放角色（会填成背景纹理）。
- 不要把 Seedream 的中文 7 标签、0.18 元/张、17–22s 速度、无 CFG 等经验搬来本地；反之亦然。


---

## 八、本地生图实验台 `run_lab.py`（2026-12-19 建，17 组实验的机制结论）

> 脚本：`F:/ComfyUI_Studio/run_lab.py`（批量 t2i/i2i 变量矩阵 + 自动三联总览 `*_sheet.jpg` + 客观指标 `*_metrics.json`：V=p99 亮度、S=平均饱和、L=平均亮度、warm=暖色像素%）；实验定义 `F:/ComfyUI_Studio/lab_*.json`；产物 `C:/Users/ASUS/WorkBuddy/2026-12-16-23-12-28/lab/`。**这套机制只属于本地 SDXL，不搬到 Seedream。**

### 8.1 确定性（先记住这条，能省一半电）
- 同 seed + 同参数重复跑：`mech_a_base` 与 `mech_i_repeat` 指标**完全一致**（V197.1/S23.5/L73.3/warm0.02）→ **本地 SDXL 同种子可复现**；"抽卡"只在换 seed 时才发生。要复现好图，记下 seed + 全参数；要探索构图，才扫 seed。

### 8.2 采样器 / 步数 / CFG
- `mech` 组（同 seed 20261361）：`dpmpp_sde+karras` 为基线（V197/S23.5/L73.3）；`euler_ancestral` 明显偏暗偏灰（V157.7/L66.2）且构图画糊；`dpmpp_2m` 更亮更平（L82.1、S18.5 掉饱和）；`steps 12` 略亮（L70.4）无质变；`cfg 1.0` 偏亮（L82.1）对比弱、`cfg 2.5` 对比强些但无大改。
- `cfgtest`：cfg 1.8→2.2→2.6→3.0 时 V 193.7→208.9→222.8→236.0、S 29.3→34.9→34.2→36.7、L 61.1→82.2→91.1→97.9 → **cfg 越高越亮越饱和越"炸"**，Lightning 的安全区仍是 **cfg 1.5–2.0**；cfg ≥2.6 画面过亮发灰白、失去 low-key。
- `j4v6b`：同 seed 换 `steps 16` 与 `cfg 2.0` 都只是略亮（V235/L96.7、V234.5/L86.3），不救构图。
- **结论：基线参数（8 步 / cfg 1.5 / dpmpp_sde / karras）就是最优，别乱调。**

### 8.3 img2img denoise 安全区（关键）
- `denoise` 组（板=lab_plate_j4y1，seed 20261401）：d22/d30/d36/d45/d55 指标几乎不动（V 213.7–215.4，S 29.7→23.1）→ 指标看不出差别，**要看图**；结合 F-26 的目检：**0.30–0.45 是安全区（保住布局）**，0.55 开始布局漂移，>0.5 密屋顶/山坡出梯田病（0.52 纯 img2img 无 Canny 也复发）。
- img2img + Canny 双锁（cn05=denoise0.6/CN0.5、cn10=0.75/1.0）：L 80.8/76.0 更暗但更糊，不推荐（F-26）。
- **结论：改构图走"换板/换提示词/像素手术"，不要靠拉高 denoise。**

### 8.4 负向与"短词过曝"
- `j4v6` 的 `negtest_warmpos` vs `negtest_warmpos_noneg`：正向故意写暖光词时，**有负向 warm=6.88%**，**无负向 warm=14.51%** → 负向压暖有效（压掉一半以上），但压不干净（正向写暖仍会漏暖）→ 冷调剧本正向就不要写暖光词。
- `mech_h_shortfront`（短词堆砌 `many separate pointed rock peaks in a row…`）→ L=101.8 全场最亮、画面发白；`t2i_v6_short` L=115.2 过曝发白 → **短词堆砌会过曝**；`weight` 组加括号权重（W1–W6）也只有轻度差异、不稳定 → **权重语法在 Lightning 8 步下基本无效，别指望 `(word:1.3)`**。
- `t2i_v4_zhangjiajie`（写 Zhangjiajie 风格石柱）→ 出张家界式高细石柱群，**不是"成排岩峰+鞍部"** → 风格名会带偏；`t2i_v7_townsmall` 云海+小村被画成粉紫晚霞（L104、warm0.52）→ 暖调先验顽固。
- **双主体 t2i 吞峰**：`t2i_v1/v2/v3`、`combo_A/B/C/E` 同时写"成排群峰 + 山下镇/河"时，模型总把镇/河放大、群峰吞掉或只留一两座 → **要"群峰板"就只写群峰+云海，镇另用 img2img 加**（这是后来 `addtown2` 路线成立的原因）。

### 8.5 已验证的成板路线（冷调公式）
1. **群峰空景板**（`peaks`/`q4`/`t2i_v6`）：正向只写 `a long range of many separate steep pointed rock peaks standing side by side in a row, dozens of jagged pinnacles and towers of different heights, deep saddles between them, overlapping ranks of blue-grey peaks receding into haze, white sea of clouds in the valley, overcast cold blue-grey dawn, photorealistic, 35mm, fine grain, low-key, desaturated` + 冷调前缀；负向 NEG_BASE（含 `warm sunrise, golden light, orange sky…illustration…terraced fields…miniature…cat, animal`）。
2. **群峰板 → 冷调 → img2img 加镇 → 冷调精修**：`addtown2` 用 `lab_pk3_cool.png`（群峰板先做冷调）做板、denoise 0.45–0.70 加镇（c45/c55/c62/c70），再 `refine4`/`refine4b` 用 denoise 0.28–0.45（可选 CN 0.4）精修；注意 `addtown2_c62` 目检会出**飞檐宫殿式屋顶**（与黑瓦民居母版冲突，不可直接用，需在正向压 `plain dark tile farmhouses`、负向加 `ornate palace, upturned eaves, red pillars, pagoda`）。
3. **冷调公式（像素级）**：全局降饱和 0.60 + 选择性压绿 0.62 + WB 微冷 + 曝光 0.986 + gamma 1.02（脚本 `.workbuddy/grade_j9_cool.py`）；本地 `lab` 里的 `*_cool.png` 即此公式产物；指标目标：V≈213–220、S≈20–25、L≈84–88、warm≈0。
4. **镜6 季装空景板**（`run_j6_plate2.py`）：`j6plate2_c`（近景左岩石平台+苔/枯草、谷中铺满云海、尖峰穿出、冷蓝灰）→ 镜像 `j6plate2_c_mirror.png` 把岩台挪右侧 → Pillow 合成季装抠像（`compose_j6_spring.py`，h=230/cx=760/bottom=350 → `lab/j6spring_comp_e.jpg`，猫在右三分之一、面朝左侧云海，斗笠/披肩/背篓/剑齐全）。**IP-Adapter 直接出季装猫（`run_j6_spring.py` 四版）装束正确但全是影棚浅灰背景、无场景 → 不可当镜6 成图，只能当"季装设定图"。**

5. **旧版镜6 空景板路线（逐像素保氛围，2026-12-19 午后）**：用户要「山的背景使用旧版镜头6 的云海/光照/半山感觉」→ **不要把整张旧镜6 喂模型重画**，而是 `run_j6_oldbg.py`：`LoadImageMask(plate mask red) + GrowMask(tapered_corners=False) + FeatherMask + VAEEncodeForInpaint(grow_mask_by 8..16) + ImageCompositeMasked(dest=origin, mask=feather)`，denoise 0.80–1.0（纯重绘蒙版内），**蒙版外像素原样保留**。要点：① `FeatherMask` 自己的 mask 必须接 `GrowMask` 输出，别自环；② `GrowMask` 必须显式传 `tapered_corners`（默认 true 也校验要传）；③ 蒙版要盖全「剑鞘/披挂下摆/尾巴」——漏一块会在石面留残桩（j6bg_b 的椭圆石桩即此，再补蒙版 `run_j6bg_v2.py` 修掉）；④ 5 个 job 里 `d/e` 同时写 `GRID + FRONT` 想直接出「季装猫+场景」，结果猫仍被背景吃掉/画成旧猫 —— **要角色就另走 Pillow 合成，不要指望 inpaint 提示词带出角色**。
6. **旧板 → 16:9 山背景板延展**：`run_j6bg_v5.py` 取空景板上 300 行 + 下 276 行反射填充 + 蒙版 y≥262 inpaint 续「云海深谷」→ 裁掉左右 6px/上下 8px 边缘暗条 → 再裁左缘 26px 亮条；镜像即得右上光版。**延展板四周会带黑色/暗边，交付前必须裁边并复核均值**（`j6bg4` 全版重绘会丢「半山」感，裁上带+延展更稳）。
7. **旧山背景板加镇（镜4 v7）**：山背景板右上光版做板 → 下部蒙版 inpaint 画镇（denoise 0.92–1.0，蒙版 y≥410 或左下斜三角）→ 出的屋瓦常带「金属发白」→ 第二轮**只在镇区蒙版**（y≥400）低噪重绘（denoise 0.86–0.93，正向 `matte dark grey clay tile roofs … no metal`、负向 `metal roof, tin roof, corrugated iron, silver roof, shiny metal`）把瓦压成哑光青黑陶瓦。**低 denoise（0.42–0.50）在镇区精修里画不动**（会整块糊成灰板），精修也要用 0.86+。
8. **旧空景板 + Pillow 合成季装角色（镜6 新版）**：`compose_j6_oldbg_v2.py`：冷调三通道 0.86/0.90/1.00 + 降饱和 0.88 + 亮度 0.94 + 对比 1.10；**alpha 向右下偏移 3px 与原 alpha 相减取左上边缘**当轮廓光带（`ImageChops.shift/subtract`，色 205,220,235），两层柔化椭圆接触阴影（偏右下，光自左上）。

### 8.7 构图控制三件套实测（2026-12-19 下午 · `run_comp_lab.py` / `run_comp_inp.py`）

> 实验台：`run_comp_lab.py <jobs.json>` 支持 `region`（ConditioningSetArea 多区）/ `t2i_cn` / `i2i` 三模式；`run_comp_inp.py <jobs.json>` 做「山带板 + 下半部蒙版 inpaint 出镇」的拼装。产物 `lab/comp*/`、`lab/band*/`。目标：让本地能按意图自由出「成排群峰 + 云海 + 挂坡镇 + 江」。

1. **区域条件 ConditioningSetArea（最有效，用来"定点摆构图"）**：全局 CLIP + 每区一条 `CLIPTextEncode → ConditioningSetArea(width,height,x,y,strength)` → `ConditioningCombine` 链式合并 → EmptyLatent 1024×576、denoise 1.0。注意：`width/height` 是**像素**，不是 0–1，且窗口固定 1024×576 坐标系。
   - 只给上部区域（y=0,h≈330–350）写群峰 → 能稳定出**成排独立尖峰、深鞍部、多排渐远**（`comp1_r1`、`band1_pk1`、`band2_q3`）；`band1_pk1` 是到目前为止最干净的「群峰山带板」（偏冷灰蓝、无雪、云带+谷底云海）。
   - 云海区（y≈260,h≈170）站在群峰区下方 70–90px 重叠，云会自然切在峰腰；重叠太多云太厚、雾太重（`comp1_r2/r3`）。
   - **同图一次写「群峰+云海+镇区」还行，但镇区只要权重稍高就把群峰吞掉/镇变近景大屋**（`comp1_r1` 镇区糊烂）；`band3_s1`（群峰 h330 + 云带 + 镇 h158）能同时站住三层，但镇仍是「一个贴在半山的小村」，不是"远镇带"。
2. **拼装法（推荐的自由构图路线）= 区域条件出「群峰+云海」山带板 → `run_comp_inp.py` 在下部用波浪形蒙版 inpaint 贴远镇**：蒙版下沿做成起伏折线（如 `[[0,392],[120,384],[280,396],[330,430],[330,576],[0,576]]` 这种），denoise 0.95、blur 14–16；出镇后若两侧枯枝/亮绿树碍眼，再开第二轮只涂两侧的蒙版，用「dark bamboo groves and chestnut forest, cold blue-grey morning shadow, muted dark green foliage」改成冷调竹林，左下角再单独一遍 `a calm pale grey-blue river curving along the lower left edge… tiny wooden ferry dock` 补江。`comp14_m1` = 目前最完整的「成排群峰（7 座尖峰+雾带+云海+谷底低丘+挂坡 S 形黑瓦镇带）」（镜4 v8）。
   - **关键坑：镇带越靠上（y 越小）越出"近景大屋顶"**；要"远"就把蒙版压到 y≥392–470 的窄带、提示里写 `seen from very high above, far below, tiny roofs, small and distant`，负向加 `close-up roofs, large roofs in foreground, big houses, near view of houses`。
   - 镇带提示必须一直带 `cold blue-grey colour grade, matte clay surfaces, no metal` + 负向 `white walls, cream walls, orange walls, metal roof, tin roof, silver roof, shiny metal … bright green foliage, vivid green, sunny trees` —— 不带就会出"暖墙+鲜绿树+发白瓦"（`comp9_f1/f3`）。
   - 镇区远景的屋瓦在 1024 下不会被识别成"金属"，是距离糊成亮灰；改成 `matte dark grey clay tile roofs, dark timber plank walls, pale grey earth walls` + 冷调即可（不必再上 j4old3 那套哑光瓦精修）。
3. **草图 + Canny ControlNet（`t2i_cn` / `i2i` + cn）**：能沿草图摆构图，但**会照抄峰形**——等腰三角尖峰会被读成「松树林/尖锥林」（`comp2_sk_a` → 像松树林+雪原）；把草图峰形改成带肩部的不规则岩峰（`peak(d,cx,base,h,halfw,col)` 带肩+三排 `ridge_row` + 波浪云海 + 小瓦顶+折线主街+左下江，`comp_sk5_a.png`）后好一些（`comp4_sk5_t2i_cn07/05`），但仍偏"概念草图拼贴"。**结论：草图 CN 只适合"定大块位置（山/云/镇/江各占哪块）"，不适合直接出成图。**
4. **深度图 ControlNet（`controlnet-depth-sdxl-1.0-fp16`，近亮远暗灰阶）三版全失败**（`comp3_dp_t2i_08/06`、`dp_i2i_085`）：出图照抄灰阶三角块、发黑或整图失真 → **深度 CN 不在本机路线里用**。

### 8.8 电影级材质 50% 路线（4x 放大 + 低噪精修 + 电影调色，2026-12-19 下午）

> 脚本：`run_upscale.py <cfg.json>`（`UpscaleModelLoader(4x-UltraSharp.pth) → ImageUpscaleWithModel → ImageScale(lanczos) → 可选 SDXL 低噪 i2i → 再放大 → ImageScale(1920×1080)`，之后 Pillow `ImageEnhance`+`tint`+Pillow 锐化+颗粒）；`cine_grade.py <src> <dst> [--vig][--grain][--s_amt][--hl][--soft]` 做 S 曲线/阴影冷青高光微暖/暗角/细颗粒/轻 halation。

1. **4x-UltraSharp 下载**：`https://hf-mirror.com/lokCX/4x-Ultrasharp/resolve/main/4x-UltraSharp.pth`（66.9 MB，约 80s）放 `F:/ComfyUI_Studio/models/upscale_models/`；ComfyUI 免重启即识别（`UpscaleModelLoader` options 含它）。1024×576 → 4x → 缩 1920×1080 约 **7.5s**（6GB 不 OOM）。
2. **纯放大+锐化+颗粒**（`up_j4v8_a`）：岩壁/瓦片的细纹理明显变实（100% 对比：岩壁出现石纹、瓦垄变清晰），但本质是"插值+锐化"，细节不会无中生有 → 只能算"材质 30%"。
3. **放大 → 缩回 1024 → 低噪 i2i 0.28–0.34 → 再放大**（`up2` / `up_j4v8_d28/d34`）：**能把石纹和屋瓦颗粒"长"出来**（0.34 版镇区瓦面纹理与岩峰裂隙已明显比纯放大更像实拍），是当前材质最高一档；但 0.34 稍有一点点改形（个别屋顶边缘被重画），**0.28–0.30 是安全区**。跑一次约 22–27s。
4. **放大 → 缩回 1536×864 → 低噪 0.30 + Canny CN 0.45（end 0.6）**（`up3/up_j4v8_m15`）：44s、能跑但 6GB 吃紧，且 1536 下 CN 会把 1024 的瓦片边线锁僵、细节偏"描边"→ **不优于 1024 档，除非以后显存富裕再试**。
5. **`mid` 尺寸**：`run_upscale.py` 的 `detail` 模式先缩回 `mid`（默认 1024×576）再 i2i，避免 6GB 在 1920 尺寸 VAE 编码 OOM；精修后再 4x 放大回 1920×1080。
6. **`cine_grade.py` 默认参数**：`--vig 0.18 --grain 0.007 --s_amt 0.11 --hl 0.03 --soft 0.12` → 画面出现"胶片感"（暗角收边 + 阴影青 + 高光微暖 + 极轻 halation），`up_j4v8_1080_grade` 对比 1024 底稿是肉眼可见的"材质+质感"升级；`--s_amt` 别超 0.15、`--grain` 别超 0.012（会脏）。
7. **放大版同样吃"冷调/青蓝"**：放大后的 1080p 比 1024 更"透"，所以成品统一做「4x 放大 →（可选低噪 0.30）→ 锐化 alpha 0.45–0.50 → contrast 1.04 + tint [0.99,1.00,1.02] → cine_grade」一套流水线。
8. **已出 1080p 成图**：`本地成图_镜4v8_群峰成排_1920x1080.jpg`（=镜4 v8 底稿升级）、`本地成图_镜6_季装_1920x1080.jpg`、`本地成图_镜5v6_1920x1080.jpg`、`本地成图_镜1v6_1920x1080.jpg`；镜4 进化对比 `雾霭山_镜4v8_构图与材质进化对比.jpg`（v6y1 / v7 / v8 1024 / v8 1080p）——**这是"材质 50%"的验收样张**：远景群峰岩质、云海层次、镇区屋瓦与树冠细节都过了"像实拍"的线；人物/特写级面部材质仍需云端 Seedream 5.5（本地只到"中远景胶片感"，到不了"特写级毛发/皮肤"）。

### 8.9 本地路线的边界（写死，2026-12-19 下午修订）
- 本地 SDXL 负责：**角色（装束/毛色）+ 地形/构图 + 中远景材质（放大/低噪/调色后到"胶片感"）**；特写级毛发/皮肤/材质氛围仍后置 Seedream 5.5。
- 已能做到（本轮验收）：按意图自由摆「成排群峰 + 云海 + 挂坡镇 + 江」的构图（区域条件 + 蒙版拼装，`comp14_m1`/镜4 v8）；1024 底稿放大到 1080p 后达到"中远景电影级材质 50%"（岩质/云层/瓦顶/树冠像实拍）。
- 仍做不到（别硬攻）：① 一步 t2i 同时把群峰+云海+镇+江+主街全写对（要分步：区域条件出山带 → 蒙版拼装镇/江）；② 深度 CN 构图；③ 草图 CN 出成图（只定大块位置）；④ 特写级材质（本地只到"中远景胶片感"）；⑤ 整张场景图 IP-Adapter、inpaint 放角色（F-24/F-25）。

> 2026-12-19 晚补：本地另有两台引擎，台账各自独立——**MiniMax H3-Image ncnn-vulkan**（6 步高材质、13–18 分钟/张、无负向/无蒙版/尺度词钝感）见 `h3-ncnn.md`；**Blender 3D 地图/白模 → Seedream 5.5 补材质**见 `blender-3d-map.md`。SDXL 仍是快速迭代、构图底稿与小蒙版修补的首选。
