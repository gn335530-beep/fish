/* Express 4 不會自動接住 async handler 的 rejection；統一轉給 next(err)。 */

function asyncHandler(fn) {
  return function (req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = { asyncHandler: asyncHandler };
