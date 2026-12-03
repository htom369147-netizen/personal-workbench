/**
 * 配置层：集中读取环境变量
 * 全项目任何地方需要配置项，都从这里取，不要到处直接读 process.env
 */
import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

// 无论从哪个目录启动，都能正确找到 backend/.env
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const config = {
  port: Number(process.env.PORT) || 3000,
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173'
};
