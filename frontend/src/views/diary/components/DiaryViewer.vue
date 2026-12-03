<template>
  <!-- 查看完整日记的弹窗：富文本渲染正文 -->
  <el-dialog
    :model-value="visible"
    width="640px"
    destroy-on-close
    @update:model-value="$emit('update:visible', $event)"
  >
    <template #header>
      <div class="viewer-header">
        <span class="title">{{ diary?.title }}</span>
        <span class="mood" :title="mood.text">{{ mood.icon }}</span>
      </div>
    </template>

    <!-- 内容来自自己的后端，且编辑器只产出基础标签；旧纯文本已转成 HTML -->
    <div class="viewer-content" v-html="htmlContent"></div>

    <div class="viewer-time">{{ formatTime(diary?.updatedAt) }}</div>
  </el-dialog>
</template>

<script setup>
import { computed } from 'vue';
import { getMood, toHtml, formatTime } from '../diary.utils';

const props = defineProps({
  visible: { type: Boolean, required: true },
  diary: { type: Object, default: null }
});

defineEmits(['update:visible']);

const mood = computed(() => getMood(props.diary?.mood));
const htmlContent = computed(() => toHtml(props.diary?.content));
</script>

<style scoped>
.viewer-header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-right: 24px;
}

.viewer-header .title {
  font-size: 18px;
  font-weight: 600;
}

.viewer-header .mood {
  font-size: 22px;
  line-height: 1;
}

.viewer-content {
  min-height: 120px;
  max-height: 60vh;
  overflow-y: auto;
  line-height: 1.7;
  word-break: break-word;
}

/* 富文本内容的基础排版 */
.viewer-content :deep(blockquote) {
  margin: 8px 0;
  padding: 8px 16px;
  border-left: 4px solid #dcdfe6;
  color: #606266;
  background: #f5f7fa;
}

.viewer-content :deep(a) {
  color: #409eff;
}

.viewer-time {
  margin-top: 16px;
  font-size: 12px;
  color: #909399;
  text-align: right;
}
</style>
