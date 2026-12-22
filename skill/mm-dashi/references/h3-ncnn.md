# MiniMax H3-Image 本地 ncnn-vulkan 台账（h3-ncnn）

> ⚠️ **模型隔离**：本文件只记 **MiniMax H3-Image 的 `h3image-ncnn-vulkan` 本地移植**。它与 Seedream 5.5（云端付费）、RealVisXL Lightning（本地 SDXL）是三种不同模型：参数、速度、行为、修法各自独立，不互套。
> 实测机：RTX 3060 Laptop 6GB / RAM 15.6GB / Windows（2026-12-19）。

---

## 一、定位与一句话结论

- 来源：`github.com/nihui/h3image-ncnn-vulkan`（Apache-2.0；权重 HF `nihui-szyl/h3-image-ncnn`）。本机权重 `D:/h3image/models/h3image`（约 **92.94GB**，SHA_OK，ModelScope 11.5MB/s 下完）。
- 能力：**文生图 + 参考图指令式编辑（≤10 张，`<Picture 1>` 引用）**；BF16 全精度、6 步原生调度。**无负向（`-n` 不支持）、无蒙版 inpaint、无传统 img2img、无 LoRA**。
- 6GB 显存能跑（1024²/2048² 档都行），但**瓶颈是 40GB transformer 从磁盘流式读取**：每步约 100s、与分辨率关系不大；6GB 显存只缓存 ~2.4GB。本机最快约 **9 分钟/张**，全尺寸 6 步常见 **13–18 分钟/张**。
- **适合**：中远景材质/光影样张、参考图编辑换季换光；材质上限明显高于 SDXL。
- **不适合**：快速试错、精确构图/尺度控制（对 `tiny/far` 钝感）、局部小蒙版修补。构图尺度必须靠参考图、3D 白模、后期裁切，或交 Seedream 补材质。**不是 Seedream 的省钱替代，而是零 API 费的"慢速高材质"另一条轨。**

---

## 二、环境与运行（本机实测）

| 项 | 值 |
|---|---|
| 可执行文件 | `D:/h3image/h3image-ncnn-vulkan-20261118-windows/h3image-ncnn-vulkan.exe` |
| 权重目录 | `D:/h3image/models/h3image`（约 92.94GB：transformer / text_encoder / vision / vae / processor） |
| 临时目录（**必须指 E 盘**） | `TMPDIR=E:/h3image_tmp`、`TEMP=E:/h3image_tmp`、`TMP=E:/h3image_tmp` |
| 缓存目录 | `E:/h3image_cache`（`--cache-dir`，`--cache-size 1024`） |
| 包装脚本 | `D:/h3image/run_h3.sh`（设上述环境变量并调 exe） |
| 提示词/输出 | `D:/h3image/prompts/*.txt`、`D:/h3image/out/` |
| 日志 | `D:/h3image/gen_*.log`（记录 text encoder / transformer / vae decoder / total 毫秒数） |

**默认全尺寸 6 步命令形态**：

```bash
bash D:/h3image/run_h3.sh <prompt.txt> <out.png> <W> <H> <seed>
# 脚本内部：-m D:/h3image/models/h3image -p "$PROMPT" -o "$OUT" -s "${W},${H}" -r "$SEED"
#           --ram-budget 8600 --vram-budget 5000 --rough-mode 0 --cache-dir E:/h3image_cache --cache-size 1024
```

**快速试错档（912×512）**：已下 4/5 步条件库（steps4 232MB、steps5 291MB）；命令形态 `bash run_h3.sh <prompt> <out> 912 512 <seed> -l 4 --rough-mode 3`。`-l 2` 不可用（无 2 步条件库，需另下约 26GB fixed-build producer）。

**实测耗时（本机）**：

| 配置 | 耗时（日志 total） | 说明 |
|---|---|---|
| 1920×1080 全尺寸 6 步，首跑 v11 | 约 18.3 分钟（1100.8s） | text encoder 282.9s + transformer 669.5s（模型冷加载） |
| 1920×1080 全尺寸 6 步，v11c（有缓存） | 约 12.95 分钟（777.2s） | text encoder 仅 0.1s（命中缓存）+ transformer 638.4s |
| 912×512 快速 4 步，v11b | 约 9.1 分钟（547.8s） | transformer 411.0s |
| 912×512 快速 4 步，新提示词 v11c | 约 16.25 分钟（974.9s） | text encoder 430.1s 冷启动 |
| 912×512 快速 4 步，新提示词 v12 | 约 21.1 分钟（1268.5s） | text encoder 585.2s + transformer 411.1s |

> 结论：换新提示词时 text encoder 是主要变数；同一提示词/前缀缓存命中能省 3–9 分钟。**别把"9 分钟/张"当稳定承诺。**

---

## 三、模型行为与 镜4 v11 系列实测（2026-12-19，雾霭山）

提示词写法：`D:/h3image/prompts/j4v11_h3*.txt` 为英文、分段标签式（`[Camera and scale] [Town] ...`，约 5KB），比短句堆砌稳。**无负向词**，排除意图必须改成正向描述（如"哑光旧陶瓦、不是新瓦"仍会被部分理解，但压不住时需参考图/后期）。

| 版本 | 配置 | 判读 |
|---|---|---|
| v11 首版（seed 20261219） | 1920×1080 全尺寸 6 步 | 地形/云雾/群峰/左右环抱/右上来光/雨后初晴 **全对，材质远胜本地 SDXL**；FAIL：①镇太大太近（应 1–2% 半隐、画框下 1/4）②瓦是鲜亮金属蓝、行列整齐像厂房（Canny 式重复纹理，违反冷青黑陶瓦）③远峰等距同形似桂林复制 ④左山脊云雾像烟。 |
| v11b 快速稿 | 912×512 快速 4 步 | 仅作构图试稿；四步 rough 稿瓦面有紫蓝格纹伪影，不定稿。 |
| v11c 全尺寸 | 1920×1080 全尺寸 6 步 | **峰形最自然**、左右岩脊带松、云海缠腰；仍存：镇占下 1/3 非极远、瓦面有格纹/紫蓝纹伪影、墙偏土黄/灰白墙不净。 |
| v12 快速稿 | 912×512 快速 4 步 | 已出 `j4v12_fast.png`；`prompts/j4v12_h3.txt`，作为后续参考图/白模路线候选，未定稿。 |

**可复用模型行为规则**：

1. **对尺度词钝感**：提示词把 `tiny/far/bottom fifth` 重复 4 次，镇子仍占下 35%。→ H3 不适合"文字锁远镇"；要构图就先给参考图/白模，或后期裁切/蒙版压小。
2. **瓦面先验=金属/新瓦/规则网格**：默认容易出鲜亮蓝金属瓦、等距屋列、四步 rough 还会带紫蓝格纹。→ 正向写哑光青黑旧陶瓦、瓦垄各异、苔痕风化、错落不齐，且最好给旧瓦参考图；仍压不住就交 Seedream 补材质或后期压色。
3. **群峰先验=等距同形**：易出桂林式复制阵列；v11c 峰形已较自然（岩脊带松、左右岩脉环抱、云海缠腰）→ 峰形/云海/材质可用；构图与镇尺度另修。
4. **4 步 rough 只做试稿**：快但瓦面伪影明显、且换新提示词仍可能 16–21 分钟；定稿一律 6 步全尺寸。相同 seed/参数可复现，用作对照实验记下 seed。
5. **不能做的**：`-n` 负向、mask inpaint、局部低噪精修、LoRA。局部修补继续走 SDXL 小蒙版或 Seedream。

---

## 四、推荐工作流（何时上 H3、何时不上）

1. **要"最高本地材质样张"、能等 15 分钟左右**：用 H3 6 步全尺寸出候选；先写英文分段提示词，只求材质/光影/群峰自然度，不指望它一步把镇缩到 1–2%。
2. **构图/尺度是硬约束**：优先 `3D 白模/草图 → Seedream 5.5 补材质`（见 `blender-3d-map.md` §二：白模锁江/镇/山三层，Seedream 只做材质不改构图），或把已定构图图作为 H3 参考图做"指令式编辑"。
3. **快速迭代/小修**：继续用 SDXL（约 10–28s/张）做底稿与小蒙版；H3 不参与逐块修补。
4. **费用**：本地 H3 不收 API 费，只花电费/时间/磁盘；Seedream 5.5 仍按张计费（单参考约 0.18 元）。

---

## 五、常见坑（详见 failure-log F-37/F-38）

- 临时目录留在 D 盘 → 30 秒写满 30GB → `reserve weight file failed`。必须 `TMPDIR/TEMP/TMP=E:/h3image_tmp`。
- `--ram-budget 7400 --vram-budget 4600` 是早期试探值；当前 `run_h3.sh` 用 `8600/5000`，以脚本实际值为准。
- 禁止把快速档 4 步 rough 当定稿；禁止指望 H3 的 `tiny/far` 词把镇变小。
- 权重约 93GB，D 盘空间不足时不要下；先确认磁盘余量与 SSD 读速。
