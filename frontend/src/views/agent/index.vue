<template>
  <!-- AI 智能体：左侧会话列表 + 右侧对话区，长期记忆用抽屉管理 -->
  <div class="agent-page">
    <aside class="sidebar">
      <div class="sidebar-head">
        <el-button text size="small" @click="$router.push('/')">← 返回首页</el-button>
      </div>
      <div class="brand">AI 智能体</div>
      <el-button type="primary" class="new-chat" :disabled="sending" @click="startNewChat">
        + 新对话
      </el-button>

      <ConversationList
        :list="conversations"
        :active-id="activeId"
        @select="selectConversation"
        @delete="handleDeleteConversation"
      />

      <div class="sidebar-foot">
        <el-button text class="memory-entry" @click="memoryVisible = true">🧠 长期记忆</el-button>
      </div>
    </aside>

    <main class="chat">
      <header class="chat-header">
        <div class="title-wrap">
          <h2 :title="conversationTitle">{{ conversationTitle }}</h2>
          <el-button v-if="activeId && !sending" text size="small" @click="renameActive">
            重命名
          </el-button>
        </div>
        <el-button text @click="memoryVisible = true">🧠 长期记忆</el-button>
      </header>

      <div ref="scrollRef" v-loading="loadingMessages" class="messages">
        <div v-if="!messages.length && !loadingMessages" class="welcome">
          <div class="welcome-icon">🤖</div>
          <h3>你好，我是你的 AI 智能体</h3>
          <p>有什么想聊的？我会在对话中慢慢记住关于你的长期信息。</p>
          <div class="suggestions">
            <button
              v-for="item in suggestions"
              :key="item"
              type="button"
              @click="handleSend(item)"
            >
              {{ item }}
            </button>
          </div>
        </div>

        <MessageBubble
          v-for="message in messages"
          :key="message.id"
          :role="message.role"
          :content="message.content"
        />
        <MessageBubble v-if="sending" role="assistant" typing />
      </div>

      <ChatInput :disabled="sending" @send="handleSend" />
    </main>

    <MemoryDrawer v-model:visible="memoryVisible" />
  </div>
</template>

<script setup>
import { ref, onMounted, nextTick } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import ConversationList from './components/ConversationList.vue';
import MessageBubble from './components/MessageBubble.vue';
import ChatInput from './components/ChatInput.vue';
import MemoryDrawer from './components/MemoryDrawer.vue';
import {
  getConversations,
  createConversation,
  getConversation,
  renameConversation,
  deleteConversation,
  sendMessage
} from '@/api/agent';

const suggestions = [
  '帮我规划一下今天的工作',
  '记住：我喜欢喝美式咖啡',
  '用三句话介绍你自己'
];

const conversations = ref([]);
const activeId = ref(null);
const messages = ref([]);
const conversationTitle = ref('新对话');
const loadingMessages = ref(false);
const sending = ref(false);
const memoryVisible = ref(false);
const scrollRef = ref(null);

async function loadConversations() {
  try {
    const data = await getConversations();
    conversations.value = data.list;
  } catch {
    // 错误提示已由 request.js 统一弹出
  }
}

async function selectConversation(id) {
  if (sending.value || id === activeId.value) return;

  activeId.value = id;
  loadingMessages.value = true;
  try {
    // 消息以服务器为准（规则卡第 7 条）
    const conversation = await getConversation(id);
    messages.value = conversation.messages || [];
    conversationTitle.value = conversation.title;
    scrollToBottom();
  } catch {
    // 错误提示已由 request.js 统一弹出
  } finally {
    loadingMessages.value = false;
  }
}

function startNewChat() {
  if (sending.value) return;
  activeId.value = null;
  messages.value = [];
  conversationTitle.value = '新对话';
}

async function handleSend(text) {
  if (sending.value) return;

  sending.value = true;
  const tempId = `tmp-${Date.now()}`;
  messages.value.push({
    id: tempId,
    role: 'user',
    content: text,
    createdAt: new Date().toISOString()
  });
  scrollToBottom();

  try {
    let id = activeId.value;
    if (!id) {
      const conversation = await createConversation();
      id = conversation.id;
      activeId.value = id;
    }

    const data = await sendMessage(id, text);
    // 用服务器返回的消息替换临时消息
    messages.value = messages.value.filter((m) => m.id !== tempId);
    messages.value.push(data.userMessage, data.assistantMessage);
    if (data.title) conversationTitle.value = data.title;
  } catch {
    // 失败时撤掉临时消息，用户可以直接重发；错误提示已由 request.js 统一弹出
    messages.value = messages.value.filter((m) => m.id !== tempId);
  } finally {
    sending.value = false;
    await loadConversations();
    scrollToBottom();
  }
}

async function renameActive() {
  try {
    const { value } = await ElMessageBox.prompt('输入新的对话标题', '重命名对话', {
      confirmButtonText: '保存',
      cancelButtonText: '取消',
      inputValue: conversationTitle.value,
      inputValidator: (val) => (val && val.trim() ? true : '标题不能为空')
    });

    const conversation = await renameConversation(activeId.value, value.trim());
    conversationTitle.value = conversation.title;
    ElMessage.success('已重命名');
    await loadConversations();
  } catch {
    // 取消或请求失败（错误提示已由 request.js 统一弹出）
  }
}

async function handleDeleteConversation(item) {
  try {
    await ElMessageBox.confirm(`删除对话「${item.title}」后无法恢复，确定吗？`, '删除对话', {
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      type: 'warning'
    });
  } catch {
    return; // 点了取消
  }

  try {
    await deleteConversation(item.id);
    ElMessage.success('对话已删除');

    const wasActive = activeId.value === item.id;
    await loadConversations();

    if (wasActive) {
      if (conversations.value.length) {
        activeId.value = null; // 允许重新选中第一条
        await selectConversation(conversations.value[0].id);
      } else {
        startNewChat();
      }
    }
  } catch {
    // 错误提示已由 request.js 统一弹出
  }
}

async function scrollToBottom() {
  await nextTick();
  const el = scrollRef.value;
  if (el) el.scrollTop = el.scrollHeight;
}

onMounted(async () => {
  await loadConversations();
  if (conversations.value.length) {
    await selectConversation(conversations.value[0].id);
  }
});
</script>

<style scoped>
.agent-page {
  display: flex;
  height: 100vh;
  background: #f5f7fa;
}

.sidebar {
  display: flex;
  flex-direction: column;
  width: 250px;
  flex-shrink: 0;
  background: #fff;
  border-right: 1px solid #ebeef5;
}

.sidebar-head {
  padding: 10px 12px 0;
}

.brand {
  padding: 6px 16px 12px;
  font-size: 17px;
  font-weight: 600;
  color: #303133;
}

.new-chat {
  margin: 0 12px 10px;
}

.sidebar-foot {
  padding: 8px 12px;
  border-top: 1px solid #ebeef5;
}

.memory-entry {
  width: 100%;
  justify-content: flex-start;
}

.chat {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
}

.chat-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 20px;
  background: #fff;
  border-bottom: 1px solid #ebeef5;
}

.title-wrap {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.title-wrap h2 {
  margin: 0;
  font-size: 17px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.messages {
  flex: 1;
  overflow-y: auto;
  padding: 20px 22px 8px;
}

.welcome {
  max-width: 460px;
  margin: 8vh auto 0;
  text-align: center;
  color: #606266;
}

.welcome-icon {
  font-size: 46px;
  line-height: 1;
  margin-bottom: 14px;
}

.welcome h3 {
  margin: 0 0 8px;
  font-size: 20px;
  color: #303133;
}

.welcome p {
  margin: 0 0 22px;
  font-size: 14px;
  line-height: 1.7;
}

.suggestions {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.suggestions button {
  padding: 10px 16px;
  border: 1px solid #dcdfe6;
  border-radius: 8px;
  background: #fff;
  color: #606266;
  font: inherit;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
}

.suggestions button:hover {
  border-color: #409eff;
  color: #409eff;
  background: #ecf5ff;
}

@media (max-width: 768px) {
  .sidebar {
    width: 150px;
  }

  .brand {
    font-size: 15px;
    padding-left: 12px;
  }

  .messages {
    padding: 16px 12px 8px;
  }

  .chat-header {
    padding: 12px;
  }
}
</style>
