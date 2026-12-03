/**
 * AI 智能体相关接口
 */
import request from './request';

// AI 回复较慢，单独放宽超时（全局默认 10 秒）
const AI_TIMEOUT = 90000;

/** 会话列表（不含消息正文） */
export function getConversations() {
  return request.get('/agent/conversations');
}

/** 新建会话 */
export function createConversation() {
  return request.post('/agent/conversations');
}

/** 会话详情（含全部消息） */
export function getConversation(id) {
  return request.get(`/agent/conversations/${id}`);
}

/** 重命名会话：{ title } */
export function renameConversation(id, title) {
  return request.put(`/agent/conversations/${id}`, { title });
}

/** 删除会话 */
export function deleteConversation(id) {
  return request.delete(`/agent/conversations/${id}`);
}

/** 发送消息：{ content } → { userMessage, assistantMessage, reply, title } */
export function sendMessage(id, content) {
  return request.post(`/agent/conversations/${id}/messages`, { content }, { timeout: AI_TIMEOUT });
}

/** 长期记忆列表 */
export function getMemories() {
  return request.get('/agent/memories');
}

/** 手动添加一条记忆 */
export function createMemory(content) {
  return request.post('/agent/memories', { content });
}

/** 修改一条记忆 */
export function updateMemory(id, content) {
  return request.put(`/agent/memories/${id}`, { content });
}

/** 删除一条记忆 */
export function deleteMemory(id) {
  return request.delete(`/agent/memories/${id}`);
}
