/**
 * 健康检查路由
 * 仅做「地址 -> 控制器」的映射，不写业务逻辑
 */
import { Router } from 'express';
import { getHealth } from '../controllers/health.controller.js';

const router = Router();

// GET /api/health  探测后端服务是否正常
router.get('/health', getHealth);

export default router;
