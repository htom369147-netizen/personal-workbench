/**
 * 日记数据模型层（规则卡第 3 条）
 *
 * 当前阶段用本地 JSON 文件存储（用户明确暂不需要数据库）：
 *   backend/data/diaries.json
 * 以后换数据库时只需改本文件，控制器和路由不用动。
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../../data');
const DATA_FILE = path.join(DATA_DIR, 'diaries.json');

// 允许的心情取值，后端说了算（规则卡第 7 条：不信前端传来的值）
export const MOODS = ['good', 'normal', 'bad'];

async function ensureFile() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(DATA_FILE);
  } catch {
    await fs.writeFile(DATA_FILE, '[]', 'utf8');
  }
}

async function readAll() {
  await ensureFile();
  const raw = await fs.readFile(DATA_FILE, 'utf8');
  try {
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list : [];
  } catch {
    // 文件损坏时按空列表处理，避免整个功能挂掉
    return [];
  }
}

async function writeAll(list) {
  await ensureFile();
  // 先写临时文件再改名，避免写一半断电导致文件损坏
  const tmpFile = DATA_FILE + '.tmp';
  await fs.writeFile(tmpFile, JSON.stringify(list, null, 2), 'utf8');
  await fs.rename(tmpFile, DATA_FILE);
}

/**
 * 查询日记列表
 * @param {string} keyword 标题关键字（可选，模糊匹配，不区分大小写）
 */
export async function listDiaries(keyword = '') {
  const list = await readAll();
  const kw = String(keyword).trim().toLowerCase();
  const filtered = kw
    ? list.filter((d) => d.title.toLowerCase().includes(kw))
    : list;
  // 新的排前面
  return filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function createDiary({ title, content, mood }) {
  const list = await readAll();
  const now = new Date().toISOString();
  const diary = {
    id: crypto.randomUUID(),
    title,
    content,
    mood,
    createdAt: now,
    updatedAt: now
  };
  list.push(diary);
  await writeAll(list);
  return diary;
}

export async function updateDiary(id, { title, content, mood }) {
  const list = await readAll();
  const index = list.findIndex((d) => d.id === id);
  if (index === -1) return null;
  list[index] = {
    ...list[index],
    title,
    content,
    mood,
    updatedAt: new Date().toISOString()
  };
  await writeAll(list);
  return list[index];
}

export async function deleteDiary(id) {
  const list = await readAll();
  const index = list.findIndex((d) => d.id === id);
  if (index === -1) return false;
  list.splice(index, 1);
  await writeAll(list);
  return true;
}
