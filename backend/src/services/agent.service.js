/**
 * AI 智能体服务层
 *
 * 职责：
 * 1. 组装上下文（系统提示 + 长期记忆 + 最近对话）
 * 2. 调用 DeepSeek 生成回复
 * 3. 每次回复后异步提炼「值得长期记住」的用户信息，实现长期记忆
 */
import { chat, ApiError } from './deepseek.service.js';
import {
  getConversation,
  appendMessages,
  updateConversationTitle,
  listMemories,
  addMemories
} from '../models/agent.model.js';

// 每次请求最多带最近多少条消息，避免上下文无限增长
const HISTORY_LIMIT = 20;
// 自动提炼记忆时参考最近多少条消息
const MEMORY_CONTEXT_LIMIT = 6;

const AGENT_SYSTEM_PROMPT = [
  '你是一个可靠、贴心的个人 AI 助手，会长期陪伴用户。',
  '回答要求：',
  '- 用简体中文自然交流，语气真诚，不要机械套话；',
  '- 回答简洁清晰，需要分点时用短列表；代码请用 Markdown 代码块；',
  '- 不确定就直说，不要编造；信息不够时先追问清楚再回答；',
  '- 聊天区按纯文本显示，不要依赖复杂 Markdown 排版。',
  '',
  '下面会提供「关于用户的长期记忆」。请自然地利用这些信息（例如称呼、偏好、目标），',
  '但不要生硬复述记忆列表，也不要声称自己「读取了记忆文件」或「正在写入记忆」。'
].join('\n');

const MEMORY_SYSTEM_PROMPT = [
  '你是记忆整理助手，负责从对话中提炼值得长期保留的用户信息。',
  '只记录用户明确表达、且未来对话仍有价值的内容，例如：',
  '1. 身份背景：姓名、职业、所在地、家庭情况等；',
  '2. 稳定偏好：喜欢/讨厌的事物、沟通习惯、审美口味等；',
  '3. 长期目标与计划：学习、工作、健康目标等；',
  '4. 重要事实与约定：生日、纪念日、正在进行的项目等。',
  '不要记录：一次性的闲聊、临时情绪、助手说的话、与用户无关的内容。',
  '已有记忆里已经包含的信息不要重复。',
  '只输出 JSON 数组，元素为简短的第三人称陈述句（每条不超过 60 字），最多 3 条；',
  '没有值得记录的内容就输出 []。不要输出任何解释或代码块标记。'
].join('\n');

function buildSystemPrompt(memories) {
  const memoryText = memories.length
    ? memories.map((m) => `- ${m.content}`).join('\n')
    : '（暂无，请在对话中慢慢了解用户）';

  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

  return [
    AGENT_SYSTEM_PROMPT,
    '',
    `今天是 ${today}。`,
    '',
    '[关于用户的长期记忆]',
    memoryText
  ].join('\n');
}

/** 用第一条用户消息生成会话标题 */
function makeTitle(text) {
  const plain = String(text).replace(/\s+/g, ' ').trim();
  return plain.length > 20 ? `${plain.slice(0, 20)}…` : plain;
}

/** 从模型输出里稳健地解析 JSON 数组 */
function parseMemories(raw) {
  const text = String(raw || '').trim();
  const start = text.indexOf('[');
  const end = text.lastIndexOf(']');
  if (start === -1 || end === -1 || end <= start) return [];

  try {
    const list = JSON.parse(text.slice(start, end + 1));
    if (!Array.isArray(list)) return [];

    return list
      .map((item) => String(item ?? '').replace(/\s+/g, ' ').trim())
      .filter((item) => item.length >= 4 && item.length <= 120)
      .slice(0, 3);
  } catch {
    return [];
  }
}

/**
 * 从最近的对话中提炼长期记忆（后台执行，不阻塞用户收到回复）
 * @param {string} conversationId
 */
async function extractMemories(conversationId) {
  const conversation = await getConversation(conversationId);
  if (!conversation) return [];

  const memories = await listMemories();
  const existing = memories.length ? memories.map((m) => `- ${m.content}`).join('\n') : '（无）';
  const recent = conversation.messages
    .slice(-MEMORY_CONTEXT_LIMIT)
    .map((m) => `${m.role === 'user' ? '用户' : '助手'}：${m.content}`)
    .join('\n');

  const raw = await chat(
    [
      { role: 'system', content: MEMORY_SYSTEM_PROMPT },
      {
        role: 'user',
        content: `已有记忆：\n${existing}\n\n最近对话：\n${recent}`
      }
    ],
    { temperature: 0.2 }
  );

  return addMemories(parseMemories(raw));
}

/**
 * 发送一条消息并拿到 AI 回复
 * @param {string} conversationId
 * @param {string} content 用户消息（已由控制器校验）
 */
export async function sendMessage(conversationId, content) {
  const conversation = await getConversation(conversationId);
  if (!conversation) throw new ApiError('对话不存在或已被删除', 404);

  const memories = await listMemories();
  const history = conversation.messages.slice(-HISTORY_LIMIT).map((m) => ({
    role: m.role,
    content: m.content
  }));

  // 先调模型，成功后再落库，避免 AI 失败时留下孤立消息
  const reply = await chat(
    [
      { role: 'system', content: buildSystemPrompt(memories) },
      ...history,
      { role: 'user', content }
    ],
    { temperature: 0.9 }
  );

  const created = await appendMessages(conversationId, [
    { role: 'user', content },
    { role: 'assistant', content: reply }
  ]);
  if (!created) throw new ApiError('对话不存在或已被删除', 404);

  // 第一条消息作为会话标题
  let title = conversation.title;
  if (conversation.messages.length === 0) {
    const updated = await updateConversationTitle(conversationId, makeTitle(content));
    if (updated) title = updated.title;
  }

  // 记忆提炼放后台跑：失败只记日志，不影响本次回复
  extractMemories(conversationId).catch((err) => {
    console.warn('[智能体] 长期记忆提炼失败：', err?.message || err);
  });

  return {
    userMessage: created[0],
    assistantMessage: created[1],
    reply,
    title
  };
}
