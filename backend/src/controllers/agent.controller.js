/**
 * AI 智能体控制器：参数校验 + 调用模型/服务层
 * 规则卡第 1 条：统一走 res.success / res.fail
 * 规则卡第 7 条：内容长度等一律以服务端校验为准
 */
import {
  listConversations,
  getConversation,
  createConversation,
  updateConversationTitle,
  deleteConversation,
  listMemories,
  addMemories,
  updateMemory,
  deleteMemory
} from '../models/agent.model.js';
import { sendMessage } from '../services/agent.service.js';
import { ApiError } from '../services/deepseek.service.js';

const MAX_MESSAGE_LENGTH = 4000;
const MAX_MEMORY_LENGTH = 300;
const MAX_TITLE_LENGTH = 50;

function normalizeText(value) {
  return String(value ?? '').trim();
}

// GET /api/agent/conversations
export async function getConversations(req, res) {
  const list = await listConversations();
  res.success({ list, total: list.length });
}

// POST /api/agent/conversations
export async function postConversation(req, res) {
  const conversation = await createConversation();
  res.success(conversation, '已创建新对话');
}

// GET /api/agent/conversations/:id
export async function getConversationDetail(req, res) {
  const conversation = await getConversation(req.params.id);
  if (!conversation) return res.fail('对话不存在或已被删除', 404);
  res.success(conversation);
}

// PUT /api/agent/conversations/:id
export async function putConversation(req, res) {
  const title = normalizeText(req.body?.title);
  if (!title) return res.fail('对话标题不能为空');
  if (title.length > MAX_TITLE_LENGTH) return res.fail(`对话标题不能超过 ${MAX_TITLE_LENGTH} 字`);

  const conversation = await updateConversationTitle(req.params.id, title);
  if (!conversation) return res.fail('对话不存在或已被删除', 404);
  res.success(conversation, '已重命名');
}

// DELETE /api/agent/conversations/:id
export async function removeConversation(req, res) {
  const ok = await deleteConversation(req.params.id);
  if (!ok) return res.fail('对话不存在或已被删除', 404);
  res.success({ id: req.params.id }, '删除成功');
}

// POST /api/agent/conversations/:id/messages
export async function postMessage(req, res) {
  const content = normalizeText(req.body?.content);
  if (!content) return res.fail('消息不能为空');
  if (content.length > MAX_MESSAGE_LENGTH) {
    return res.fail(`消息不能超过 ${MAX_MESSAGE_LENGTH} 字`);
  }

  try {
    const data = await sendMessage(req.params.id, content);
    return res.success(data);
  } catch (err) {
    if (err instanceof ApiError) return res.fail(err.message, err.code);
    console.error('[智能体] 回复失败：', err);
    return res.fail('AI 回复失败，请稍后重试');
  }
}

// GET /api/agent/memories
export async function getMemories(req, res) {
  const list = await listMemories();
  res.success({ list, total: list.length });
}

// POST /api/agent/memories
export async function postMemory(req, res) {
  const content = normalizeText(req.body?.content);
  if (!content) return res.fail('记忆内容不能为空');
  if (content.length > MAX_MEMORY_LENGTH) {
    return res.fail(`记忆内容不能超过 ${MAX_MEMORY_LENGTH} 字`);
  }

  const added = await addMemories([content]);
  if (!added.length) return res.fail('这条记忆已经存在了');
  res.success(added[0], '已记住');
}

// PUT /api/agent/memories/:id
export async function putMemory(req, res) {
  const content = normalizeText(req.body?.content);
  if (!content) return res.fail('记忆内容不能为空');
  if (content.length > MAX_MEMORY_LENGTH) {
    return res.fail(`记忆内容不能超过 ${MAX_MEMORY_LENGTH} 字`);
  }

  const memory = await updateMemory(req.params.id, content);
  if (!memory) return res.fail('记忆不存在或已被删除', 404);
  res.success(memory, '已更新');
}

// DELETE /api/agent/memories/:id
export async function removeMemory(req, res) {
  const ok = await deleteMemory(req.params.id);
  if (!ok) return res.fail('记忆不存在或已被删除', 404);
  res.success({ id: req.params.id }, '已删除');
}
