const db = require('../config/db');
const packageInfo = require('../package.json');

const showSettings = async (req, res) => {
  let databaseStatus = 'Connected';
  try {
    await db.query('SELECT 1');
  } catch (error) {
    databaseStatus = 'Unavailable';
  }
  return res.render('settings/index', {
    title: 'Settings', activePage: 'settings',
    applicationVersion: packageInfo.version,
    databaseStatus,
    serverStatus: 'Running',
    uptime: Math.floor(process.uptime()),
    user: req.session.user,
  });
};

module.exports = { showSettings };
