<template>
  <!-- 单条消息气泡：用户消息靠右，AI 消息靠左 -->
  <div class="message" :class="role">
    <div class="avatar">{{ role === 'user' ? '我' : 'AI' }}</div>
    <div class="bubble">
      <div v-if="typing" class="typing" aria-label="AI 正在输入">
        <span></span><span></span><span></span>
      </div>
      <div v-else class="content">{{ content }}</div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  role: { type: String, default: 'assistant' },
  content: { type: String, default: '' },
  typing: { type: Boolean, default: false }
});
</script>

<style scoped>
.message {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin-bottom: 18px;
}

.message.user {
  flex-direction: row-reverse;
}

.avatar {
  flex-shrink: 0;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  color: #fff;
  background: #909399;
  user-select: none;
}

.message.assistant .avatar {
  background: linear-gradient(135deg, #409eff, #79bbff);
}

.message.user .avatar {
  background: #67c23a;
}

.bubble {
  max-width: 72%;
  padding: 10px 14px;
  border-radius: 10px;
  background: #fff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
}

.message.user .bubble {
  background: #409eff;
  color: #fff;
}

.content {
  white-space: pre-wrap;
  word-break: break-word;
  line-height: 1.7;
  font-size: 14px;
}

.typing {
  display: flex;
  align-items: center;
  gap: 5px;
  height: 22px;
}

.typing span {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #a8abb2;
  animation: blink 1.2s infinite ease-in-out;
}

.typing span:nth-child(2) {
  animation-delay: 0.2s;
}

.typing span:nth-child(3) {
  animation-delay: 0.4s;
}

@keyframes blink {
  0%,
  80%,
  100% {
    opacity: 0.3;
    transform: translateY(0);
  }
  40% {
    opacity: 1;
    transform: translateY(-3px);
  }
}

@media (max-width: 768px) {
  .bubble {
    max-width: 80%;
  }
}
</style>
