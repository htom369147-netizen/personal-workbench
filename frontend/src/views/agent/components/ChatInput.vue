<template>
  <!-- 输入区：Enter 发送，Shift + Enter 换行 -->
  <div class="chat-input">
    <el-input
      v-model="text"
      type="textarea"
      :autosize="{ minRows: 1, maxRows: 5 }"
      resize="none"
      :disabled="disabled"
      placeholder="说点什么…（Enter 发送，Shift + Enter 换行）"
      @keydown.enter.exact.prevent="submit"
    />
    <el-button
      type="primary"
      class="send-btn"
      :loading="disabled"
      :disabled="!text.trim()"
      @click="submit"
    >
      发送
    </el-button>
  </div>
</template>

<script setup>
import { ref } from 'vue';

const props = defineProps({
  disabled: { type: Boolean, default: false }
});

const emit = defineEmits(['send']);
const text = ref('');

function submit() {
  if (props.disabled) return;
  const value = text.value.trim();
  if (!value) return;

  emit('send', value);
  text.value = '';
}
</script>

<style scoped>
.chat-input {
  display: flex;
  align-items: flex-end;
  gap: 10px;
  padding: 14px 20px;
  background: #fff;
  border-top: 1px solid #ebeef5;
}

.send-btn {
  flex-shrink: 0;
  height: 40px;
}
</style>
