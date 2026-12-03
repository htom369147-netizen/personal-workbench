<template>
  <!-- 长期记忆面板：查看、手动添加、修改、删除 -->
  <el-drawer v-model="visible" :title="`长期记忆（${memories.length}）`" size="420px">
    <p class="tip">
      这些是智能体长期记住的关于你的信息，每次对话都会自动参考。你可以随时修改或删除。
    </p>

    <div class="add-row">
      <el-input
        v-model="draft"
        placeholder="手动添加，例如：我喜欢喝美式咖啡"
        maxlength="300"
        @keyup.enter="add"
      />
      <el-button type="primary" :loading="adding" :disabled="!draft.trim()" @click="add">
        添加
      </el-button>
    </div>

    <el-empty
      v-if="!loading && !memories.length"
      description="还没有记忆，多聊几句我会慢慢记住你"
    />

    <div v-loading="loading" class="memory-list">
      <div v-for="memory in memories" :key="memory.id" class="memory-item">
        <template v-if="editingId === memory.id">
          <el-input v-model="editingText" size="small" maxlength="300" @keyup.enter="saveEdit(memory)" />
          <div class="actions">
            <el-button size="small" type="primary" :loading="saving" @click="saveEdit(memory)">
              保存
            </el-button>
            <el-button size="small" @click="cancelEdit">取消</el-button>
          </div>
        </template>

        <template v-else>
          <div class="content">{{ memory.content }}</div>
          <div class="actions">
            <el-button size="small" text @click="startEdit(memory)">修改</el-button>
            <el-button size="small" text type="danger" @click="remove(memory)">删除</el-button>
          </div>
        </template>
      </div>
    </div>
  </el-drawer>
</template>

<script setup>
import { ref, watch } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import {
  getMemories,
  createMemory,
  updateMemory,
  deleteMemory
} from '@/api/agent';

const visible = defineModel('visible', { type: Boolean, default: false });

const memories = ref([]);
const loading = ref(false);
const draft = ref('');
const adding = ref(false);
const editingId = ref(null);
const editingText = ref('');
const saving = ref(false);

async function load() {
  loading.value = true;
  try {
    const data = await getMemories();
    memories.value = data.list;
  } catch {
    // 错误提示已由 request.js 统一弹出
  } finally {
    loading.value = false;
  }
}

watch(visible, (open) => {
  if (open) load();
});

async function add() {
  const content = draft.value.trim();
  if (!content || adding.value) return;

  adding.value = true;
  try {
    await createMemory(content);
    draft.value = '';
    ElMessage.success('已记住');
    await load();
  } catch {
    // 错误提示已由 request.js 统一弹出
  } finally {
    adding.value = false;
  }
}

function startEdit(memory) {
  editingId.value = memory.id;
  editingText.value = memory.content;
}

function cancelEdit() {
  editingId.value = null;
  editingText.value = '';
}

async function saveEdit(memory) {
  const content = editingText.value.trim();
  if (!content || saving.value) return;

  saving.value = true;
  try {
    await updateMemory(memory.id, content);
    ElMessage.success('已更新');
    cancelEdit();
    await load();
  } catch {
    // 错误提示已由 request.js 统一弹出
  } finally {
    saving.value = false;
  }
}

async function remove(memory) {
  try {
    await ElMessageBox.confirm(`确定删除这条记忆吗？\n「${memory.content}」`, '删除记忆', {
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      type: 'warning'
    });
  } catch {
    return; // 点了取消
  }

  try {
    await deleteMemory(memory.id);
    ElMessage.success('已删除');
    await load();
  } catch {
    // 错误提示已由 request.js 统一弹出
  }
}
</script>

<style scoped>
.tip {
  margin: 0 0 14px;
  color: #909399;
  font-size: 13px;
  line-height: 1.7;
}

.add-row {
  display: flex;
  gap: 10px;
  margin-bottom: 18px;
}

.memory-list {
  min-height: 80px;
}

.memory-item {
  padding: 12px 14px;
  margin-bottom: 10px;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  background: #fafbfc;
}

.content {
  font-size: 14px;
  line-height: 1.7;
  color: #303133;
  word-break: break-word;
}

.actions {
  display: flex;
  justify-content: flex-end;
  gap: 4px;
  margin-top: 8px;
}
</style>
