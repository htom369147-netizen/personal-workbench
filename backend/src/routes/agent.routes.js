/**
 * AI 智能体路由：仅做「地址 -> 控制器」映射
 *
 * wrap 用于兜住异步控制器抛出的异常，交给 app.js 的统一错误处理，
 * 保证接口响应格式始终是 { code, msg, data }
 */
import { Router } from 'express';
import {
  getConversations,
  postConversation,
  getConversationDetail,
  putConversation,
  removeConversation,
  postMessage,
  getMemories,
  postMemory,
  putMemory,
  removeMemory
} from '../controllers/agent.controller.js';

const router = Router();

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// 会话
router.get('/agent/conversations', wrap(getConversations));
router.post('/agent/conversations', wrap(postConversation));
router.get('/agent/conversations/:id', wrap(getConversationDetail));
router.put('/agent/conversations/:id', wrap(putConversation));
router.delete('/agent/conversations/:id', wrap(removeConversation));
router.post('/agent/conversations/:id/messages', wrap(postMessage));

// 长期记忆
router.get('/agent/memories', wrap(getMemories));
router.post('/agent/memories', wrap(postMemory));
router.put('/agent/memories/:id', wrap(putMemory));
router.delete('/agent/memories/:id', wrap(removeMemory));

export default router;
