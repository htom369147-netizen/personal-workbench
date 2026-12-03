/**
 * axios 统一封装
 *
 * 配合后端规则卡第 1 条：
 * 后端响应统一为 { code, msg, data }，code === 0 才算成功；
 * msg 是给用户看的提示文字，失败时直接弹给用户看。
 */
import axios from 'axios';
import { ElMessage } from 'element-plus';

const request = axios.create({
  // 开发期走 Vite 代理（见 vite.config.js），无需写完整域名
  baseURL: '/api',
  timeout: 10000
});

// 响应拦截器：统一拆包、统一报错
request.interceptors.response.use(
  (response) => {
    const res = response.data;

    // 非标准响应（例如以后下载文件等场景），直接返回原始数据
    if (typeof res !== 'object' || res === null || !('code' in res)) {
      return res;
    }

    if (res.code === 0) {
      // 成功：把 data 交给调用方
      return res.data;
    }

    // 业务失败：弹出后端给的提示
    ElMessage.error(res.msg || '请求失败');
    return Promise.reject(new Error(res.msg || '请求失败'));
  },
  (error) => {
    // 网络层错误（后端没启动、超时、500 等）
    const message = error.response?.data?.msg || '网络异常，请检查后端是否已启动';
    ElMessage.error(message);
    return Promise.reject(error);
  }
);

export default request;
