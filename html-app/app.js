/* ============================================================
   GA4 SIM — Vanilla JS Application
   ============================================================ */

'use strict';

// ─── Chart.js color constants ────────────────────────────────
const C = {
  blue:   '#1a73e8',
  green:  '#1e8e3e',
  red:    '#d93025',
  yellow: '#f9ab00',
  border: '#dadce0',
  text:   '#5f6368',
};

// ─── App State ───────────────────────────────────────────────
const state = {
  allData:        [],
  dateRange:      '30d',
  compareEnabled: false,
};

// ─── Active Chart instances ──────────────────────────────────
const charts = {
  users:   null,
  city:    null,
  revenue: null,
  reports: null,
};

/* ============================================================
   DATA GENERATION  (port of generateData.ts)
   ============================================================ */
function generateHistoricalData() {
  const endDate   = new Date();
  const startDate = new Date(endDate);
  startDate.setMonth(startDate.getMonth() - 18);

  const days = [];
  const cur  = new Date(startDate);
  while (cur <= endDate) {
    days.push(new Date(cur));
    cur.setDate(cur.getDate() + 1);
  }

  return days.map(day => {
    const month     = day.getMonth(); // 0-11
    const dayOfWeek = day.getDay();   // 0-6

    let seasonality = 1.0;
    if (month >= 4 && month <= 8) {
      seasonality = 1.4 + Math.random() * 0.2;  // Summer peak
    } else if (month === 11 || month === 0) {
      seasonality = 1.2 + Math.random() * 0.1;  // Winter peak
    } else {
      seasonality = 0.8 + Math.random() * 0.1;  // Shoulder
    }

    if (dayOfWeek === 0 || dayOfWeek === 6) seasonality *= 0.85;

    const fluctuation = 0.9 + Math.random() * 0.2;
    const baseUsers   = 40;

    const users         = Math.round(baseUsers * seasonality * fluctuation);
    const newUsers      = Math.round(users * (0.6 + Math.random() * 0.2));
    const sessions      = Math.round(users * (1.1 + Math.random() * 0.2));
    const engagementRate = 0.55 + Math.random() * 0.1;
    const eventsCount   = Math.round(sessions * (2 + Math.random() * 1.5));
    const conversions   = Math.round(sessions * (0.03 + Math.random() * 0.04));
    const revenue       = parseFloat((conversions * (150 + Math.random() * 350)).toFixed(2));

    return {
      date: day.toISOString().split('T')[0],
      users, newUsers, sessions,
      engagementRate, eventsCount, conversions, revenue,
    };
  });
}

/* ============================================================
   HELPERS
   ============================================================ */
function getDateLabel(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

function fmt(n)        { return n.toLocaleString(); }
function fmtUSD(n)     { return '$' + n.toLocaleString(undefined, { maximumFractionDigits: 0 }); }
function fmtPct(n)     { return n.toFixed(1) + '%'; }

function getFilteredData() {
  const data = state.allData;
  if (state.dateRange === '7d')  return data.slice(-7);
  if (state.dateRange === '30d') return data.slice(-30);
  if (state.dateRange === '90d') return data.slice(-90);
  if (state.dateRange === '18m') return data;
  if (state.dateRange.startsWith('month-')) {
    const offset = parseInt(state.dateRange.split('-')[1]);
    const end    = data.length - offset * 30;
    const start  = end - 30;
    return data.slice(Math.max(0, start), end);
  }
  return data;
}

function getPreviousData(filtered) {
  if (!state.compareEnabled) return [];
  const len      = filtered.length;
  const endIndex = state.allData.indexOf(filtered[0]);
  if (endIndex < len) return [];
  return state.allData.slice(endIndex - len, endIndex);
}

function sumData(data) {
  return data.reduce((acc, d) => ({
    users:       acc.users       + d.users,
    newUsers:    acc.newUsers    + d.newUsers,
    sessions:    acc.sessions    + d.sessions,
    eventsCount: acc.eventsCount + d.eventsCount,
    conversions: acc.conversions + d.conversions,
    revenue:     acc.revenue     + d.revenue,
  }), { users: 0, newUsers: 0, sessions: 0, eventsCount: 0, conversions: 0, revenue: 0 });
}

function pctChange(current, prev) {
  if (!prev) return 0;
  return parseFloat((((current - prev) / prev) * 100).toFixed(1));
}

/* ============================================================
   SCORECARD RENDERER
   ============================================================ */
function renderScorecards(containerId, cards) {
  const container = document.getElementById(containerId);
  if (!container) return;

  container.innerHTML = cards.map(({ title, value, change, description }) => {
    const isNeutral  = change === 0;
    const isPositive = change > 0;
    const color = isNeutral ? 'var(--text-secondary)'
                : isPositive ? 'var(--accent-green)'
                : 'var(--accent-red)';
    const icon  = isNeutral ? 'horizontal_rule'
                : isPositive ? 'arrow_upward'
                : 'arrow_downward';

    const helpBtn = description
      ? `<div class="scorecard-help">
           <span class="material-icons-round">help_outline</span>
           <div class="scorecard-tooltip">${description}</div>
         </div>`
      : '';

    return `
      <div class="scorecard">
        <div class="scorecard-header">
          <span class="scorecard-title">${title}</span>
          ${helpBtn}
        </div>
        <div class="scorecard-value">${value}</div>
        <div class="scorecard-change" style="color:${color}">
          <span class="material-icons-round">${icon}</span>
          ${Math.abs(change)}%
        </div>
      </div>`;
  }).join('');
}

/* ============================================================
   CHART UTILITIES
   ============================================================ */
function destroyChart(key) {
  if (charts[key]) { charts[key].destroy(); charts[key] = null; }
}

function commonLineOptions(getLabel) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false }, tooltip: {
      backgroundColor: '#fff',
      titleColor: '#202124',
      bodyColor: '#5f6368',
      borderColor: '#dadce0',
      borderWidth: 1,
      callbacks: {
        title: items => getLabel(items[0].label),
      },
    }},
    scales: {
      x: {
        ticks: {
          color: C.text,
          maxTicksLimit: 10,
          callback: function(val, idx) { return getLabel(this.getLabelForValue(val)); },
        },
        grid: { display: false },
      },
      y: {
        ticks: { color: C.text },
        grid:  { color: '#f0f0f0' },
      },
    },
  };
}

/* ============================================================
   DASHBOARD PAGE
   ============================================================ */
function renderDashboard() {
  const filtered  = getFilteredData();
  const previous  = getPreviousData(filtered);
  const totals    = sumData(filtered);
  const prevTotals = previous.length ? sumData(previous) : null;

  // ── Scorecards ──────────────────────────────────────────────
  renderScorecards('dashboard-scorecards', [
    {
      title: 'Users',
      value: fmt(totals.users),
      change: prevTotals ? pctChange(totals.users, prevTotals.users) : 2.4,
      description: 'Total number of distinct users who have visited your website.',
    },
    {
      title: 'New Users',
      value: fmt(totals.newUsers),
      change: prevTotals ? pctChange(totals.newUsers, prevTotals.newUsers) : -1.1,
      description: 'Number of users who interacted with your site for the first time.',
    },
    {
      title: 'Average Engagement Time',
      value: '1m 32s',
      change: 5.3,
      description: 'Average length of time that the website had focus.',
    },
    {
      title: 'Total Revenue',
      value: fmtUSD(totals.revenue),
      change: prevTotals ? pctChange(totals.revenue, prevTotals.revenue) : 12.5,
      description: 'Sum of revenue from purchases, subscriptions, and advertising.',
    },
  ]);

  // ── Users Over Time chart ───────────────────────────────────
  destroyChart('users');
  const usersCtx = document.getElementById('users-chart').getContext('2d');

  const usersDatasets = [{
    label: 'Users',
    data:  filtered.map(d => d.users),
    borderColor: C.blue,
    backgroundColor: 'transparent',
    borderWidth: 2,
    pointRadius: 0,
    pointHoverRadius: 5,
    tension: 0.3,
  }];

  if (state.compareEnabled && previous.length) {
    usersDatasets.push({
      label: 'Previous Period',
      data:  previous.map(d => d.users),
      borderColor: C.blue,
      backgroundColor: 'transparent',
      borderWidth: 2,
      borderDash: [5, 5],
      pointRadius: 0,
      pointHoverRadius: 5,
      tension: 0.3,
    });
  }

  charts.users = new Chart(usersCtx, {
    type: 'line',
    data: { labels: filtered.map(d => d.date), datasets: usersDatasets },
    options: { ...commonLineOptions(getDateLabel),
      plugins: {
        ...commonLineOptions(getDateLabel).plugins,
        legend: { display: state.compareEnabled, position: 'top' },
      },
    },
  });

  // ── City Bar Chart ──────────────────────────────────────────
  destroyChart('city');
  const cityCtx = document.getElementById('city-chart').getContext('2d');

  const cityData = [
    { name: 'Fort Myers',      value: Math.round(totals.users * 0.40) },
    { name: 'Cape Coral',      value: Math.round(totals.users * 0.20) },
    { name: 'Lehigh Acres',    value: Math.round(totals.users * 0.12) },
    { name: 'Naples',          value: Math.round(totals.users * 0.10) },
    { name: 'Bonita Springs',  value: Math.round(totals.users * 0.08) },
    { name: 'Estero',          value: Math.round(totals.users * 0.05) },
    { name: 'Port Charlotte',  value: Math.round(totals.users * 0.05) },
  ];

  charts.city = new Chart(cityCtx, {
    type: 'bar',
    data: {
      labels:   cityData.map(d => d.name),
      datasets: [{
        label: 'Users',
        data:  cityData.map(d => d.value),
        backgroundColor: cityData.map((_, i) => i % 2 === 0 ? C.blue : C.green),
        borderRadius: 4,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: 'y',
      plugins: {
        legend: { display: false },
        tooltip: { backgroundColor: '#fff', titleColor: '#202124', bodyColor: C.text, borderColor: C.border, borderWidth: 1 },
      },
      scales: {
        x: { grid: { color: '#f0f0f0' }, ticks: { color: C.text } },
        y: { grid: { display: false }, ticks: { color: C.text } },
      },
    },
  });

  // ── Pages Table ─────────────────────────────────────────────
  const pageData = [
    { path: '/',                       title: 'Home | HVAC Plumbing SWFL',   views: Math.round(totals.sessions * 1.5)  },
    { path: '/services/ac-repair',     title: 'AC Repair Services',          views: Math.round(totals.sessions * 0.8)  },
    { path: '/services/plumbing',      title: 'Plumbing Services',           views: Math.round(totals.sessions * 0.6)  },
    { path: '/contact',                title: 'Contact Us',                  views: Math.round(totals.sessions * 0.4)  },
    { path: '/blog/lower-energy-bills',title: 'How to Lower Energy Bills',   views: Math.round(totals.sessions * 0.3)  },
    { path: '/services/emergency',     title: '24/7 Emergency Services',     views: Math.round(totals.sessions * 0.25) },
    { path: '/about-us',               title: 'About Us',                    views: Math.round(totals.sessions * 0.2)  },
  ];

  document.getElementById('pages-table-container').innerHTML = `
    <table class="data-table">
      <thead>
        <tr>
          <th>Page path + query string</th>
          <th>Page title</th>
          <th style="text-align:right">Views</th>
        </tr>
      </thead>
      <tbody>
        ${pageData.map(p => `
          <tr>
            <td>${p.path}</td>
            <td>${p.title}</td>
            <td style="text-align:right">${fmt(p.views)}</td>
          </tr>`).join('')}
      </tbody>
    </table>`;

  // ── Events List ─────────────────────────────────────────────
  const events = [
    { name: 'page_view',        count: (totals.sessions * 4.2)  },
    { name: 'session_start',    count:  totals.sessions          },
    { name: 'first_visit',      count:  totals.newUsers          },
    { name: 'user_engagement',  count: (totals.sessions * 0.8)  },
    { name: 'click_to_call',    count: (totals.conversions * 0.6)},
    { name: 'form_submit',      count: (totals.conversions * 0.4)},
  ];

  document.getElementById('events-list').innerHTML = events.map(e => `
    <div class="list-item">
      <span>${e.name}</span>
      <span class="value">${fmt(Math.round(e.count))}</span>
    </div>`).join('');

  // ── Revenue & Conversions Chart ─────────────────────────────
  destroyChart('revenue');
  const revCtx = document.getElementById('revenue-chart').getContext('2d');

  charts.revenue = new Chart(revCtx, {
    type: 'line',
    data: {
      labels: filtered.map(d => d.date),
      datasets: [
        {
          label: 'Revenue ($)',
          data:  filtered.map(d => d.revenue),
          borderColor:     C.yellow,
          backgroundColor: 'transparent',
          borderWidth: 2,
          pointRadius: 0,
          pointHoverRadius: 5,
          tension: 0.3,
          yAxisID: 'y',
        },
        {
          label: 'Conversions',
          data:  filtered.map(d => d.conversions),
          borderColor:     C.red,
          backgroundColor: 'transparent',
          borderWidth: 2,
          pointRadius: 0,
          pointHoverRadius: 5,
          tension: 0.3,
          yAxisID: 'y1',
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: true, position: 'top' },
        tooltip: {
          backgroundColor: '#fff',
          titleColor: '#202124',
          bodyColor: C.text,
          borderColor: C.border,
          borderWidth: 1,
          callbacks: { title: items => getDateLabel(items[0].label) },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            color: C.text,
            maxTicksLimit: 10,
            callback: function(val) { return getDateLabel(this.getLabelForValue(val)); },
          },
        },
        y: {
          type: 'linear', position: 'left',
          ticks: { color: C.yellow },
          grid:  { color: '#f0f0f0' },
        },
        y1: {
          type: 'linear', position: 'right',
          ticks: { color: C.red },
          grid: { drawOnChartArea: false },
        },
      },
    },
  });
}

/* ============================================================
   REPORTS PAGE
   ============================================================ */
function renderReports() {
  const data    = state.allData.slice(-30);
  const totals  = sumData(data);

  renderScorecards('reports-scorecards', [
    {
      title: 'Users',
      value: fmt(totals.users),
      change: 2.4,
      description: 'The total number of active users.',
    },
    {
      title: 'New Users',
      value: fmt(totals.newUsers),
      change: -1.5,
      description: 'The number of users who interacted with your site for the first time.',
    },
    {
      title: 'Revenue',
      value: fmtUSD(totals.revenue),
      change: 12.0,
      description: 'Total revenue from all sources.',
    },
  ]);

  destroyChart('reports');
  const ctx = document.getElementById('reports-traffic-chart').getContext('2d');
  charts.reports = new Chart(ctx, {
    type: 'line',
    data: {
      labels: data.map(d => d.date),
      datasets: [{
        label: 'Users',
        data:  data.map(d => d.users),
        borderColor:     C.blue,
        backgroundColor: 'transparent',
        borderWidth: 2,
        pointRadius: 0,
        pointHoverRadius: 5,
        tension: 0.3,
      }],
    },
    options: {
      ...commonLineOptions(getDateLabel),
      plugins: {
        ...commonLineOptions(getDateLabel).plugins,
        legend: { display: false },
      },
    },
  });
}

/* ============================================================
   ROUTING / NAVIGATION
   ============================================================ */
const PAGES = ['dashboard', 'reports', 'explore', 'advertising'];

function navigate(pageId) {
  PAGES.forEach(id => {
    const el = document.getElementById(`page-${id}`);
    if (el) el.classList.toggle('hidden', id !== pageId);
  });

  document.querySelectorAll('.nav-link').forEach(link => {
    link.classList.toggle('active', link.dataset.page === pageId);
  });

  if (pageId === 'dashboard') renderDashboard();
  if (pageId === 'reports')   renderReports();
}

/* ============================================================
   ONBOARDING MODAL
   ============================================================ */
function initModal() {
  const overlay  = document.getElementById('onboarding-overlay');
  const closeBtn = document.getElementById('modal-close');
  const ctaBtn   = document.getElementById('modal-cta');

  if (!localStorage.getItem('hasSeenOnboarding')) {
    overlay.classList.remove('hidden');
  } else {
    overlay.classList.add('hidden');
  }

  function dismiss() {
    overlay.classList.add('hidden');
    localStorage.setItem('hasSeenOnboarding', 'true');
  }

  closeBtn.addEventListener('click', dismiss);
  ctaBtn.addEventListener('click', dismiss);
  overlay.addEventListener('click', e => { if (e.target === overlay) dismiss(); });
}

/* ============================================================
   INIT
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  // Generate data once
  state.allData = generateHistoricalData();

  // Sidebar navigation
  document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      navigate(link.dataset.page);
    });
  });

  // Dashboard controls
  const dateRangeEl     = document.getElementById('date-range');
  const compareToggleEl = document.getElementById('compare-toggle');

  dateRangeEl.addEventListener('change', () => {
    state.dateRange = dateRangeEl.value;
    // Disable compare for 18m (no previous period)
    if (state.dateRange === '18m') {
      compareToggleEl.checked  = false;
      compareToggleEl.disabled = true;
      state.compareEnabled     = false;
    } else {
      compareToggleEl.disabled = false;
    }
    renderDashboard();
  });

  compareToggleEl.addEventListener('change', () => {
    state.compareEnabled = compareToggleEl.checked;
    renderDashboard();
  });

  // Modal
  initModal();

  // Render initial page
  navigate('dashboard');
});
