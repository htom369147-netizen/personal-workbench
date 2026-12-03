/**
 * 日记路由：仅做「地址 -> 控制器」映射
 */
import { Router } from 'express';
import {
  getDiaries,
  postDiary,
  putDiary,
  removeDiary
} from '../controllers/diary.controller.js';

const router = Router();

router.get('/diaries', getDiaries); // 列表，支持 ?keyword= 按标题搜索
router.post('/diaries', postDiary); // 新建
router.put('/diaries/:id', putDiary); // 修改
router.delete('/diaries/:id', removeDiary); // 删除

export default router;
