/**
 * AI 控制器
 *
 * 规则卡第 1 条：统一走 res.success / res.fail
 * 规则卡第 7 条：正文内容、长度一律以服务端校验为准，不信任前端
 */
import { chat, ApiError } from '../services/deepseek.service.js';

/** 去掉 HTML 标签得到纯文本（富文本空内容形如 <p></p>） */
function stripHtml(html) {
  return String(html)
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .trim();
}

const POLISH_SYSTEM_PROMPT =
  '你是一位专业的日记润色助手。请把用户的日记正文改写得更生动、更有文采：\n' +
  '- 调整句式和节奏，替换平淡、重复的用词，让文字更有画面感\n' +
  '- 适度扩写：补充感官细节、环境氛围和心理感受，让内容更丰满（篇幅可比原文长）\n' +
  '- 严格保留原有的事实、事件和顺序，保留第一人称视角，不编造新事件\n' +
  '- 保持自然真诚的日记语气，不要堆砌华丽辞藻、不要作文腔\n' +
  '只返回润色后的日记正文，不要任何解释、前言或后缀。段落之间用空行分隔。';

/**
 * POST /api/ai/polish
 * 入参：{ title, content }，content 是编辑器里的富文本 HTML
 * 出参：data.polished 为润色后的纯文本（前端自行转 HTML 渲染）
 */
export async function polish(req, res) {
  try {
    const title = String(req.body?.title ?? '').trim().slice(0, 100);
    const content = String(req.body?.content ?? '');
    const text = stripHtml(content);

    if (!text) return res.fail('正文不能为空，先写点内容再优化');
    if (text.length > 10000) return res.fail('正文不能超过 10000 字');

    const messages = [
      { role: 'system', content: POLISH_SYSTEM_PROMPT },
      {
        role: 'user',
        content: `${title ? `日记标题：${title}\n\n` : ''}日记正文：\n${text}`
      }
    ];

    // 调高 temperature，让润色结果更有文采、改动更明显
    const polished = await chat(messages, { temperature: 1.3 });
    return res.success({ polished }, '优化完成');
  } catch (err) {
    if (err instanceof ApiError) return res.fail(err.message);
    console.error('[AI] polish 调用失败：', err);
    return res.fail('AI 优化失败，请稍后重试');
  }
}
