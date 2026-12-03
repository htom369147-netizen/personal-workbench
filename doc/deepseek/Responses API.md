# Responses API

```http
POST https://api.deepseek.com/responses
```

以 OpenAI Responses API 格式创建模型响应。

> 该 API 是**无状态**的：服务端不存储响应与会话。多轮对话需要客户端在每次请求的 `input` 中回传完整对话历史。详细说明（含完整的参数兼容性表）请参考 Responses API 指南。

---

## Request

`application/json`

### Body 参数

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `model` | string | ✅ | 模型 ID：`deepseek-flash` 或 `deepseek-v4-pro` |
| `input` | string \| object[] \| null | ⚠️ | 模型输入；与 `instructions` 至少传一个 |
| `instructions` | string \| null | ⚠️ | 系统级指令，作为上下文中第一条 system 消息；与 `input` 至少传一个 |
| `reasoning` | object \| null | | 思考模式配置 |
| `max_output_tokens` | integer \| null | | 响应可生成的 token 数上限，含可见输出 token 与思维链 token |
| `stream` | boolean \| null | | `true` 时以语义化流式 SSE 事件返回 |
| `temperature` | number \| null | | 采样温度，0–2，默认 1；思考模式下不生效 |
| `top_p` | number \| null | | (0, 1]，默认 1，temperature 的替代方案 |
| `text` | object \| null | | 文本输出配置 |
| `tools` | object[] \| null | | 模型可能调用的工具列表，名称必须唯一 |
| `tool_choice` | string \| object \| null | | 控制模型调用工具的行为 |
| `top_logprobs` | integer \| null | | 0–20，每个输出位置返回概率 top N 的 token 及其对数概率 |
| `user` | string \| null | | 自定义终端用户标识，字符集 `[a-zA-Z0-9\-_]`，最长 512 |

### `input`

既可以传纯字符串（视作一条 user 消息），也可以传输入 item 列表。

- 支持的 item 类型：`message` / `function_call` / `function_call_output` / `custom_tool_call` / `custom_tool_call_output` / `reasoning` / `web_search_call`，其他类型会被忽略
- 消息角色支持 `user` / `assistant` / `system` / `developer`（`developer` 视同 `user`）
- 使用 `deepseek-flash` 时：`user` / `developer` 消息 item 以及 `function_call_output` / `custom_tool_call_output` item 的 `output` 中支持 `input_image` 内容块
- `system` / `assistant` 消息中的图片将返回 400 错误
- 不支持文件输入

### `reasoning`

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `effort` | string | `none` / `low` / `high` / `max` |

- `none` 关闭思考模式；`low` / `high` / `max` 开启思考模式
- 不传时使用模型默认的思考行为（默认开启）
- 兼容映射：`minimal` → `low`，`medium` / `xhigh` → `high`

### `stream`

- `true` 时以语义化的流式 SSE 事件返回
- 最后一个事件是 `response.completed` / `response.incomplete` / `response.failed`（**没有** `data: [DONE]` 消息）
- 完整事件列表请参考 Responses API 指南

### `temperature` / `top_p`

- `temperature`：越高（如 0.8）输出越随机，越低（如 0.2）越集中确定；思考模式下不生效
- `top_p`：调节输出随机性的替代方案；仅思考模式生效，有效范围 0.95–1.0，低于 0.95 按 0.95 处理；非思考模式恒为 1.0，传入值被忽略

### `text.format`

输出格式：

| `type` | 说明 |
| --- | --- |
| `text` | 默认，纯文本输出 |
| `json_object` | JSON 模式 |
| `json_schema` | 结构化输出，输出符合给定的 JSON Schema |

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `type` | string | `text`（默认）/ `json_object` / `json_schema` |
| `name` | string | schema 名称，`json_schema` 时必填 |
| `schema` | object | 输出必须符合的 JSON Schema，`json_schema` 时必填 |

### `tools`

- 函数名必须非空、不超过 128 字符、匹配 `^[a-zA-Z0-9_-]+$`，且所有工具名称唯一
- 支持 `function` 工具；`web_search` 仅 `deepseek-v4-pro` 支持，其余内置工具类型会被忽略

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `type` | string | `function` / `custom` / `web_search` |
| `name` | string | function / custom 工具的名称；custom 工具必须为 `apply_patch` |
| `description` | string | function 工具的功能描述，供模型理解何时及如何调用 |
| `parameters` | object | JSON Schema 描述的入参；省略则表示无参函数 |

### `tool_choice`

| 取值 | 说明 |
| --- | --- |
| `none` | 不调用任何工具，直接生成消息 |
| `auto` | 默认，模型自行选择生成消息或调用工具 |
| `required` | 必须调用一个或多个工具 |
| `{"type": "function", "name": "my_function"}` | 强制调用指定工具 |

### `user`

- 用于区分业务侧用户身份以进行内容安全审核
- 也可用于 KVCache 隔离与调度隔离
- 请勿在其中包含用户隐私信息

---

## Response

`200 OK`，返回一个 response 对象。

### 顶层字段

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | string | 响应的唯一标识符 |
| `object` | string | 固定为 `response` |
| `created_at` | integer | 响应创建时间，Unix 时间戳（秒） |
| `status` | string | 响应状态：`in_progress` / `completed` / `incomplete` / `failed` |
| `error` | object \| null | 失败时的错误对象，含 `code` 和 `message` 字段 |
| `incomplete_details` | object \| null | 响应不完整的原因详情 |
| `model` | string | 生成该响应的模型 |
| `output` | object[] | 模型生成的输出 item 列表 |
| `usage` | object | token 用量统计 |

### `incomplete_details`

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `reason` | string | `max_output_tokens` / `content_filter` |

### `output[]`

思考模式下，思维链以 `reasoning` item 的形式在 `message` item 之前返回；函数调用以 `function_call` item 返回。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `type` | string | item 类型：`message` / `reasoning` / `function_call` / `custom_tool_call` / `web_search_call` / `tool_search_call` |
| `id` | string | item 的唯一 ID |
| `status` | string | item 状态：`in_progress` / `completed` / `incomplete` |
| `role` | string | 用于 `message` item，固定为 `assistant` |
| `content` | object[] | `message` item 为 `output_text` 内容块列表；`reasoning` item 为 `reasoning_text` 内容块列表（明文思维链） |
| `call_id` | string | 用于 `function_call` / `custom_tool_call` / `tool_search_call`，回传工具结果时的标识符 |
| `name` | string | 用于 `function_call` / `custom_tool_call`，要调用的函数或 custom 工具名称 |
| `arguments` | string | 用于 `function_call`，模型生成的入参（JSON 格式）。模型不总是生成有效 JSON，且可能虚构未定义的参数，**调用前请在代码中校验** |

`content[]` 内容块：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `type` | string | `output_text` / `reasoning_text` |
| `text` | string | 文本内容 |

### `usage`

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `input_tokens` | integer | 输入 token 数 |
| `output_tokens` | integer | 输出 token 数 |
| `total_tokens` | integer | 总 token 数（输入 + 输出） |
| `input_tokens_details.cached_tokens` | integer | 命中上下文缓存的输入 token 数，参考「上下文硬盘缓存」 |
| `output_tokens_details.reasoning_tokens` | integer | 模型生成的思维链 token 数 |
