const db = require('../config/db');

const ALERT_TYPES = ['CPU Usage', 'Memory Usage', 'Disk Usage', 'Network Usage', 'Server Down'];
const SEVERITIES = ['Low', 'Medium', 'High', 'Critical'];
const STATUSES = ['Open', 'Acknowledged', 'Resolved'];

const listAlerts = async (req, res, next) => {
  try {
    const [alerts] = await db.execute(
      `SELECT a.id, a.alert_type, a.severity, a.status, a.created_at,
              s.server_name, s.ip_address
       FROM alerts a JOIN servers s ON s.id = a.server_id
       ORDER BY a.created_at DESC`
    );
    return res.render('alerts/list', {
      title: 'Alerts', activePage: 'alerts', alerts,
      message: req.query.message || null, error: req.query.error || null,
    });
  } catch (error) {
    return next(error);
  }
};

const showAddForm = async (req, res, next) => {
  try {
    const [servers] = await db.execute('SELECT id, server_name FROM servers ORDER BY server_name');
    return res.render('alerts/add', {
      title: 'Create Alert', activePage: 'alerts', servers,
      alert: {}, alertTypes: ALERT_TYPES, severities: SEVERITIES, error: null,
    });
  } catch (error) {
    return next(error);
  }
};

const createAlert = async (req, res, next) => {
  const alert = {
    server_id: Number(req.body.server_id),
    alert_type: String(req.body.alert_type || ''),
    severity: String(req.body.severity || ''),
  };

  try {
    const [servers] = await db.execute('SELECT id, server_name FROM servers ORDER BY server_name');
    if (!alert.server_id || !ALERT_TYPES.includes(alert.alert_type) || !SEVERITIES.includes(alert.severity)) {
      return res.status(400).render('alerts/add', {
        title: 'Create Alert', activePage: 'alerts', servers, alert,
        alertTypes: ALERT_TYPES, severities: SEVERITIES, error: 'Select valid alert values.',
      });
    }
    await db.execute(
      'INSERT INTO alerts (server_id, alert_type, severity, status) VALUES (?, ?, ?, ?)',
      [alert.server_id, alert.alert_type, alert.severity, 'Open']
    );
    return res.redirect('/alerts?message=Alert+created+successfully.');
  } catch (error) {
    return next(error);
  }
};

const showEditForm = async (req, res, next) => {
  try {
    const [rows] = await db.execute(
      `SELECT a.*, s.server_name FROM alerts a
       JOIN servers s ON s.id = a.server_id WHERE a.id = ?`,
      [req.params.id]
    );
    if (!rows[0]) return res.redirect('/alerts?error=Alert+not+found.');
    return res.render('alerts/edit', {
      title: 'Update Alert', activePage: 'alerts', alert: rows[0], statuses: STATUSES, error: null,
    });
  } catch (error) {
    return next(error);
  }
};

const updateStatus = async (req, res, next) => {
  const status = String(req.body.status || '');
  if (!STATUSES.includes(status)) return res.redirect('/alerts?error=Invalid+alert+status.');
  try {
    const [result] = await db.execute('UPDATE alerts SET status = ? WHERE id = ?', [status, req.params.id]);
    if (!result.affectedRows) return res.redirect('/alerts?error=Alert+not+found.');
    return res.redirect('/alerts?message=Alert+status+updated.');
  } catch (error) {
    return next(error);
  }
};

const acknowledgeAlert = async (req, res, next) => {
  req.body.status = 'Acknowledged';
  return updateStatus(req, res, next);
};

const resolveAlert = async (req, res, next) => {
  req.body.status = 'Resolved';
  return updateStatus(req, res, next);
};

module.exports = { listAlerts, showAddForm, createAlert, showEditForm, updateStatus, acknowledgeAlert, resolveAlert };
