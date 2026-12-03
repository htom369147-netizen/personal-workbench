/**
 * 日记功能内的共享配置与小工具
 */

// 心情选项：图标 + 文字 + Element Plus 标签颜色
export const MOODS = [
  { value: 'good', icon: '😄', text: '好', tagType: 'success' },
  { value: 'normal', icon: '😐', text: '一般', tagType: 'info' },
  { value: 'bad', icon: '😞', text: '差', tagType: 'danger' }
];

export function getMood(value) {
  return MOODS.find((m) => m.value === value) ?? MOODS[1];
}

// 去掉 HTML 标签，拿到纯文本（用于列表摘要、长度统计）
export function stripHtml(html) {
  return String(html ?? '')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .trim();
}

// 判断内容是否已是富文本 HTML
export function isHtml(content) {
  return /<[a-z][\s\S]*>/i.test(String(content ?? ''));
}

/**
 * 旧数据是纯文本（换行分隔），富文本是 HTML。
 * 统一转成 HTML 用于展示 / 编辑，纯文本按段落包裹并转义。
 */
export function toHtml(content) {
  const text = String(content ?? '');
  if (isHtml(text)) return text;
  const escaped = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  return escaped
    .split(/\n+/)
    .map((line) => `<p>${line || '<br>'}</p>`)
    .join('');
}

export function formatTime(isoString) {
  if (!isoString) return '';
  return new Date(isoString).toLocaleString('zh-CN', { hour12: false });
}
