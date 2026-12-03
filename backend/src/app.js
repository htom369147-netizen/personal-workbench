/**
 * Express 应用配置
 * 只管中间件装配和路由挂载，不直接监听端口（监听在 server.js）
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { config } from './config/index.js';
import { responseHandler } from './middlewares/response.js';
import routes from './routes/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// 前端构建产物目录：生产模式下由后端直接托管，前后端同源
const FRONTEND_DIST = path.resolve(__dirname, '../../frontend/dist');

const app = express();

// 跨域：开发期允许 Vite 开发服务器直接访问
app.use(cors({ origin: config.corsOrigin }));

// 解析 JSON 请求体
app.use(express.json());

// 统一响应格式（res.success / res.fail）
app.use(responseHandler);

// 业务路由，统一带 /api 前缀
app.use('/api', routes);

// 托管前端静态资源（frontend/dist，需先执行 npm run build）
app.use(express.static(FRONTEND_DIST));

// 前端路由回退：非 /api 的 GET 请求都返回 index.html，交给 Vue Router
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  res.sendFile(path.join(FRONTEND_DIST, 'index.html'), (err) => {
    if (err) next();
  });
});

// 404：未匹配到任何路由
app.use((req, res) => {
  res.status(404).fail('接口不存在', 404);
});

// 统一错误处理：任何控制器抛出的错误都在这里收口，保证响应格式不被破坏
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error('[server error]', err);
  res.status(500).fail('服务器内部错误', 500);
});

export default app;
