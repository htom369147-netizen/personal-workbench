/**
 * 统一响应中间件
 *
 * 项目规则卡第 1 条：
 * 所有接口统一返回 { "code": 0, "msg": "ok", "data": {} }
 * code=0 表示成功；msg 是给用户看的提示文字
 */

export function responseHandler(req, res, next) {
  /**
   * 成功响应
   * @param {*} data 业务数据
   * @param {string} msg 给用户看的提示文字
   */
  res.success = (data = {}, msg = 'ok') => {
    res.json({
      code: 0,
      msg,
      data
    });
  };

  /**
   * 失败响应
   * @param {string} msg 给用户看的提示文字
   * @param {number} code 业务错误码（非 0 即失败）
   * @param {*} data 附加数据
   */
  res.fail = (msg = '请求失败', code = 1, data = null) => {
    res.json({
      code,
      msg,
      data
    });
  };

  next();
}
