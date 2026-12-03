<template>
  <!-- 单篇日记卡片：展示摘要 + 触发查看/编辑/删除，具体操作由父页面执行 -->
  <el-card class="diary-card" shadow="hover">
    <template #header>
      <div class="card-header">
        <span class="title">{{ diary.title }}</span>
        <span class="mood" :title="mood.text">{{ mood.icon }}</span>
      </div>
    </template>

    <!-- 摘要是纯文本；点击查看完整富文本内容 -->
    <p class="content" @click="$emit('view', diary)">{{ excerpt }}</p>

    <div class="card-footer">
      <span class="time">{{ formatTime(diary.updatedAt) }}</span>
      <div class="actions">
        <el-button size="small" @click="$emit('edit', diary)">修改</el-button>
        <el-button size="small" type="danger" plain @click="$emit('delete', diary)">
          删除
        </el-button>
      </div>
    </div>
  </el-card>
</template>

<script setup>
import { computed } from 'vue';
import { getMood, stripHtml, formatTime } from '../diary.utils';

const props = defineProps({
  diary: { type: Object, required: true }
});

defineEmits(['view', 'edit', 'delete']);

const mood = computed(() => getMood(props.diary.mood));

// 列表只展示纯文本摘要，避免富文本里的标签撑破卡片
const excerpt = computed(() => stripHtml(props.diary.content));
</script>

<style scoped>
.diary-card {
  margin-bottom: 16px;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.title {
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mood {
  font-size: 22px;
  line-height: 1;
  flex-shrink: 0;
}

.content {
  margin: 0;
  color: #606266;
  word-break: break-word;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  cursor: pointer;
}

.content:hover {
  color: #409eff;
}

.card-footer {
  margin-top: 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.time {
  font-size: 12px;
  color: #909399;
}
</style>
