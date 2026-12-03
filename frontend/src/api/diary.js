/**
 * 日记相关接口
 */
import request from './request';

/** 获取日记列表，keyword 可选（按标题搜索） */
export function getDiaries(keyword = '') {
  return request.get('/diaries', { params: { keyword } });
}

/** 新建日记：{ title, content, mood } */
export function createDiary(payload) {
  return request.post('/diaries', payload);
}

/** 修改日记 */
export function updateDiary(id, payload) {
  return request.put(`/diaries/${id}`, payload);
}

/** 删除日记 */
export function deleteDiary(id) {
  return request.delete(`/diaries/${id}`);
}
