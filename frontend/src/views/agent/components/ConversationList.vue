<template>
  <!-- 会话列表：只负责展示和触发选择/删除，具体操作由父页面执行 -->
  <div class="conversation-list">
    <div v-if="!list.length" class="empty">还没有对话<br />点上方「新对话」开始</div>

    <button
      v-for="item in list"
      :key="item.id"
      type="button"
      class="conversation-item"
      :class="{ active: item.id === activeId }"
      @click="$emit('select', item.id)"
    >
      <span class="info">
        <span class="title">{{ item.title }}</span>
        <span class="time">{{ formatTime(item.updatedAt) }}</span>
      </span>
      <span class="delete" title="删除对话" @click.stop="$emit('delete', item)">×</span>
    </button>
  </div>
</template>

<script setup>
defineProps({
  list: { type: Array, default: () => [] },
  activeId: { type: String, default: null }
});

defineEmits(['select', 'delete']);

function formatTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  const now = new Date();
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');

  if (date.toDateString() === now.toDateString()) return `${hh}:${mm}`;

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return `昨天 ${hh}:${mm}`;

  if (date.getFullYear() === now.getFullYear()) {
    return `${date.getMonth() + 1}月${date.getDate()}日`;
  }
  return `${date.getFullYear()}/${date.getMonth() + 1}/${date.getDate()}`;
}
</script>

<style scoped>
.conversation-list {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

.empty {
  padding: 24px 12px;
  color: #909399;
  font-size: 13px;
  line-height: 1.8;
  text-align: center;
}

.conversation-item {
  position: relative;
  display: flex;
  align-items: center;
  width: 100%;
  padding: 10px 12px;
  margin-bottom: 4px;
  border: none;
  border-radius: 8px;
  background: transparent;
  cursor: pointer;
  text-align: left;
  font: inherit;
  color: #303133;
}

.conversation-item:hover {
  background: #f2f6fc;
}

.conversation-item.active {
  background: #ecf5ff;
  color: #409eff;
}

.info {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  flex: 1;
}

.title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 14px;
}

.time {
  font-size: 12px;
  color: #a8abb2;
}

.delete {
  flex-shrink: 0;
  padding: 0 4px;
  color: #c0c4cc;
  font-size: 18px;
  line-height: 1;
  opacity: 0;
  transition: opacity 0.2s;
}

.conversation-item:hover .delete {
  opacity: 1;
}

.delete:hover {
  color: #f56c6c;
}
</style>
