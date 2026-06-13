const db = require('../config/db');

const showReports = async (req, res, next) => {
  try {
    const [[servers], [alerts], [incidents], [healthy], [severity], [serverStatus], [dailyAlerts]] = await Promise.all([
      db.execute('SELECT COUNT(*) AS total FROM servers'),
      db.execute("SELECT COUNT(*) AS total FROM alerts WHERE status = 'Open'"),
      db.execute("SELECT COUNT(*) AS total FROM incidents WHERE status != 'Closed'"),
      db.execute("SELECT COUNT(*) AS total FROM servers WHERE status = 'Healthy'"),
      db.execute('SELECT severity AS label, COUNT(*) AS total FROM alerts GROUP BY severity'),
      db.execute('SELECT status AS label, COUNT(*) AS total FROM servers GROUP BY status'),
      db.execute(
        `SELECT DATE_FORMAT(created_at, '%b %d') AS label, COUNT(*) AS total
         FROM alerts WHERE created_at >= CURRENT_DATE - INTERVAL 6 DAY
         GROUP BY DATE_FORMAT(created_at, '%b %d') ORDER BY MIN(created_at)`
      ),
    ]);
    return res.render('reports/reports', {
      title: 'Executive Reports', activePage: 'reports', user: req.session.user,
      kpis: {
        totalServers: Number(servers[0].total), activeAlerts: Number(alerts[0].total),
        openIncidents: Number(incidents[0].total), healthyServers: Number(healthy[0].total),
      },
      charts: {
        severity: { labels: severity.map((r) => r.label), values: severity.map((r) => Number(r.total)) },
        serverStatus: { labels: serverStatus.map((r) => r.label), values: serverStatus.map((r) => Number(r.total)) },
        dailyAlerts: { labels: dailyAlerts.map((r) => r.label), values: dailyAlerts.map((r) => Number(r.total)) },
      },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = { showReports };
