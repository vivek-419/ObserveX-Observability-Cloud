const bcrypt = require('bcryptjs');
const User = require('../models/User');

// Display the login form unless the user already has an active session.
const renderLogin = (req, res) => {
  if (req.session.user) {
    return res.redirect('/dashboard');
  }

  return res.render('auth/login', {
    title: 'Sign in',
    error: null,
    email: '',
  });
};

// Verify submitted credentials and create an authenticated session.
const login = async (req, res, next) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  if (!email || !password) {
    return res.status(400).render('auth/login', {
      title: 'Sign in',
      error: 'Email and password are required.',
      email,
    });
  }

  try {
    const user = await User.findByEmail(email);
    const passwordMatches = user
      ? await bcrypt.compare(password, user.password)
      : false;

    // Use one message for both cases so the response does not reveal accounts.
    if (!user || !passwordMatches) {
      return res.status(401).render('auth/login', {
        title: 'Sign in',
        error: 'Invalid email or password.',
        email,
      });
    }

    // Regenerate the session ID to prevent session fixation attacks.
    return req.session.regenerate((regenerateError) => {
      if (regenerateError) {
        return next(regenerateError);
      }

      req.session.user = {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      };

      return req.session.save((saveError) => {
        if (saveError) {
          return next(saveError);
        }

        return res.redirect('/dashboard');
      });
    });
  } catch (error) {
    console.error('Login failed:', error);

    return res.status(500).render('auth/login', {
      title: 'Sign in',
      error: 'Unable to sign in right now. Please try again later.',
      email,
    });
  }
};

// Destroy the server-side session and remove its browser cookie.
const logout = (req, res, next) => {
  if (!req.session) {
    return res.redirect('/login');
  }

  req.session.destroy((error) => {
    if (error) {
      return next(error);
    }

    res.clearCookie('observex.sid');
    return res.redirect('/login');
  });
};

module.exports = {
  renderLogin,
  login,
  logout,
};
