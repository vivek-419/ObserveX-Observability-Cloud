/**
 * Protects private routes with session-based authentication.
 */
const requireAuth = (req, res, next) => {
  if (!req.session?.user) {
    return res.redirect('/login');
  }

  // Make the authenticated user available to subsequent middleware and EJS.
  res.locals.currentUser = req.session.user;
  return next();
};

/**
 * Exposes the session user to every EJS template, including public pages.
 */
const exposeCurrentUser = (req, res, next) => {
  res.locals.currentUser = req.session?.user || null;
  return next();
};

module.exports = {
  requireAuth,
  exposeCurrentUser,
};
