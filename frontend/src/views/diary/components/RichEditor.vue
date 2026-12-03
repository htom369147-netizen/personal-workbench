<template>
  <div class="rich-editor">
    <div class="re-toolbar">
      <div class="re-tools">
        <button
          v-for="btn in buttons"
          :key="btn.cmd"
          type="button"
          class="re-btn"
          :title="btn.title"
          :style="btn.style"
          @mousedown.prevent
          @click="exec(btn)"
        >{{ btn.label }}</button>
      </div>
      <!-- 右侧扩展区：放「使用 DeepSeek 优化」这类动作按钮 -->
      <div class="re-actions">
        <slot name="actions" />
      </div>
    </div>
    <div
      ref="contentRef"
      class="re-content"
      contenteditable="true"
      :data-placeholder="placeholder"
      @input="emitChange"
      @paste="handlePaste"
    ></div>
  </div>
</template>

<script setup>
/**
 * 轻量富文本编辑器（零依赖，基于浏览器原生 contenteditable + execCommand）
 * 只保留写日记常用的排版：加粗/斜体/下划线/删除线/列表/引用/撤销重做
 */
import { ref, onMounted } from 'vue';

const props = defineProps({
  // 首次挂载时渲染的初始 HTML（旧日记是纯文本，父组件已先转成 HTML）
  initialHtml: { type: String, default: '' },
  placeholder: { type: String, default: '随便写点什么…' }
});

const emit = defineEmits(['change']);
const contentRef = ref(null);

const buttons = [
  { cmd: 'bold', label: 'B', title: '加粗', style: 'font-weight:700' },
  { cmd: 'italic', label: 'I', title: '斜体', style: 'font-style:italic;font-family:Georgia,serif' },
  { cmd: 'underline', label: 'U', title: '下划线', style: 'text-decoration:underline' },
  { cmd: 'strikeThrough', label: 'S', title: '删除线', style: 'text-decoration:line-through' },
  { cmd: 'insertUnorderedList', label: '• —', title: '无序列表' },
  { cmd: 'insertOrderedList', label: '1.', title: '有序列表' },
  { cmd: 'formatBlock:<blockquote>', label: '❝', title: '引用' },
  { cmd: 'removeFormat', label: '✕', title: '清除格式' },
  { cmd: 'undo', label: '↶', title: '撤销' },
  { cmd: 'redo', label: '↷', title: '重做' }
];

function exec(btn) {
  const [cmd, value] = btn.cmd.split(':');
  document.execCommand(cmd, false, value || null);
  contentRef.value?.focus();
  emitChange();
}

function emitChange() {
  emit('change', contentRef.value?.innerHTML ?? '');
}

// 粘贴一律按纯文本插入，避免从别的网页复制来的样式把排版弄乱
function handlePaste(event) {
  event.preventDefault();
  const text = event.clipboardData?.getData('text/plain') ?? '';
  document.execCommand('insertText', false, text);
}

onMounted(() => {
  if (props.initialHtml) contentRef.value.innerHTML = props.initialHtml;
});

defineExpose({
  getHtml: () => contentRef.value?.innerHTML ?? '',
  setHtml(html) {
    if (contentRef.value) contentRef.value.innerHTML = html ?? '';
    emitChange();
  },
  focus: () => contentRef.value?.focus()
});
</script>

<style scoped>
.rich-editor {
  width: 100%;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  background: #fff;
}

.re-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 4px 8px;
  border-bottom: 1px solid #e4e7ed;
}

.re-tools {
  display: flex;
  align-items: center;
  gap: 2px;
  flex-wrap: wrap;
}

.re-btn {
  min-width: 28px;
  height: 26px;
  padding: 0 6px;
  border: none;
  border-radius: 4px;
  background: transparent;
  color: #606266;
  font-size: 13px;
  line-height: 1;
  cursor: pointer;
}

.re-btn:hover {
  background: #f5f7fa;
  color: #409eff;
}

.re-actions {
  flex-shrink: 0;
}

.re-content {
  min-height: 280px;
  max-height: 420px;
  padding: 12px 14px;
  overflow-y: auto;
  outline: none;
  line-height: 1.7;
  word-break: break-word;
  font-size: 14px;
}

.re-content:empty::before {
  content: attr(data-placeholder);
  color: #c0c4cc;
}

.re-content :deep(blockquote) {
  margin: 8px 0;
  padding: 6px 12px;
  border-left: 4px solid #dcdfe6;
  color: #606266;
  background: #f5f7fa;
}

.re-content :deep(ul),
.re-content :deep(ol) {
  padding-left: 22px;
}
</style>
