/**
 * AI 相关接口（DeepSeek）
 *
 * 接入文档：
 * - DeepSeek 官方中文文档：https://api-docs.deepseek.com/zh-cn/
 * - Responses API（官方另一套接口，本项目当前使用 Chat Completions，此处备查）：
 *   https://api-docs.deepseek.com/zh-cn/api/create-response
 * - API Key 申请平台：https://platform.deepseek.com
 */
import request from './request';

/**
 * 优化日记正文：{ title, content } → { polished }
 * AI 生成较慢，这里单独把超时放宽到 90 秒（全局默认 10 秒）
 */
export function polishDiary(payload) {
  return request.post('/ai/polish', payload, { timeout: 90000 });
}
