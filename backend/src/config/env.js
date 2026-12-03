/**
 * 读取 backend/.env 配置文件（零依赖实现，替代 dotenv）
 *
 * 用法：在需要用到环境变量的文件顶部 `import '../config/env.js';`
 * 规则：只设置 process.env 里还不存在的键，不覆盖已有值
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// backend/.env 位于 backend 根目录
const envPath = path.resolve(__dirname, '../../.env');

try {
  const content = readFileSync(envPath, 'utf-8');
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;

    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    // 去掉成对的引号
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (key && !(key in process.env)) process.env[key] = value;
  }
} catch {
  console.warn('[配置] 未找到 backend/.env，DeepSeek 相关功能将不可用（可参考 backend/.env.example 创建）');
}
