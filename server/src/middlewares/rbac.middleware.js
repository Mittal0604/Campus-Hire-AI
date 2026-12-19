/**
 * Role-based access control middleware.
 * Must be placed after verifyToken so req.user is populated from the database.
 */
export const authorizeRoles = (...allowedRoles) => {
  const normalizedAllowed = allowedRoles.map((role) => String(role).toLowerCase());

  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        message: 'Authentication required.',
      });
    }

    const userRole = String(req.user.role || '').toLowerCase();
    if (!normalizedAllowed.includes(userRole)) {
      return res.status(403).json({
        message: 'Forbidden: you do not have permission to perform this action.',
      });
    }

    return next();
  };
};
