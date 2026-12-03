/**
 * 路由表
 * 以后新增页面：在 src/views 下建功能文件夹，再到这里注册路由
 */
import { createRouter, createWebHistory } from 'vue-router';

const routes = [
  {
    path: '/',
    name: 'home',
    // 路由懒加载：页面多了以后首屏更快
    component: () => import('@/views/home/index.vue'),
    meta: { title: '首页' }
  },
  {
    path: '/diary',
    name: 'diary',
    component: () => import('@/views/diary/index.vue'),
    meta: { title: '我的日记' }
  },
  {
    path: '/agent',
    name: 'agent',
    component: () => import('@/views/agent/index.vue'),
    meta: { title: 'AI 智能体' }
  }
];

const router = createRouter({
  history: createWebHistory(),
  routes
});

export default router;
