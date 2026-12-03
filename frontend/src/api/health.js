/**
 * 健康检查相关接口
 */
import request from './request';

/**
 * 探测后端服务是否正常
 * GET /api/health
 * 成功时返回 { status, service, serverTime }
 */
export function getHealth() {
  return request.get('/health');
}
