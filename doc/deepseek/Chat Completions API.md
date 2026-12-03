# Chat Completions API

```http
POST https://api.deepseek.com/chat/completions
```

根据输入的上下文，让模型补全对话内容。

---

## Request

`application/json`

### Body 参数

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `messages` | object[] | ✅ | 对话的消息列表，长度 >= 1 |
| `model` | string | ✅ | 模型 ID：`deepseek-flash` 或 `deepseek-v4-pro` |
| `thinking` | object \| null | | 控制思考模式与非思考模式的转换 |
| `reasoning_effort` | string | | 思考模式开关与思考强度 |
| `max_tokens` | integer \| null | | 一次请求中模型生成 completion 的最大 token 数，范围 1–393216 |
| `response_format` | object \| null | | 指定模型必须输出的格式 |
| `stop` | string \| string[] \| null | | 一个 string 或最多 16 个 string 的列表，遇到这些词时停止生成 |
| `stream` | boolean \| null | | `true` 时以 SSE（server-sent events）流式发送消息增量，消息流以 `data: [DONE]` 结尾 |
| `stream_options` | object \| null | | 流式输出相关选项，必须与 `stream: true` 一起使用，否则返回 400 |
| `temperature` | number \| null | | 采样温度，0–2，默认 1 |
| `top_p` | number \| null | | (0, 1]，默认 1，temperature 的替代方案 |
| `tools` | object[] \| null | | 模型可能调用的 tool 列表，目前仅支持 `function`，名称必须唯一 |
| `tool_choice` | string \| object \| null | | 控制模型调用 tool 的行为 |
| `logprobs` | boolean \| null | | 为 `true` 时在 message 中返回每个输出 token 的对数概率 |
| `top_logprobs` | integer \| null | | 0–20，每个输出位置返回概率 top N 的 token 及其对数概率，需 `logprobs: true` |
| `user_id` | string \| null | | 自定义用户标识，字符集 `[a-zA-Z0-9\-_]`，最长 512 |
| `frequency_penalty` | — | | ⚠️ 已废弃，传入无效 |
| `presence_penalty` | — | | ⚠️ 已废弃，传入无效 |

### `messages` 消息结构

每条消息为以下类型之一：**System message / User message / Assistant message / Tool message**。

System message 字段：

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `content` | string | ✅ | system 消息的内容 |
| `role` | string | ✅ | 固定为 `system` |
| `name` | string | | 参与者名称，用于区分相同角色的参与者 |

### `thinking`

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `type` | string | `enabled`（默认，思考模式）/ `disabled`（非思考模式） |

### `reasoning_effort`

可选值：`none` / `low` / `high` / `max`

- `none` 关闭思考模式；`low` / `high` / `max` 开启思考模式，默认强度 `high`
- 兼容映射：`minimal` → `low`，`medium` / `xhigh` → `high`

### `max_tokens`

- 未设置时：非思考模式默认 8K，思考模式默认 64K（`reasoning_effort` 为 `max` 时为 128K）
- 输入 token 与输出 token 总长度受模型上下文长度限制，详见「模型 & 价格」

### `response_format`

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `type` | string | `text`（默认）/ `json_object` |

- 设为 `{ "type": "json_object" }` 启用 JSON 模式，保证输出为有效 JSON
- **注意**：使用 JSON 模式时必须同时通过 system 或 user 消息指示模型生成 JSON，否则模型可能不断生成空白字符直至达到 token 上限，表现为请求「卡住」
- 若 `finish_reason="length"`，表示超出 `max_tokens` 或上下文长度限制，内容可能被截断

### `stream_options`

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `include_usage` | boolean | `true` 时所有流式块都带 `usage` 字段（除最后一个块外值为 null）；不设置或为 `false` 时仅最后一个块含 usage |

无论是否设置，`data: [DONE]` 之前的最后一个块都会在 `usage` 字段给出整个请求的 token 统计；统计附加在最后一个内容块上，该块 `choices` 仅一个元素、无新增内容且 `finish_reason` 非 null。

### `temperature`

- 越高（如 0.8）输出越随机，越低（如 0.2）越集中确定
- 建议只改 `temperature` 或 `top_p` 之一，不要同时修改
- 思考模式下不生效

### `top_p`

- 模型只考虑概率质量前 top_p 的 token，如 0.1 表示只考虑最高 10% 概率的 token
- 仅在思考模式下生效，有效范围 0.95–1.0，低于 0.95 按 0.95 处理
- 非思考模式下恒为 1.0，传入值被忽略

### `tools` 工具结构

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `type` | string | ✅ | 固定为 `function` |
| `function.description` | string | | 功能描述，供模型理解何时及如何调用 |
| `function.name` | string | ✅ | 函数名，`a-zA-Z0-9_-`，最长 128 |
| `function.parameters` | object | | JSON Schema 描述的入参；省略则表示无参函数 |
| `function.strict` | boolean | | 默认 `false`；`true` 时启用 strict 模式保证输出符合 schema（Beta） |

### `tool_choice`

| 取值 | 说明 |
| --- | --- |
| `none` | 不调用任何 tool，直接生成消息 |
| `auto` | 模型自行选择生成消息或调用 tool（有 tool 时的默认值） |
| `required` | 必须调用一个或多个 tool |
| `{"type": "function", "function": {"name": "my_function"}}` | 强制调用指定 tool |

- 无 tool 时默认 `none`，有 tool 时默认 `auto`
- 思考模式下不支持 `required` 和指定具体 tool，否则返回 400；请先关闭思考模式

### `user_id`

- 用于区分业务侧用户身份以进行内容安全处理
- 用于 KVCache 缓存隔离（隐私管理）
- 用于业务侧调度隔离
- 不要在 `user_id` 中包含用户隐私信息

---

## Response

`200 OK`，返回一个 chat completion 对象。

### 顶层字段

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | string | 该对话的唯一标识符 |
| `choices` | object[] | 模型生成的 completion 选择列表 |
| `created` | integer | 创建时间，Unix 时间戳（秒） |
| `model` | string | 生成该 completion 的模型名 |
| `system_fingerprint` | string | 模型运行的后端配置指纹 |
| `object` | string | 固定为 `chat.completion` |
| `usage` | object | token 用量信息 |

### `choices[]`

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `finish_reason` | string | 停止生成的原因，见下表 |
| `index` | integer | 该 completion 在列表中的索引 |
| `message` | object | 生成的 completion 消息 |
| `logprobs` | object \| null | 对数概率信息 |

`finish_reason` 可选值：

| 值 | 说明 |
| --- | --- |
| `stop` | 模型自然停止，或遇到 stop 序列中的字符串 |
| `length` | 达到模型上下文长度或 `max_tokens` 限制 |
| `content_filter` | 输出内容触发过滤策略被过滤 |
| `tool_calls` | 模型进行了工具调用 |
| `insufficient_system_resource` | 系统推理资源不足，生成被打断 |
| `aborted` | 生成过程被中断 |

### `choices[].message`

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `content` | string \| null | completion 的内容 |
| `reasoning_content` | string \| null | 仅思考模式：最终答案之前的推理内容 |
| `tool_calls` | object[] | 模型生成的 tool 调用 |
| `role` | string | 固定为 `assistant` |

### `choices[].message.tool_calls[]`

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | string | tool 调用的 ID |
| `type` | string | 固定为 `function` |
| `function.name` | string | 调用的 function 名 |
| `function.arguments` | string | 调用参数（JSON 格式）。模型不总是生成有效 JSON，也可能虚构未定义的参数，**调用前请在代码中校验** |

### `choices[].logprobs`

`logprobs.content[]` 与 `logprobs.reasoning_content[]` 均为输出 token 对数概率列表，每项：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `token` | string | 输出的 token |
| `logprob` | number | 对数概率；`-9999.0` 表示概率极小、不在 top 20 |
| `bytes` | integer[] \| null | token 的 UTF-8 字节表示；无对应字节表示时为 null |
| `top_logprobs` | object[] | 该位置概率 top N 的 token 列表（罕见情况下数量可能少于指定值），元素结构同上 |

### `usage`

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `completion_tokens` | integer | completion 产生的 token 数 |
| `prompt_tokens` | integer | prompt 的 token 数 = `prompt_cache_hit_tokens + prompt_cache_miss_tokens` |
| `total_tokens` | integer | 总 token 数（prompt + completion） |
| `prompt_tokens_details.cached_tokens` | integer | 命中上下文缓存的 token 数，同 `prompt_cache_hit_tokens` |
| `prompt_tokens_details.prompt_cache_hit_tokens` | integer | 命中上下文缓存的 token 数 |
| `prompt_tokens_details.prompt_cache_miss_tokens` | integer | 未命中上下文缓存的 token 数 |
| `completion_tokens_details.reasoning_tokens` | integer | 推理模型产生的思维链 token 数 |
