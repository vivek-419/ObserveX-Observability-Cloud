const bcrypt = require('bcryptjs');
const db = require('../config/db');

const ROLES = ['Admin', 'Manager', 'Operator'];

const listUsers = async (req, res, next) => {
  try {
    const [users] = await db.execute('SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC');
    return res.render('team/list', {
      title: 'Team', activePage: 'team', users, roles: ROLES,
      message: req.query.message || null, error: req.query.error || null,
    });
  } catch (error) {
    return next(error);
  }
};

const showAddForm = (req, res) => res.render('team/add', {
  title: 'Add User', activePage: 'team', roles: ROLES, member: {}, error: null,
});

const createUser = async (req, res, next) => {
  const member = {
    name: String(req.body.name || '').trim(), email: String(req.body.email || '').trim().toLowerCase(),
    role: String(req.body.role || ''), password: String(req.body.password || ''),
  };
  if (!member.name || !member.email || member.password.length < 8 || !ROLES.includes(member.role)) {
    return res.status(400).render('team/add', {
      title: 'Add User', activePage: 'team', roles: ROLES, member,
      error: 'Provide a name, valid role, and password of at least 8 characters.',
    });
  }
  try {
    const passwordHash = await bcrypt.hash(member.password, 12);
    await db.execute('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      [member.name, member.email, passwordHash, member.role]);
    return res.redirect('/team?message=User+added+successfully.');
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).render('team/add', {
        title: 'Add User', activePage: 'team', roles: ROLES, member, error: 'That email address is already registered.',
      });
    }
    return next(error);
  }
};

const changeRole = async (req, res, next) => {
  const role = String(req.body.role || '');
  if (!ROLES.includes(role)) return res.redirect('/team?error=Invalid+role.');
  if (Number(req.params.id) === Number(req.session.user.id)) {
    return res.redirect('/team?error=You+cannot+change+your+own+role.');
  }
  try {
    const [result] = await db.execute('UPDATE users SET role = ? WHERE id = ?', [role, req.params.id]);
    if (!result.affectedRows) return res.redirect('/team?error=User+not+found.');
    return res.redirect('/team?message=User+role+updated.');
  } catch (error) {
    return next(error);
  }
};

const deleteUser = async (req, res, next) => {
  if (Number(req.params.id) === Number(req.session.user.id)) {
    return res.redirect('/team?error=You+cannot+delete+your+own+account.');
  }
  try {
    const [result] = await db.execute('DELETE FROM users WHERE id = ?', [req.params.id]);
    if (!result.affectedRows) return res.redirect('/team?error=User+not+found.');
    return res.redirect('/team?message=User+deleted+successfully.');
  } catch (error) {
    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.redirect('/team?error=User+cannot+be+deleted+because+they+generated+reports.');
    }
    return next(error);
  }
};

module.exports = { listUsers, showAddForm, createUser, changeRole, deleteUser };
