<template>
  <!-- 日记页：管数据和交互，展示交给子组件 -->
  <div class="diary-page">
    <div class="toolbar">
      <div class="left">
        <el-button text @click="$router.push('/')">← 返回首页</el-button>
        <h2 class="page-title">我的日记</h2>
      </div>
      <div class="right">
        <el-input
          v-model="keyword"
          placeholder="按标题搜索…"
          clearable
          style="width: 240px"
          @input="loadDiaries"
          @clear="loadDiaries"
        />
        <el-button type="primary" @click="openCreate">写日记</el-button>
      </div>
    </div>

    <el-empty v-if="!loading && diaries.length === 0" :description="emptyText" />

    <div v-loading="loading">
      <DiaryCard
        v-for="diary in diaries"
        :key="diary.id"
        :diary="diary"
        @view="openView"
        @edit="openEdit"
        @delete="confirmDelete"
      />
    </div>

    <DiaryEditor
      v-model:visible="editorVisible"
      :diary="editingDiary"
      :saving="saving"
      @save="saveDiary"
    />

    <DiaryViewer v-model:visible="viewerVisible" :diary="viewingDiary" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import DiaryCard from './components/DiaryCard.vue';
import DiaryEditor from './components/DiaryEditor.vue';
import DiaryViewer from './components/DiaryViewer.vue';
import {
  getDiaries,
  createDiary,
  updateDiary,
  deleteDiary
} from '@/api/diary';

const diaries = ref([]);
const keyword = ref('');
const loading = ref(false);
const editorVisible = ref(false);
const editingDiary = ref(null);
const saving = ref(false);
const viewerVisible = ref(false);
const viewingDiary = ref(null);

const emptyText = computed(() =>
  keyword.value ? `没有找到标题含「${keyword.value}」的日记` : '还没有日记，点右上角写一篇吧'
);

async function loadDiaries() {
  loading.value = true;
  try {
    const data = await getDiaries(keyword.value);
    diaries.value = data.list;
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  editingDiary.value = null;
  editorVisible.value = true;
}

function openEdit(diary) {
  editingDiary.value = diary;
  editorVisible.value = true;
}

function openView(diary) {
  viewingDiary.value = diary;
  viewerVisible.value = true;
}

async function saveDiary(form) {
  saving.value = true;
  try {
    if (editingDiary.value) {
      await updateDiary(editingDiary.value.id, form);
      ElMessage.success('修改成功');
    } else {
      await createDiary(form);
      ElMessage.success('保存成功');
    }
    editorVisible.value = false;
    await loadDiaries();
  } catch {
    // 错误提示已由 request.js 统一弹出
  } finally {
    saving.value = false;
  }
}

async function confirmDelete(diary) {
  try {
    await ElMessageBox.confirm(
      `确定要删除「${diary.title}」吗？删除后无法恢复。`,
      '删除确认',
      { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' }
    );
  } catch {
    return; // 点了取消
  }
  await deleteDiary(diary.id);
  ElMessage.success('删除成功');
  await loadDiaries();
}

onMounted(loadDiaries);
</script>

<style scoped>
.diary-page {
  max-width: 760px;
  margin: 0 auto;
  padding: 24px 16px 48px;
}

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 20px;
}

.left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.page-title {
  margin: 0;
  font-size: 20px;
}

.right {
  display: flex;
  align-items: center;
  gap: 12px;
}
</style>
