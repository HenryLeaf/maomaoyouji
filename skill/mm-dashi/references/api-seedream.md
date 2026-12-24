# 火山方舟 Seedream 5.5 / 5.0 API 与 ComfyUI 节点参考

## 基础信息

- 端点：`POST https://ark.cn-beijing.volces.com/api/v3/images/generations`
- 鉴权：`Authorization: Bearer <ARK_API_KEY>`（Ark Key 46 位，`ark-` 开头，5 段；少截一段会 401）
- 站点/地域：`cn-beijing`
- 请求头：`Content-Type: application/json`；脚本建议加 `Connection: close` 规避长连接被重置
- 模型 ID：
  - `doubao-seedream-5-5-261028` —— 主力，多轮编辑稳，0.05 输入 + 0.13 输出元/张起（≤261 万像素档，1920×1080 在此档）
  - `doubao-seedream-5-0-pro-260628` —— 次选，约 0.30 元/张起；唯一支持 `optimize_prompt_options.mode="fast"`
  - `doubao-seedream-5-0-flash-260915` —— 草稿/构图验证，约 0.12 元/张
- 限流：5.5 约 50 IPM（每分钟请求数）；批量脚本并发 2–4 即可。

## 请求参数

| 字段 | 类型 | 说明 |
|---|---|---|
| `model` | string | 必填，模型 ID |
| `prompt` | string | 必填，中文建议 ≤300 字（见 `prompt-system.md`） |
| `image` | string[] | 可选，参考图：URL 或 `data:image/jpeg;base64,...`；总数 ≤10 张。1 张 = 图生图/编辑，多张 = 多参考编辑 |
| `size` | string | 像素 `WxH`，总像素 921600–8294400（即 1280×720 ～ 2880×2880）；或档位 `1K/1.5K/2K`；`auto` 仅图层拆分可用。不传按 2K |
| `response_format` | string | `b64_json`（内嵌，推荐）或 `url`（24h 链接） |
| `output_format` | string | `png` / `jpeg`；5.5 默认 png；`jpeg` + `transparent` 非法 |
| `background` | string | `opaque` / `auto` / `transparent`；透明需 png 输出 RGBA；5.0 Pro/Flash 图生 RGBA 要求输入带透明通道 |
| `watermark` | bool | 默认 true 会加角标，出图一律传 `false` |
| `optimize_prompt_options.mode` | string | `standard`（默认，质量高）/ `fast`（仅 5.0 Pro）；5.5 只发 `standard` |
| `safety_identifier` | string | 可选，终端用户标识，英文 ≤64 字符；单账号留空 |
| `layer_decomposition` | bool | 图层拆分：1 底图 + 多张透明 PNG；需恰好 1 张参考图，且 `size` 必须是档位（`1K/2K/auto`），且不传 `background` |
| `layer_decomposition_options.max_images` | int | 仅 5.5，2–100，默认 30；按该值预扣额度 |
| `layer_decomposition_options.text_recognition` | bool | 仅 5.5，返回富文本 OCR |

**不存在的字段**：`seed`、`negative_prompt`、`guidance_scale`（发了没用或报错）。
**仅 Seedream 4.0 支持的字段**：`sequential_image_generation`、`sequential_image_generation_options`、`stream`（5.5/5.0 不发）。
**「一次出多张」**：API 无 `count` 字段，客户端循环调用 N 次。

## 最小可用请求体

```json
{
  "model": "doubao-seedream-5-5-261028",
  "prompt": "【风格】...",
  "image": ["data:image/jpeg;base64,..."],
  "size": "1920x1080",
  "output_format": "png",
  "background": "opaque",
  "response_format": "b64_json",
  "watermark": false,
  "optimize_prompt_options": {"mode": "standard"}
}
```

## 客户端三条防坑

1. `body` ≤ 2MB：参考图先压 `JPEG q85`、最长边 1536–2048（`Image.thumbnail`）；透明素材用 PNG 优化。示例：1330×1773 PNG 原图 2.96MB → base64 请求体 3.8MB 会被中途重置；压完 371KB → 0.48MB 成功。
2. 任何提交失败都先停，查任务状态和账单。429 核对额度和限流，网络中断或 5xx 不能推断服务未接收。禁止自动重提。
3. 打印每次的：字数、body 体积、参考图数量、耗时、HTTP 状态，便于算账与复盘。

## 报错速查

| 现象 | 含义 | 处理 |
|---|---|---|
| HTTP 401 `AuthenticationError` | Key 不完整/失效 | 检查 46 位完整；节点 `api_key` 框会覆盖 `config.json`，框留空 |
| HTTP 404 `ModelNotOpen` | 账号未开通该模型（报错含账号 ID） | 到方舟开通管理开通；换 5.0 Flash 验证 Key 是否健康；注意别混淆 Seedance（视频） |
| HTTP 429 `SetLimitExceeded` | 「安心体验」限额/账号限流用尽 | 不是你或提示词问题；调限额或关闭安心体验（按量计费，不可逆，需用户决定）；脚本降并发 |
| `ConnectionResetError 10054` | 请求体过大/弱网被掐 | 压参考图到 ≤0.5MB、`Connection: close`、减少同时并发 |
| HTTP 400 参数类 | 字段冲突 | 校验：jpeg+transparent、fast+非 Pro、图层拆分非单参考图或 size 非档位、safety_identifier >64、prompt 空 |
| `HTTP 400` 常见内容违规 | 触发内容审核 | 改写敏感词，不要原样重试 |

## ComfyUI 自定义节点（本机）

- 插件目录：`D:\ComfyUI\custom_nodes\comfyui_ark_seedream\`
  - `ark_seedream.py` 注册节点 `ArkSeedreamGenerate`（分类 `Ark API`）
  - `config.json`：`{"api_key": "..."}`，节点「方舟 API Key」输入框留空即可自动读取
  - Key 读取顺序：节点输入框 → 环境变量 `ARK_API_KEY` → `config.json`
- 工作流：`D:\ComfyUI\user\default\workflows\ArkSeedream标准版.json`（3 节点：LoadImage → ArkSeedreamGenerate → SaveImage）
- 节点 14 个控件（显示中文名后内部仍是英文 API 字段），参考图输入 10 个口 `image`…`image10`
- 节点已内置拦截：`jpeg + transparent`、`fast + 非 Pro`、图层拆分条件、`safety_identifier` 超长
- 默认参数：模型 5.5 / 尺寸 `1920x1080` / 张数 1 / png / opaque / b64_json / 水印关 / standard
- 改了插件代码或默认值：需重启 ComfyUI；改了工作流文件：Ctrl+F5 后重开工作流

## 原始 Key 管理

- 写入 `config.json` 后**不要把 Key 贴进对话/工作流 JSON**。
- 工作流 JSON 里保存的 `api_key` 为空（Key 不落盘到工作流）。
- Key 曾在聊天里出现过就提醒用户：跑通后到控制台重置并替换 `config.json`。
