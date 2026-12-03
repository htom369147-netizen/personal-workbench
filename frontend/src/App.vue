<template>
  <!-- 根组件：只负责承载当前路由对应的页面 -->
  <router-view />
</template>

<script setup>
// 根组件暂无额外逻辑
</script>

<style>
/* 全局基础样式 */
* {
  box-sizing: border-box;
}

body {
  margin: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Microsoft YaHei',
    sans-serif;
  background-color: #f5f7fa;
}
</style>
