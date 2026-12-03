<template>
  <!-- 首页：负责拉取数据，展示交给子组件 -->
  <div class="home-page">
    <ConnectionStatus
      :status="status"
      :server-time="serverTime"
      @retry="checkBackend"
    />
    <div v-if="status === 'connected'" class="entries">
      <el-button type="primary" @click="$router.push('/diary')">
        进入我的日记
      </el-button>
      <el-button type="success" @click="$router.push('/agent')">
        和 AI 智能体聊聊
      </el-button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import ConnectionStatus from './components/ConnectionStatus.vue';
import { getHealth } from '@/api/health';

// loading  | 正在请求后端
// connected | 后端已连接（code === 0）
// error    | 连不上或返回失败
const status = ref('loading');
const serverTime = ref('');

async function checkBackend() {
  status.value = 'loading';
  try {
    const data = await getHealth();
    serverTime.value = data.serverTime;
    status.value = 'connected';
  } catch (e) {
    status.value = 'error';
  }
}

onMounted(() => {
  checkBackend();
});
</script>

<style scoped>
.home-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.entries {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px;
  margin-top: 16px;
}
</style>
