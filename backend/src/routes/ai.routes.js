/**
 * AI 相关路由
 */
import { Router } from 'express';
import { polish } from '../controllers/ai.controller.js';

const router = Router();

// 使用 DeepSeek 优化日记正文
router.post('/ai/polish', polish);

export default router;
