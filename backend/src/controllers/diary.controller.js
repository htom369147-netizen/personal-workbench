/**
 * 日记控制器：参数校验 + 调用模型层
 * 所有用户输入以后端校验为准（规则卡第 7 条）
 */
import {
  listDiaries,
  createDiary,
  updateDiary,
  deleteDiary,
  MOODS
} from '../models/diary.model.js';

// 去掉 HTML 标签得到纯文本（富文本空内容形如 <p></p>）
function stripHtml(html) {
  return String(html)
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .trim();
}

// 统一校验提交的数据，返回错误提示文字；合法则返回 null
function validatePayload(body) {
  const title = String(body?.title ?? '').trim();
  const content = String(body?.content ?? '').trim();
  const mood = String(body?.mood ?? '');

  if (!title) return '标题不能为空';
  if (title.length > 100) return '标题不能超过 100 字';
  if (!stripHtml(content)) return '正文不能为空';
  // content 现在是富文本 HTML，标签本身占字符，限制放宽；纯文本内容仍按 10000 字
  if (content.length > 50000) return '正文内容过长';
  if (stripHtml(content).length > 10000) return '正文不能超过 10000 字';
  if (!MOODS.includes(mood)) return '心情只能是：好 / 一般 / 差';

  return null;
}

function normalizePayload(body) {
  return {
    title: String(body.title).trim(),
    content: String(body.content).trim(),
    mood: String(body.mood)
  };
}

// GET /api/diaries?keyword=
export async function getDiaries(req, res) {
  const list = await listDiaries(req.query.keyword);
  res.success({ list, total: list.length });
}

// POST /api/diaries
export async function postDiary(req, res) {
  const error = validatePayload(req.body);
  if (error) return res.fail(error);

  const diary = await createDiary(normalizePayload(req.body));
  res.success(diary, '保存成功');
}

// PUT /api/diaries/:id
export async function putDiary(req, res) {
  const error = validatePayload(req.body);
  if (error) return res.fail(error);

  const diary = await updateDiary(req.params.id, normalizePayload(req.body));
  if (!diary) return res.fail('日记不存在或已被删除', 404);

  res.success(diary, '修改成功');
}

// DELETE /api/diaries/:id
export async function removeDiary(req, res) {
  const ok = await deleteDiary(req.params.id);
  if (!ok) return res.fail('日记不存在或已被删除', 404);

  res.success({ id: req.params.id }, '删除成功');
}
