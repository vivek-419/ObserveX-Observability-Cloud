const db = require('../config/db');

const STATUSES = ['Healthy', 'Degraded', 'Offline', 'Maintenance'];

const listServers = async (req, res, next) => {
  try {
    const [servers] = await db.execute(
      'SELECT id, server_name, ip_address, location, status, created_at FROM servers ORDER BY created_at DESC'
    );
    return res.render('servers/list', {
      title: 'Infrastructure',
      activePage: 'servers',
      servers,
      message: req.query.message || null,
      error: req.query.error || null,
    });
  } catch (error) {
    return next(error);
  }
};

const showAddForm = (req, res) => res.render('servers/add', {
  title: 'Add Server',
  activePage: 'servers',
  statuses: STATUSES,
  server: {},
  error: null,
});

const createServer = async (req, res, next) => {
  const server = {
    server_name: String(req.body.server_name || '').trim(),
    ip_address: String(req.body.ip_address || '').trim(),
    location: String(req.body.location || '').trim(),
    status: String(req.body.status || ''),
  };

  if (!server.server_name || !server.ip_address || !server.location || !STATUSES.includes(server.status)) {
    return res.status(400).render('servers/add', {
      title: 'Add Server', activePage: 'servers', statuses: STATUSES, server,
      error: 'Complete all fields with valid values.',
    });
  }

  try {
    await db.execute(
      'INSERT INTO servers (server_name, ip_address, location, status) VALUES (?, ?, ?, ?)',
      [server.server_name, server.ip_address, server.location, server.status]
    );
    return res.redirect('/servers?message=Server+added+successfully.');
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).render('servers/add', {
        title: 'Add Server', activePage: 'servers', statuses: STATUSES, server,
        error: 'The server name or IP address already exists.',
      });
    }
    return next(error);
  }
};

const showEditForm = async (req, res, next) => {
  try {
    const [rows] = await db.execute('SELECT * FROM servers WHERE id = ?', [req.params.id]);
    if (!rows[0]) return res.redirect('/servers?error=Server+not+found.');
    return res.render('servers/edit', {
      title: 'Edit Server', activePage: 'servers', statuses: STATUSES,
      server: rows[0], error: null,
    });
  } catch (error) {
    return next(error);
  }
};

const updateServer = async (req, res, next) => {
  const server = {
    id: req.params.id,
    server_name: String(req.body.server_name || '').trim(),
    ip_address: String(req.body.ip_address || '').trim(),
    location: String(req.body.location || '').trim(),
    status: String(req.body.status || ''),
  };

  if (!server.server_name || !server.ip_address || !server.location || !STATUSES.includes(server.status)) {
    return res.status(400).render('servers/edit', {
      title: 'Edit Server', activePage: 'servers', statuses: STATUSES, server,
      error: 'Complete all fields with valid values.',
    });
  }

  try {
    const [result] = await db.execute(
      'UPDATE servers SET server_name = ?, ip_address = ?, location = ?, status = ? WHERE id = ?',
      [server.server_name, server.ip_address, server.location, server.status, server.id]
    );
    if (!result.affectedRows) return res.redirect('/servers?error=Server+not+found.');
    return res.redirect('/servers?message=Server+updated+successfully.');
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).render('servers/edit', {
        title: 'Edit Server', activePage: 'servers', statuses: STATUSES, server,
        error: 'The server name or IP address already exists.',
      });
    }
    return next(error);
  }
};

const deleteServer = async (req, res, next) => {
  try {
    const [result] = await db.execute('DELETE FROM servers WHERE id = ?', [req.params.id]);
    if (!result.affectedRows) return res.redirect('/servers?error=Server+not+found.');
    return res.redirect('/servers?message=Server+deleted+successfully.');
  } catch (error) {
    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.redirect('/servers?error=Server+cannot+be+deleted+while+incidents+reference+it.');
    }
    return next(error);
  }
};

module.exports = { listServers, showAddForm, createServer, showEditForm, updateServer, deleteServer };
