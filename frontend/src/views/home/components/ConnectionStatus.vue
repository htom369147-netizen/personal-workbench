<template>
  <!-- 连接状态小组件：只负责根据 status 展示，不自己请求接口 -->
  <el-card class="connection-status" shadow="hover">
    <el-result
      v-if="status === 'connected'"
      icon="success"
      title="后端已连接"
      :sub-title="`服务器时间：${formatTime(serverTime)}`"
    />
    <el-result
      v-else-if="status === 'error'"
      icon="error"
      title="后端未连接"
      sub-title="请确认后端服务已启动（端口 3000）"
    >
      <template #extra>
        <el-button type="primary" @click="$emit('retry')">重新检测</el-button>
      </template>
    </el-result>
    <el-result v-else icon="info" title="正在连接后端…" sub-title="请稍候" />
  </el-card>
</template>

<script setup>
defineProps({
  // loading | connected | error
  status: {
    type: String,
    required: true
  },
  serverTime: {
    type: String,
    default: ''
  }
});

defineEmits(['retry']);

function formatTime(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  return date.toLocaleString('zh-CN', { hour12: false });
}
</script>

<style scoped>
.connection-status {
  width: 480px;
  max-width: 100%;
}
</style>
