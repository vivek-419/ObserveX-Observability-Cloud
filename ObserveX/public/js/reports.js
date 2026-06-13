document.addEventListener('DOMContentLoaded', () => {
  const element = document.getElementById('reportChartData');
  if (!element || typeof Chart === 'undefined') return;
  const data = JSON.parse(element.textContent);
  const colors = ['#dc2626', '#f97316', '#f59e0b', '#3b82f6', '#22c55e'];
  new Chart(document.getElementById('severityChart'), { type: 'pie', data: { labels: data.severity.labels, datasets: [{ data: data.severity.values, backgroundColor: colors }] }, options: { responsive: true, maintainAspectRatio: false } });
  new Chart(document.getElementById('serverStatusChart'), { type: 'bar', data: { labels: data.serverStatus.labels, datasets: [{ label: 'Servers', data: data.serverStatus.values, backgroundColor: '#4f46e5', borderRadius: 6 }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } } });
  new Chart(document.getElementById('alertTrendChart'), { type: 'line', data: { labels: data.dailyAlerts.labels, datasets: [{ label: 'Alerts', data: data.dailyAlerts.values, borderColor: '#0ea5e9', backgroundColor: 'rgba(14,165,233,.15)', fill: true, tension: .4 }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } } });
});
