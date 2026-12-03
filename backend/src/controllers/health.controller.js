/**
 * 健康检查控制器
 * 路由只负责匹配地址，具体逻辑写在控制器这一层
 */

export function getHealth(req, res) {
  res.success({
    status: 'connected',
    service: 'personal-workbench',
    // 服务器时间：以后前端展示时间也以服务器返回为准
    serverTime: new Date().toISOString()
  }, 'ok');
}
