export const requireRole = (...roles) => {
  return (req, res, next) => {
    const role = req.appUser?.role;
    if (!role || !roles.includes(role)) {
      return res.status(403).json({ success: false, message: 'Insufficient role permissions' });
    }
    next();
  };
};
