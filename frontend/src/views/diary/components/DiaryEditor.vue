<template>
  <!-- 新建/编辑日记的弹窗表单：只管表单本身，保存结果交给父页面处理 -->
  <el-dialog
    :model-value="visible"
    :title="isEdit ? '修改日记' : '写日记'"
    width="680px"
    :close-on-click-modal="false"
    destroy-on-close
    @update:model-value="$emit('update:visible', $event)"
    @open="fillForm"
  >
    <el-form ref="formRef" :model="form" :rules="rules" label-width="60px">
      <el-form-item label="标题" prop="title">
        <el-input
          v-model="form.title"
          maxlength="100"
          show-word-limit
          placeholder="今天发生了什么？"
        />
      </el-form-item>

      <el-form-item label="心情" prop="mood">
        <div class="mood-picker">
          <button
            v-for="m in MOODS"
            :key="m.value"
            type="button"
            class="mood-option"
            :class="{ active: form.mood === m.value }"
            :title="m.text"
            @click="form.mood = m.value"
          >
            <span class="mood-icon">{{ m.icon }}</span>
            <span class="mood-text">{{ m.text }}</span>
          </button>
        </div>
      </el-form-item>

      <el-form-item label="正文">
        <RichEditor ref="richRef" :initial-html="editorHtml">
          <template #actions>
            <el-button
              size="small"
              type="primary"
              plain
              :loading="polishing"
              title="让 DeepSeek 把正文润色得更通顺"
              @click="handlePolish"
            >
              ✨ 使用 DeepSeek 优化
            </el-button>
          </template>
        </RichEditor>
      </el-form-item>
    </el-form>

    <template #footer>
      <el-button @click="$emit('update:visible', false)">取消</el-button>
      <el-button type="primary" :loading="saving" @click="submit">
        保存
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, computed, reactive } from 'vue';
import { ElMessage } from 'element-plus';
import { MOODS, stripHtml, toHtml } from '../diary.utils';
import RichEditor from './RichEditor.vue';
import { polishDiary } from '@/api/ai';

const props = defineProps({
  visible: { type: Boolean, required: true },
  // 编辑时传入原日记对象；新建时传 null
  diary: { type: Object, default: null },
  saving: { type: Boolean, default: false }
});

const emit = defineEmits(['update:visible', 'save']);

const isEdit = computed(() => !!props.diary);

const formRef = ref(null);
const richRef = ref(null);
const form = reactive({ title: '', mood: 'normal' });
// 编辑器初始内容：弹窗每次打开时重设（RichEditor 是挂载时读取）
const editorHtml = ref('');
const polishing = ref(false);

const rules = {
  title: [{ required: true, message: '标题不能为空', trigger: 'blur' }],
  mood: [{ required: true, message: '选一个心情', trigger: 'change' }]
};

// 弹窗每次打开时填充表单：新建清空；编辑时旧的纯文本内容转成 HTML
function fillForm() {
  form.title = props.diary?.title ?? '';
  form.mood = props.diary?.mood ?? 'normal';
  editorHtml.value = props.diary ? toHtml(props.diary.content) : '';
  formRef.value?.clearValidate();
}

// 让 DeepSeek 润色当前正文，并把结果写回编辑器
async function handlePolish() {
  const html = richRef.value?.getHtml() ?? '';
  if (!stripHtml(html)) {
    ElMessage.warning('先写点内容，再让 DeepSeek 帮你优化');
    return;
  }

  polishing.value = true;
  try {
    // 后端返回纯文本，这里按段落转回 HTML 再渲染
    const { polished } = await polishDiary({ title: form.title, content: html });
    richRef.value.setHtml(toHtml(polished));
    ElMessage.success('优化完成，已替换正文');
  } catch {
    // 失败原因已由 request.js 统一弹出提示，这里无需重复处理
  } finally {
    polishing.value = false;
  }
}

async function submit() {
  // 先校验标题和心情
  await formRef.value.validate();

  // 正文直接从编辑器实例读取
  const html = richRef.value?.getHtml() ?? '';
  if (!stripHtml(html)) {
    ElMessage.error('正文不能为空');
    return;
  }

  emit('save', { title: form.title, mood: form.mood, content: html });
}
</script>

<style scoped>
.mood-picker {
  display: flex;
  gap: 12px;
}

.mood-option {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 8px 16px;
  border: 1px solid #dcdfe6;
  border-radius: 8px;
  background: #fff;
  cursor: pointer;
  transition: all 0.15s;
}

.mood-option:hover {
  border-color: #409eff;
}

.mood-option.active {
  border-color: #409eff;
  background: #ecf5ff;
}

.mood-icon {
  font-size: 28px;
  line-height: 1;
}

.mood-text {
  font-size: 12px;
  color: #606266;
}
</style>
