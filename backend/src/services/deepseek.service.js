/**
 * DeepSeek API 服务封装
 *
 * 接入文档：
 * - DeepSeek 官方中文文档：https://api-docs.deepseek.com/zh-cn/
 * - Responses API（官方另一套接口，本项目当前使用 Chat Completions，此处备查）：
 *   https://api-docs.deepseek.com/zh-cn/api/create-response
 * - API Key 申请平台：https://platform.deepseek.com
 *
 * DeepSeek 接口与 OpenAI 兼容：
 * POST {BASE_URL}/chat/completions，请求头 Authorization: Bearer <key>
 * 请求/响应参数见 .env 里的 DEEPSEEK_BASE_URL、DEEPSEEK_MODEL
 */
import '../config/env.js';

const BASE_URL = process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com';
const MODEL = process.env.DEEPSEEK_MODEL || 'deepseek-chat';
const TIMEOUT_MS = 60_000;

/** 带 code 的业务错误：控制器直接把 message 弹给用户看 */
export class ApiError extends Error {
  constructor(message, code = 1) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
  }
}

/**
 * 调用 DeepSeek 对话接口
 * @param {Array<{role:string, content:string}>} messages 消息数组
 * @param {{temperature?: number}} options
 * @returns {Promise<string>} 模型回复文本
 */
export async function chat(messages, { temperature = 1.0 } = {}) {
  const apiKey = (process.env.DEEPSEEK_API_KEY || '').trim();
  if (!apiKey) {
    throw new ApiError(
      '还未配置 DeepSeek API Key：请打开 backend/.env 填入 DEEPSEEK_API_KEY（申请地址 https://platform.deepseek.com），然后重启后端'
    );
  }
  if (typeof fetch !== 'function') {
    throw new ApiError('当前 Node.js 版本过低（需要 18+ 才有内置 fetch），请升级 Node 后重试');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(`${BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({ model: MODEL, messages, temperature, stream: false }),
      signal: controller.signal
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      if (response.status === 401) {
        throw new ApiError('DeepSeek API Key 无效，请检查 backend/.env 里的 DEEPSEEK_API_KEY');
      }
      if (response.status === 402) {
        throw new ApiError('DeepSeek 账户余额不足，请到 platform.deepseek.com 充值后重试');
      }
      if (response.status === 429) {
        throw new ApiError('请求太频繁被限流了，请稍后再试');
      }
      throw new ApiError(`DeepSeek 接口异常（${response.status}）：${detail.slice(0, 200)}`);
    }

    const data = await response.json();
    const reply = data?.choices?.[0]?.message?.content?.trim();
    if (!reply) throw new ApiError('DeepSeek 返回了空内容，请重试');
    return reply;
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new ApiError('DeepSeek 响应超时（60 秒），请稍后重试');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}
