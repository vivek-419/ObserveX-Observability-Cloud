const VALID_ROLES = ['Admin', 'Manager', 'Operator'];

const allowRoles = (...roles) => {
  const invalidRoles = roles.filter((role) => !VALID_ROLES.includes(role));

  if (roles.length === 0 || invalidRoles.length > 0) {
    throw new Error(`Invalid role configuration: ${invalidRoles.join(', ')}`);
  }

  return (req, res, next) => {
    const user = req.session?.user;

    if (!user) {
      return res.redirect('/login');
    }

    if (!roles.includes(user.role)) {
      return res.redirect('/dashboard?error=Access+denied+for+your+role.');
    }

    return next();
  };
};

module.exports = {
  allowRoles,
  isAdmin: allowRoles('Admin'),
  canManageServers: allowRoles('Admin', 'Operator'),
  canManageAlerts: allowRoles('Admin', 'Manager'),
  canManageIncidents: allowRoles('Admin', 'Operator'),
  canViewReports: allowRoles('Admin', 'Manager'),
  canViewDashboard: allowRoles('Admin', 'Manager', 'Operator'),
};
