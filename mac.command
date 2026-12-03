#!/bin/bash
# 个人工作台 一键启动（macOS）：双击本文件即可，重复运行 = 重启
cd "$(dirname "$0")" || exit 1

if ! command -v node >/dev/null 2>&1; then
  echo "[错误] 没有检测到 Node.js，请先安装：https://nodejs.org/"
  read -n 1 -s -r -p "按任意键关闭…"
  exit 1
fi

node scripts/start.mjs

echo
read -n 1 -s -r -p "服务已停止，按任意键关闭窗口…"
