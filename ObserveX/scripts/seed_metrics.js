const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const main = async () => {
  const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'observex_app',
    password: process.env.DB_PASSWORD || 'ObserveX_DB_123!',
    database: process.env.DB_NAME || 'observex',
  });

  console.log('Seeding metrics history...');
  
  // Clear existing metrics first so we start fresh
  await pool.query('DELETE FROM metrics');

  const serverIds = [1, 2, 3, 4];
  const now = new Date();
  
  const insertPromises = [];
  // Seed the last 12 hours (144 intervals of 5 minutes)
  for (let i = 144; i >= 0; i--) {
    const timestamp = new Date(now.getTime() - i * 5 * 60 * 1000);
    
    serverIds.forEach(serverId => {
      // Generate realistic fluctuating metrics per server
      let baseCpu = 20;
      let baseMem = 40;
      if (serverId === 2) { baseCpu = 75; baseMem = 80; } // Degraded server
      if (serverId === 3) { baseCpu = 45; baseMem = 60; }
      if (serverId === 4) { baseCpu = 5; baseMem = 15; }  // Idle / maintenance
      
      const cpu = Math.min(100, Math.max(0, baseCpu + Math.sin(i / 5) * 15 + (Math.random() - 0.5) * 10));
      const mem = Math.min(100, Math.max(0, baseMem + Math.cos(i / 8) * 8 + (Math.random() - 0.5) * 4));
      const disk = Math.min(100, Math.max(0, 50 + (144 - i) * 0.05 + (Math.random() - 0.5) * 0.5));
      const net = Math.max(0, 50 + Math.sin(i / 4) * 35 + (Math.random() - 0.5) * 15);
      
      insertPromises.push(
        pool.query(
          `INSERT INTO metrics (server_id, cpu_usage, memory_usage, disk_usage, network_usage, recorded_at)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [serverId, cpu.toFixed(2), mem.toFixed(2), disk.toFixed(2), net.toFixed(2), timestamp]
        )
      );
    });
  }

  await Promise.all(insertPromises);
  console.log(`Successfully seeded ${insertPromises.length} metric records!`);
  await pool.end();
};

main().catch(err => {
  console.error(err);
  process.exit(1);
});
