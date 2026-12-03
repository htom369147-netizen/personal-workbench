/**
 * AI 智能体数据模型层（规则卡第 3 条）
 *
 * 当前阶段用本地 JSON 文件存储：
 *   backend/data/agent.json
 * 结构：{ conversations: [...], memories: [...] }
 * 以后换数据库时只需改本文件，控制器和服务层不用动。
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../../data');
const DATA_FILE = path.join(DATA_DIR, 'agent.json');

const DEFAULT_TITLE = '新对话';
const MAX_MEMORIES = 100;
const MAX_MEMORY_LENGTH = 300;

// 所有读写串行执行，避免并发请求同时改文件造成内容互相覆盖
let queue = Promise.resolve();
function exclusive(task) {
  const result = queue.then(task, task);
  queue = result.then(
    () => undefined,
    () => undefined
  );
  return result;
}

async function ensureFile() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(DATA_FILE);
  } catch {
    await fs.writeFile(DATA_FILE, JSON.stringify({ conversations: [], memories: [] }, null, 2), 'utf8');
  }
}

async function readStore() {
  await ensureFile();
  const raw = await fs.readFile(DATA_FILE, 'utf8');
  try {
    const data = JSON.parse(raw);
    return {
      conversations: Array.isArray(data?.conversations) ? data.conversations : [],
      memories: Array.isArray(data?.memories) ? data.memories : []
    };
  } catch {
    // 文件损坏时按空数据处理，避免整个功能挂掉
    return { conversations: [], memories: [] };
  }
}

async function writeStore(store) {
  await ensureFile();
  // 先写临时文件再改名，避免写一半断电导致文件损坏
  const tmpFile = DATA_FILE + '.tmp';
  await fs.writeFile(tmpFile, JSON.stringify(store, null, 2), 'utf8');
  await fs.rename(tmpFile, DATA_FILE);
}

/** 会话摘要列表（不含消息正文），按最近更新时间倒序 */
export function listConversations() {
  return exclusive(async () => {
    const store = await readStore();
    return store.conversations
      .map((c) => ({
        id: c.id,
        title: c.title,
        createdAt: c.createdAt,
        updatedAt: c.updatedAt,
        messageCount: Array.isArray(c.messages) ? c.messages.length : 0
      }))
      .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  });
}

/** 会话详情（含全部消息） */
export function getConversation(id) {
  return exclusive(async () => {
    const store = await readStore();
    return store.conversations.find((c) => c.id === id) || null;
  });
}

export function createConversation(title = DEFAULT_TITLE) {
  return exclusive(async () => {
    const store = await readStore();
    const now = new Date().toISOString();
    const conversation = {
      id: crypto.randomUUID(),
      title: String(title || DEFAULT_TITLE).trim().slice(0, 50) || DEFAULT_TITLE,
      createdAt: now,
      updatedAt: now,
      messages: []
    };
    store.conversations.push(conversation);
    await writeStore(store);
    return conversation;
  });
}

export function updateConversationTitle(id, title) {
  return exclusive(async () => {
    const store = await readStore();
    const conversation = store.conversations.find((c) => c.id === id);
    if (!conversation) return null;

    conversation.title = String(title || '').trim().slice(0, 50) || DEFAULT_TITLE;
    conversation.updatedAt = new Date().toISOString();
    await writeStore(store);
    return conversation;
  });
}

export function deleteConversation(id) {
  return exclusive(async () => {
    const store = await readStore();
    const index = store.conversations.findIndex((c) => c.id === id);
    if (index === -1) return false;

    store.conversations.splice(index, 1);
    await writeStore(store);
    return true;
  });
}

/**
 * 向会话追加一条或多条消息
 * @param {string} conversationId
 * @param {Array<{role: 'user'|'assistant', content: string}>} items
 * @returns {Promise<Array|null>} 新增的消息；会话不存在返回 null
 */
export function appendMessages(conversationId, items) {
  return exclusive(async () => {
    const store = await readStore();
    const conversation = store.conversations.find((c) => c.id === conversationId);
    if (!conversation) return null;

    const now = new Date().toISOString();
    const created = items.map(({ role, content }) => ({
      id: crypto.randomUUID(),
      role,
      content,
      createdAt: now
    }));

    conversation.messages.push(...created);
    conversation.updatedAt = now;
    await writeStore(store);
    return created;
  });
}

/** 长期记忆列表，按最近更新时间倒序 */
export function listMemories() {
  return exclusive(async () => {
    const store = await readStore();
    return store.memories
      .map((m) => ({
        id: m.id,
        content: m.content,
        createdAt: m.createdAt,
        updatedAt: m.updatedAt
      }))
      .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  });
}

/**
 * 批量新增记忆（自动去重、合并更完整的描述）
 * @param {string[]} contents
 * @returns {Promise<Array>} 实际新增/更新的记忆
 */
export function addMemories(contents) {
  return exclusive(async () => {
    const store = await readStore();
    const now = new Date().toISOString();
    const added = [];

    for (const raw of Array.isArray(contents) ? contents : []) {
      const content = String(raw ?? '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, MAX_MEMORY_LENGTH);
      if (content.length < 2) continue;

      // 完全相同的记忆直接跳过
      if (store.memories.some((m) => m.content === content)) continue;

      // 已有记忆已经覆盖了这条信息，跳过
      if (store.memories.some((m) => m.content.includes(content))) continue;

      // 新内容比已有记忆更完整，用新内容替换旧的
      const coveredIndex = store.memories.findIndex((m) => content.includes(m.content));
      if (coveredIndex !== -1) {
        const target = store.memories[coveredIndex];
        target.content = content;
        target.updatedAt = now;
        added.push({ ...target });
        continue;
      }

      const memory = {
        id: crypto.randomUUID(),
        content,
        createdAt: now,
        updatedAt: now
      };
      store.memories.push(memory);
      added.push(memory);
    }

    if (added.length) {
      // 只保留最近的 MAX_MEMORIES 条，避免上下文无限膨胀
      if (store.memories.length > MAX_MEMORIES) {
        store.memories = store.memories.slice(-MAX_MEMORIES);
      }
      await writeStore(store);
    }

    return added;
  });
}

export function updateMemory(id, nextContent) {
  return exclusive(async () => {
    const store = await readStore();
    const memory = store.memories.find((m) => m.id === id);
    if (!memory) return null;

    memory.content = String(nextContent ?? '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, MAX_MEMORY_LENGTH);
    memory.updatedAt = new Date().toISOString();
    await writeStore(store);
    return memory;
  });
}

export function deleteMemory(id) {
  return exclusive(async () => {
    const store = await readStore();
    const index = store.memories.findIndex((m) => m.id === id);
    if (index === -1) return false;

    store.memories.splice(index, 1);
    await writeStore(store);
    return true;
  });
}
