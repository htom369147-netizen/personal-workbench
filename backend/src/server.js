/**
 * 服务启动入口
 */
import app from './app.js';
import { config } from './config/index.js';

app.listen(config.port, () => {
  console.log(`[个人工作台] 后端已启动：http://localhost:${config.port}`);
  console.log(`[个人工作台] 健康检查：http://localhost:${config.port}/api/health`);
});
