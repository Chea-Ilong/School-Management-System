export const success = (res, data = null, message = null, statusCode = 200) => {
  const payload = { success: true, data };
  if (message) payload.message = message;
  return res.status(statusCode).json(payload);
};
