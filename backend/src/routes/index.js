/**
 * 路由聚合入口
 * 以后新增功能：新建 xxx.routes.js，然后到这里注册
 */
import { Router } from 'express';
import healthRoutes from './health.routes.js';
import diaryRoutes from './diary.routes.js';
import aiRoutes from './ai.routes.js';
import agentRoutes from './agent.routes.js';

const router = Router();

router.use(healthRoutes);
router.use(diaryRoutes);
router.use(aiRoutes);
router.use(agentRoutes);

export default router;
