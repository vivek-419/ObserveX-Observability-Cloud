document.addEventListener('DOMContentLoaded', () => {
  const dataElement = document.getElementById('dashboardChartData');

  if (!dataElement || typeof Chart === 'undefined') {
    return;
  }

  const chartData = JSON.parse(dataElement.textContent);
  const gridColor = 'rgba(148, 163, 184, 0.18)';
  const tickColor = '#64748b';

  const createCommonScales = () => ({
    x: {
      grid: { display: false },
      ticks: { color: tickColor },
      border: { display: false },
    },
    y: {
      beginAtZero: true,
      max: 100,
      grid: { color: gridColor },
      ticks: {
        color: tickColor,
        callback: (value) => `${value}%`,
      },
      border: { display: false },
    },
  });

  new Chart(document.getElementById('cpuUsageChart'), {
    type: 'line',
    data: {
      labels: chartData.labels,
      datasets: [{
        label: 'CPU usage',
        data: chartData.cpuUsage,
        borderColor: '#4f46e5',
        backgroundColor: 'rgba(79, 70, 229, 0.12)',
        borderWidth: 3,
        pointRadius: 3,
        pointHoverRadius: 5,
        pointBackgroundColor: '#4f46e5',
        fill: true,
        tension: 0.4,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: createCommonScales(),
    },
  });

  new Chart(document.getElementById('memoryUsageChart'), {
    type: 'bar',
    data: {
      labels: chartData.labels,
      datasets: [{
        label: 'Memory usage',
        data: chartData.memoryUsage,
        backgroundColor: 'rgba(14, 165, 233, 0.72)',
        borderColor: '#0284c7',
        borderWidth: 1,
        borderRadius: 6,
        borderSkipped: false,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: createCommonScales(),
    },
  });

  new Chart(document.getElementById('alertDistributionChart'), {
    type: 'doughnut',
    data: {
      labels: chartData.alertDistribution.labels,
      datasets: [{
        data: chartData.alertDistribution.values,
        backgroundColor: ['#dc2626', '#f97316', '#f59e0b', '#3b82f6'],
        borderColor: '#ffffff',
        borderWidth: 4,
        hoverOffset: 6,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '68%',
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            color: tickColor,
            usePointStyle: true,
            pointStyle: 'circle',
            padding: 18,
          },
        },
      },
    },
  });

  const refreshButton = document.getElementById('refreshDashboard');
  refreshButton?.addEventListener('click', () => window.location.reload());
});
