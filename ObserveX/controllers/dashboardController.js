const db = require('../config/db');

const showDashboard = async (req, res, next) => {
  try {
    const [
      [serverCount], [alertCount], [incidentCount], [healthyCount],
      [metricRows], [severityRows], [recentAlerts],
    ] = await Promise.all([
      db.execute('SELECT COUNT(*) AS total FROM servers'),
      db.execute("SELECT COUNT(*) AS total FROM alerts WHERE status = 'Open'"),
      db.execute("SELECT COUNT(*) AS total FROM incidents WHERE status != 'Closed'"),
      db.execute("SELECT COUNT(*) AS total FROM servers WHERE status = 'Healthy'"),
      db.execute(
        `SELECT DATE_FORMAT(recorded_at, '%H:%i:%s') AS label,
                ROUND(AVG(cpu_usage), 2) AS cpu, ROUND(AVG(memory_usage), 2) AS memory
         FROM metrics GROUP BY recorded_at ORDER BY recorded_at DESC LIMIT 7`
      ),
      db.execute(
        `SELECT severity, COUNT(*) AS total FROM alerts
         WHERE status != 'Resolved' GROUP BY severity`
      ),
      db.execute(
        `SELECT a.id, a.alert_type AS type, a.severity, a.status,
                s.server_name AS server, DATE_FORMAT(a.created_at, '%b %d, %H:%i') AS time
         FROM alerts a JOIN servers s ON s.id = a.server_id
         ORDER BY a.created_at DESC LIMIT 5`
      ),
    ]);

    const metrics = [...metricRows].reverse();
    const severityMap = Object.fromEntries(severityRows.map((row) => [row.severity, Number(row.total)]));
    const totalServers = Number(serverCount[0].total);
    const healthyServers = Number(healthyCount[0].total);
    const healthPercent = totalServers ? ((healthyServers / totalServers) * 100).toFixed(1) : '0.0';

    return res.render('dashboard/dashboard', {
      title: 'Operations Dashboard', activePage: 'dashboard', user: req.session.user,
      message: req.query.message || null, error: req.query.error || null,
      kpis: [
        { label: 'Total Servers', value: totalServers, detail: 'Monitored infrastructure', icon: 'bi-hdd-rack', color: 'primary' },
        { label: 'Active Alerts', value: Number(alertCount[0].total), detail: 'Open alerts requiring action', icon: 'bi-bell', color: 'danger' },
        { label: 'Open Incidents', value: Number(incidentCount[0].total), detail: 'Not yet closed', icon: 'bi-exclamation-triangle', color: 'warning' },
        { label: 'Healthy Servers', value: healthyServers, detail: `${healthPercent}% fleet health`, icon: 'bi-shield-check', color: 'success' },
      ],
      charts: {
        labels: metrics.map((row) => row.label),
        cpuUsage: metrics.map((row) => Number(row.cpu)),
        memoryUsage: metrics.map((row) => Number(row.memory)),
        alertDistribution: {
          labels: ['Critical', 'High', 'Medium', 'Low'],
          values: ['Critical', 'High', 'Medium', 'Low'].map((key) => severityMap[key] || 0),
        },
      },
      recentAlerts,
      currentCpu: metrics.length ? Number(metrics.at(-1).cpu) : 0,
      currentMemory: metrics.length ? Number(metrics.at(-1).memory) : 0,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = { showDashboard };
