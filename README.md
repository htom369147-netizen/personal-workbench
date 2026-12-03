# 个人工作台

个人自用的工作台网站。前端 Vue3 + Vite + Element Plus，后端 Node.js + Express。

---

## 项目规则卡（最高优先级，每次写代码前必读，严格遵守）

1. 前后端接口统一返回这种格式：{ "code": 0, "msg": "ok", "data": {} }，code=0 表示成功，msg 是给用户看的提示文字
2. 前端按功能分文件夹：一个功能一个文件夹，页面拆成小组件，不要把几百行代码堆在一个文件里
3. 后端按「路由 / 控制器 / 数据模型」三层来写，不要糊成一团
4. 以后凡是要建表、改表结构：必须生成「迁移文件」，必须支持回滚（撤销），并把执行命令和回滚命令写进 README 教我
5. 密码必须加密后保存，任何地方都不允许出现明文密码
6. 涉及钱的地方，金额一律用「分」（整数）存储和计算，避免小数误差
7. 接口返回的数据永远以服务器为准，不能相信前端传来的价格、身份等信息

---

## 目录结构

```
d:\demo\
├── README.md                  本文件
├── .gitignore
├── frontend\                  前端（Vue3 + Vite + Element Plus）
│   ├── package.json
│   ├── vite.config.js         Vite 配置（/api 代理到后端 3000 端口）
│   ├── index.html
│   └── src\
│       ├── main.js            入口：挂载 Vue、Element Plus、路由
│       ├── App.vue            根组件
│       ├── api\               接口层：request.js 统一封装，一个功能一个文件
│       │   ├── request.js
│       │   └── health.js
│       ├── router\index.js    路由表
│       └── views\             页面：一个功能一个文件夹
│           └── home\
│               ├── index.vue  首页
│               └── components\
│                   └── ConnectionStatus.vue   连接状态小组件
└── backend\                   后端（Node.js + Express）
    ├── package.json
    ├── .env.example           环境变量模板（复制成 .env 使用）
    └── src\
        ├── server.js          启动入口（监听端口）
        ├── app.js             Express 配置（中间件、路由、错误处理）
        ├── config\index.js    配置层
        ├── middlewares\response.js   统一响应 res.success / res.fail
        ├── routes\            路由层：只做「地址 -> 控制器」映射
        │   ├── index.js
        │   └── health.routes.js
        ├── controllers\       控制器层：写业务逻辑
        │   └── health.controller.js
        ├── models\            数据模型层：以后每张表一个文件
        └── migrations\        数据库迁移文件目录（见下方说明）
```

**调用链示例：** 浏览器 → `/api/health` → 路由 `health.routes.js` → 控制器 `health.controller.js` →（以后）数据模型 → `res.success()` 返回 `{ code: 0, msg: 'ok', data: {} }`

---

## 首次启动（Windows + Trae，保姆级步骤）

需要开 **两个终端**：一个跑后端，一个跑前端。**先后端，再前端。**

### 第 0 步：安装 Node.js（只需要装一次）

1. 打开 https://nodejs.org/ ，下载 **LTS（长期支持版）**，建议 18 或更高版本
2. 一路「下一步」安装完成
3. 打开 PowerShell（Trae 顶部菜单：终端 → 新建终端，默认就是 PowerShell），输入：

   ```powershell
   node -v
   npm -v
   ```

   能打印出版本号（例如 `v20.x.x` 和 `10.x.x`）就说明装好了。

### 第 1 步：启动后端（终端窗口 A）

```powershell
cd d:\demo\backend
npm install
npm run dev
```

- `npm install` 只在第一次（或依赖有变化时）需要执行
- 看到下面这两行就是启动成功：

  ```
  [个人工作台] 后端已启动：http://localhost:3000
  [个人工作台] 健康检查：http://localhost:3000/api/health
  ```

- 可选配置（不改也能跑）：执行 `Copy-Item .env.example .env` 生成 `.env`，可在里面改端口

这个窗口要**一直开着**，关掉后端就停了。

### 第 2 步：启动前端（新开一个终端窗口 B，不要关窗口 A）

在 Trae 里点终端面板右上角的 `+` 号新开一个终端：

```powershell
cd d:\demo\frontend
npm install
npm run dev
```

看到类似下面的输出就是成功：

```
  VITE v5.x.x  ready in xxx ms

  ➜  Local:   http://localhost:5173/
```

### 第 3 步：打开网页

浏览器访问：**http://localhost:5173**

页面上显示绿色的「**后端已连接**」四个字，就说明前端调用后端成功，骨架打通了。

- 如果显示「后端未连接」：先看终端 A 的后端是否启动成功（见下方「常见问题」）
- 页面上还会显示服务器时间，这个时间来自后端，不是你电脑的前端时间

### 停止服务

在两个终端窗口里分别按 `Ctrl + C` 即可。下次使用只需重新执行各自的 `npm run dev`，不用再 `npm install`。

---

## 日常启动速查

| | 终端 A（后端） | 终端 B（前端） |
|---|---|---|
| 目录 | `cd d:\demo\backend` | `cd d:\demo\frontend` |
| 首次 | `npm install` | `npm install` |
| 启动 | `npm run dev` | `npm run dev` |
| 访问 | http://localhost:3000/api/health | http://localhost:5173 （用这个） |

---

## DeepSeek AI 配置（日记「使用 DeepSeek 优化」按钮）

写日记/改日记弹窗的编辑器工具栏右侧有「✨ 使用 DeepSeek 优化」按钮：点击后，后端调用 DeepSeek 接口把当前正文润色一遍，再把结果写回编辑器（不满意可以点工具栏的 ↶ 撤销找回原文）。

**首次使用需要配置 API Key（只做一次）：**

1. 到 https://platform.deepseek.com 注册账号并创建 API Key（形如 `sk-xxxxxxxx`；DeepSeek 按用量计费，需要账户里有余额，价格很便宜）
2. 打开 `backend\.env` 文件，把 Key 填到 `DEEPSEEK_API_KEY=` 后面，保存：

   ```
   DEEPSEEK_API_KEY=sk-你自己的key
   ```

3. 重启后端生效（终端 A 里按 `Ctrl + C`，再重新 `npm run dev`）

**DeepSeek 请求参数都在 `backend\.env` 里配置、调用**（该文件已被 `.gitignore` 忽略，Key 绝不会提交到 Git；如果没有 `.env` 文件，先执行 `Copy-Item .env.example .env`）：

| 变量 | 说明 | 默认值 |
|---|---|---|
| `DEEPSEEK_API_KEY` | API Key，不填则 AI 功能弹出友好提示 | 空 |
| `DEEPSEEK_BASE_URL` | 接口地址 | `https://api.deepseek.com` |
| `DEEPSEEK_MODEL` | 模型名 | `deepseek-chat` |

**接入文档：**

- DeepSeek 官方中文文档：https://api-docs.deepseek.com/zh-cn/
- Responses API 文档（官方另一套接口，本项目当前使用 Chat Completions，备查）：https://api-docs.deepseek.com/zh-cn/api/create-response
- API Key 申请平台：https://platform.deepseek.com

**常见提示：** 未配 Key、Key 无效、余额不足、请求超时等情况，页面都会弹出对应的中文提示，按提示处理即可；后端日志里会打印更详细的信息。

---

## AI 智能体（对话 + 长期记忆）

入口：启动前后端后访问 http://localhost:5173/agent ，或从首页点「和 AI 智能体聊聊」。

**能做什么：**

- 多会话对话：左侧列表新建 / 切换 / 重命名 / 删除对话；Enter 发送，Shift + Enter 换行
- 长期记忆：每次回复后，后端会自动从对话中提炼值得长期记住的信息（身份、偏好、目标、重要事实），保存到 `backend/data/agent.json`；后续每次对话都会带上这些记忆作为上下文
- 记忆可管理：点页面右上角「🧠 长期记忆」，可以查看、手动添加、修改、删除

**数据与接口：**

- 数据文件：`backend/data/agent.json`（`conversations` 对话 + `memories` 记忆），删除该文件即可清空全部对话与记忆
- 会话接口：
  - `GET/POST /api/agent/conversations`：列表 / 新建
  - `GET/PUT/DELETE /api/agent/conversations/:id`：详情 / 重命名 / 删除
  - `POST /api/agent/conversations/:id/messages`：发送消息并获取回复
- 记忆接口：
  - `GET/POST /api/agent/memories`：列表 / 新增
  - `PUT/DELETE /api/agent/memories/:id`：修改 / 删除
- AI 回复使用 `.env` 里的 DeepSeek 配置（见上一节）；未配置 Key 时页面会弹出中文提示

---

## 数据库迁移约定（规则卡第 4 条）

当前骨架还没有数据库，等以后做第一个需要建表的功能时，会引入迁移工具，并在 `backend\package.json` 里提供下面两个命令：

```powershell
cd d:\demo\backend

npm run migrate              # 执行所有未应用的迁移（建表/改表）
npm run migrate:rollback     # 回滚（撤销）最近一次迁移
```

迁移文件统一放在 `backend\src\migrations\`，命名和写法约定：

- 文件名：`时间戳_动作.js`，例如 `20261016100000_create_user_table.js`（时间戳保证执行顺序）
- 每个文件必须同时导出 `up`（做改动）和 `down`（撤销改动），**没有回滚能力的迁移不允许合入**
- 每次建表、改表结构都新增一个迁移文件，禁止手动直接改库结构

---

## 规则在代码里落在哪

- **规则 1（统一响应格式）**：后端所有接口通过 `middlewares/response.js` 的 `res.success()/res.fail()` 返回；前端 `api/request.js` 统一按 `code/msg` 拆包和弹错
- **规则 2（前端分文件夹 + 小组件）**：`src/views/功能名/index.vue` + `src/views/功能名/components/`，接口放 `src/api/`
- **规则 3（后端三层）**：`routes` → `controllers` → `models`，各司其职
- **规则 4（迁移与回滚）**：见上一节
- **规则 5（密码加密）**：以后做登录时，密码使用 bcrypt 加盐哈希后入库，任何接口、日志、错误信息中都不返回明文密码
- **规则 6（金额用分）**：以后涉及金额的字段一律用整数「分」存储和计算，接口也只传「分」
- **规则 7（以服务器为准）**：价格、身份、余额等敏感数据以后端查询结果为准，前端只负责展示和提交意图，不作为可信数据源

---

## 常见问题（Windows / PowerShell）

**1. 报 `PSSecurityException` 或「无法加载文件 npm.ps1，因为在此系统上禁止运行脚本」**

PowerShell 默认禁止运行脚本。改用 `.cmd` 版本即可，不影响使用：

```powershell
npm.cmd install
npm.cmd run dev
```

**2. 启动后端报 `EADDRINUSE: port 3000`（端口被占用）**

说明 3000 端口被别的程序占了（可能是之前开的后端没关）。查出来并结束它：

```powershell
netstat -ano | findstr :3000     # 记下最后一列的进程号 PID
Stop-Process -Id 进程号 -Force
```

前端 5173 端口被占用时，Vite 一般会自动换成 5174，注意看终端打印的实际地址。

**3. 网页显示「后端未连接」**

按顺序检查：

1. 终端 A 是否停在「后端已启动」那两行？报错先解决报错
2. 浏览器直接打开 http://localhost:3000/api/health ，应看到：
   `{"code":0,"msg":"ok","data":{"status":"connected",...}}`
3. 确认你是先启动后端、再打开的网页；后端中途重启过的话，点页面上的「重新检测」按钮

**4. `npm install` 很慢或失败**

可以临时切到国内镜像源安装：

```powershell
npm install --registry=https://registry.npmmirror.com
```

**5. 修改后端代码没生效？**

`npm run dev` 使用 `node --watch`，保存文件会自动重启；万一没反应，在终端按 `Ctrl + C` 后重新 `npm run dev`。
