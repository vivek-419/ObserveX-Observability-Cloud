const db = require('../config/db');

const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
const STATUSES = ['Open', 'Assigned', 'In Progress', 'Resolved', 'Closed'];

const loadFormOptions = async () => {
  const [[servers], [users]] = await Promise.all([
    db.execute('SELECT id, server_name FROM servers ORDER BY server_name'),
    db.execute('SELECT id, name, role FROM users ORDER BY name'),
  ]);
  return { servers, users };
};

const listIncidents = async (req, res, next) => {
  try {
    const [incidents] = await db.execute(
      `SELECT i.id, i.title, i.description, i.priority, i.status, i.created_at,
              s.server_name, u.name AS assignee_name
       FROM incidents i
       JOIN servers s ON s.id = i.server_id
       LEFT JOIN users u ON u.id = i.assigned_to
       ORDER BY i.created_at DESC`
    );
    return res.render('incidents/list', {
      title: 'Incidents', activePage: 'incidents', incidents,
      message: req.query.message || null, error: req.query.error || null,
    });
  } catch (error) {
    return next(error);
  }
};

const showAddForm = async (req, res, next) => {
  try {
    const options = await loadFormOptions();
    return res.render('incidents/add', {
      title: 'Create Incident', activePage: 'incidents', incident: {},
      priorities: PRIORITIES, error: null, ...options,
    });
  } catch (error) {
    return next(error);
  }
};

const createIncident = async (req, res, next) => {
  const incident = {
    server_id: Number(req.body.server_id), title: String(req.body.title || '').trim(),
    description: String(req.body.description || '').trim(), priority: String(req.body.priority || ''),
    assigned_to: req.body.assigned_to ? Number(req.body.assigned_to) : null,
  };
  try {
    const options = await loadFormOptions();
    if (!incident.server_id || !incident.title || !incident.description || !PRIORITIES.includes(incident.priority)) {
      return res.status(400).render('incidents/add', {
        title: 'Create Incident', activePage: 'incidents', incident,
        priorities: PRIORITIES, error: 'Complete all required incident fields.', ...options,
      });
    }
    const status = incident.assigned_to ? 'Assigned' : 'Open';
    await db.execute(
      `INSERT INTO incidents (server_id, title, description, priority, status, assigned_to)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [incident.server_id, incident.title, incident.description, incident.priority, status, incident.assigned_to]
    );
    return res.redirect('/incidents?message=Incident+created+successfully.');
  } catch (error) {
    return next(error);
  }
};

const showEditForm = async (req, res, next) => {
  try {
    const [[rows], options] = await Promise.all([
      db.execute('SELECT * FROM incidents WHERE id = ?', [req.params.id]),
      loadFormOptions(),
    ]);
    if (!rows[0]) return res.redirect('/incidents?error=Incident+not+found.');
    return res.render('incidents/edit', {
      title: 'Manage Incident', activePage: 'incidents', incident: rows[0],
      priorities: PRIORITIES, statuses: STATUSES, error: null, ...options,
    });
  } catch (error) {
    return next(error);
  }
};

const updateIncident = async (req, res, next) => {
  const incident = {
    id: req.params.id, server_id: Number(req.body.server_id), title: String(req.body.title || '').trim(),
    description: String(req.body.description || '').trim(), priority: String(req.body.priority || ''),
    status: String(req.body.status || ''), assigned_to: req.body.assigned_to ? Number(req.body.assigned_to) : null,
  };
  try {
    const options = await loadFormOptions();
    if (!incident.server_id || !incident.title || !incident.description || !PRIORITIES.includes(incident.priority) || !STATUSES.includes(incident.status)) {
      return res.status(400).render('incidents/edit', {
        title: 'Manage Incident', activePage: 'incidents', incident,
        priorities: PRIORITIES, statuses: STATUSES, error: 'Complete all fields with valid values.', ...options,
      });
    }
    const [result] = await db.execute(
      `UPDATE incidents SET server_id = ?, title = ?, description = ?, priority = ?, status = ?, assigned_to = ?
       WHERE id = ?`,
      [incident.server_id, incident.title, incident.description, incident.priority, incident.status, incident.assigned_to, incident.id]
    );
    if (!result.affectedRows) return res.redirect('/incidents?error=Incident+not+found.');
    return res.redirect('/incidents?message=Incident+updated+successfully.');
  } catch (error) {
    return next(error);
  }
};

const closeIncident = async (req, res, next) => {
  try {
    const [result] = await db.execute('UPDATE incidents SET status = ? WHERE id = ?', ['Closed', req.params.id]);
    if (!result.affectedRows) return res.redirect('/incidents?error=Incident+not+found.');
    return res.redirect('/incidents?message=Incident+closed+successfully.');
  } catch (error) {
    return next(error);
  }
};

module.exports = { listIncidents, showAddForm, createIncident, showEditForm, updateIncident, closeIncident };
