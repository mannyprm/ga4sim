import React, { useMemo } from 'react';
import {
  BarChart, Bar, Cell,
  PieChart, Pie,
  LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer,
} from 'recharts';
import Scorecard from '../components/Scorecard';
import { useData } from '../context/DataContext';
import styles from './Advertising.module.css';

// ─── Advertising constants (ratios — not raw numbers) ────────────────────────
// These mirror the channel split used in Reports so numbers reconcile across pages.
const PAID_SHARE      = 0.18;   // Paid Search = 18% of all sessions (matches Reports channel chart)
const CTR             = 0.0382; // 3.82% click-through rate
const CPC             = 4.18;   // avg cost-per-click ($)
const PAID_CONV_RATE  = 0.065;  // paid converts at 6.5% (vs ~4.5% organic — higher-intent traffic)

// Campaign distribution weights — clkW / convW each sum to 1.0
const CAMPAIGN_DEFS = [
  { name: 'AC Repair - Emergency',       status: 'Active' as const, impW: 0.25, clkW: 0.28, convW: 0.30, cpc: 3.85 },
  { name: 'Plumbing Services - Brand',   status: 'Active' as const, impW: 0.17, clkW: 0.17, convW: 0.18, cpc: 4.20 },
  { name: 'HVAC Maintenance - Seasonal', status: 'Active' as const, impW: 0.15, clkW: 0.14, convW: 0.12, cpc: 5.10 },
  { name: 'Water Heater Repair',         status: 'Active' as const, impW: 0.12, clkW: 0.11, convW: 0.10, cpc: 4.75 },
  { name: 'AC Installation - Geo',       status: 'Paused' as const, impW: 0.09, clkW: 0.09, convW: 0.07, cpc: 3.60 },
  { name: 'Drain Cleaning',              status: 'Active' as const, impW: 0.09, clkW: 0.09, convW: 0.08, cpc: 4.00 },
  { name: 'Emergency HVAC 24/7',         status: 'Active' as const, impW: 0.08, clkW: 0.08, convW: 0.11, cpc: 3.50 },
  { name: 'Duct Cleaning Special',       status: 'Paused' as const, impW: 0.05, clkW: 0.04, convW: 0.04, cpc: 4.63 },
] as const;

// Keyword weights — impW / clkW / convW each sum to ~1.0
const KEYWORD_DEFS = [
  { kw: '"ac repair fort myers"',       match: 'Exact'  as const, qs: 9, impW: 0.172, clkW: 0.198, convW: 0.218 },
  { kw: '"hvac repair near me"',        match: 'Broad'  as const, qs: 7, impW: 0.221, clkW: 0.194, convW: 0.145 },
  { kw: '"air conditioning repair"',    match: 'Phrase' as const, qs: 8, impW: 0.151, clkW: 0.132, convW: 0.121 },
  { kw: '"plumber cape coral"',         match: 'Exact'  as const, qs: 8, impW: 0.102, clkW: 0.107, convW: 0.109 },
  { kw: '"emergency ac repair"',        match: 'Exact'  as const, qs: 9, impW: 0.086, clkW: 0.113, convW: 0.169 },
  { kw: '"hvac maintenance plan"',      match: 'Phrase' as const, qs: 7, impW: 0.075, clkW: 0.066, convW: 0.060 },
  { kw: '"water heater repair naples"', match: 'Exact'  as const, qs: 8, impW: 0.059, clkW: 0.065, convW: 0.072 },
  { kw: '"drain cleaning service"',     match: 'Broad'  as const, qs: 6, impW: 0.053, clkW: 0.046, convW: 0.048 },
  { kw: '"duct cleaning swfl"',         match: 'Phrase' as const, qs: 7, impW: 0.041, clkW: 0.045, convW: 0.036 },
  { kw: '"best hvac company florida"',  match: 'Broad'  as const, qs: 5, impW: 0.040, clkW: 0.033, convW: 0.024 },
];

// Channel spend distribution weights (must sum to 1.0)
const CHANNEL_DEFS = [
  { channel: 'Google Search',      shareW: 0.624 },
  { channel: 'Google Display',     shareW: 0.161 },
  { channel: 'Google Shopping',    shareW: 0.114 },
  { channel: 'YouTube Ads',        shareW: 0.067 },
  { channel: 'Meta (FB / IG)',     shareW: 0.034 },
];

// Attribution model split
const ATTRIBUTION = [
  { name: 'Last Click',  value: 45 },
  { name: 'First Click', value: 22 },
  { name: 'Linear',      value: 18 },
  { name: 'Time Decay',  value: 15 },
];
const ATTR_COLORS = ['#1a73e8', '#1e8e3e', '#f9ab00', '#d93025'];

// ─── Sub-components ───────────────────────────────────────────────────────────
const StatusPill: React.FC<{ status: 'Active' | 'Paused' }> = ({ status }) => (
  <span className={`${styles.pill} ${status === 'Active' ? styles.pillActive : styles.pillPaused}`}>
    {status}
  </span>
);

const MatchPill: React.FC<{ type: 'Exact' | 'Phrase' | 'Broad' }> = ({ type }) => {
  const cls = type === 'Exact' ? styles.pillExact : type === 'Phrase' ? styles.pillPhrase : styles.pillBroad;
  return <span className={`${styles.pill} ${cls}`}>{type}</span>;
};

const QS: React.FC<{ score: number; label: string }> = ({ score, label }) => {
  const cls = score >= 8 ? styles.qsGreen : score >= 6 ? styles.qsYellow : styles.qsRed;
  return <span className={`${styles.qualityScore} ${cls}`}>{label}</span>;
};

const ChannelTooltip: React.FC<{ active?: boolean; payload?: Array<{ value: number }>; label?: string }> = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div className={styles.chartTooltip}>
        <p className={styles.tooltipLabel}>{label}</p>
        <p className={styles.tooltipValue}>${payload[0].value.toLocaleString()}</p>
      </div>
    );
  }
  return null;
};

const PerfTooltip: React.FC<{ active?: boolean; payload?: Array<{ name: string; value: number; color: string }>; label?: string }> = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div className={styles.chartTooltip}>
        <p className={styles.tooltipLabel}>{label}</p>
        {payload.map((p) => (
          <p key={p.name} style={{ color: p.color }} className={styles.tooltipValue}>
            {p.name === 'spend' ? `Spend: $${p.value}` : `Conversions: ${p.value}`}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

// ─── Main Component ───────────────────────────────────────────────────────────
const Advertising: React.FC = () => {
  const { allData } = useData();

  // Last 30 days — same slice used by Dashboard and Reports
  const data = useMemo(() => allData.slice(-30), [allData]);

  // Aggregate totals (same source of truth as Dashboard/Reports)
  const totals = useMemo(() =>
    data.reduce(
      (acc, d) => ({
        sessions:    acc.sessions    + d.sessions,
        conversions: acc.conversions + d.conversions,
        revenue:     acc.revenue     + d.revenue,
      }),
      { sessions: 0, conversions: 0, revenue: 0 }
    ), [data]);

  // ── Derived top-level ad metrics ─────────────────────────────────────────
  // clicks = paid sessions (18% of total sessions — matches Reports channel chart)
  const clicks       = Math.round(totals.sessions * PAID_SHARE);
  const impressions  = Math.round(clicks / CTR);
  const spend        = Math.round(clicks * CPC);
  const adConv       = Math.round(clicks * PAID_CONV_RATE);
  // avg order value derived from the same data the Dashboard uses for Revenue
  const avgOrderVal  = totals.conversions > 0 ? totals.revenue / totals.conversions : 325;
  const adRevenue    = Math.round(adConv * avgOrderVal);
  const roas         = spend > 0 ? (adRevenue / spend) : 0;

  // ── Campaigns (proportionally distributed from top-level totals) ──────────
  const campaigns = useMemo(() =>
    CAMPAIGN_DEFS.map((c) => {
      const campClicks = Math.round(clicks * c.clkW);
      const campImp    = Math.round(impressions * c.impW);
      const campConv   = Math.round(adConv * c.convW);
      const campCost   = Math.round(campClicks * c.cpc);
      const campRev    = Math.round(campConv * avgOrderVal);
      const campRoas   = campCost > 0 ? campRev / campCost : 0;
      return {
        name:       c.name,
        status:     c.status,
        impressions: campImp.toLocaleString(),
        clicks:      campClicks.toLocaleString(),
        ctr:         campImp > 0 ? `${((campClicks / campImp) * 100).toFixed(2)}%` : '0%',
        cpc:         `$${c.cpc.toFixed(2)}`,
        cost:        `$${campCost.toLocaleString()}`,
        conversions: campConv,
        convRate:    campClicks > 0 ? `${((campConv / campClicks) * 100).toFixed(2)}%` : '0%',
        roas:        `${campRoas.toFixed(1)}x`,
      };
    }), [clicks, impressions, adConv, avgOrderVal]);

  // ── Keywords (proportionally distributed) ────────────────────────────────
  const keywords = useMemo(() =>
    KEYWORD_DEFS.map((k) => {
      const kClicks = Math.round(clicks * k.clkW);
      const kImp    = Math.round(impressions * k.impW);
      const kConv   = Math.round(adConv * k.convW);
      const kCtr    = kImp > 0 ? ((kClicks / kImp) * 100).toFixed(2) : '0.00';
      // Each keyword's CPC varies ±25% around the average
      const kCpcMult = 0.75 + (k.qs / 10) * 0.50; // higher quality → lower CPC
      return {
        keyword:      k.kw,
        matchType:    k.match,
        impressions:  kImp.toLocaleString(),
        clicks:       kClicks.toLocaleString(),
        ctr:          `${kCtr}%`,
        cpc:          `$${(CPC * kCpcMult).toFixed(2)}`,
        qualityScore: `${k.qs}/10`,
        qualityNum:   k.qs,
        conversions:  kConv,
      };
    }), [clicks, impressions, adConv]);

  // ── Channel spend (proportional split of total spend) ────────────────────
  const channelSpend = CHANNEL_DEFS.map((c) => ({
    channel: c.channel,
    spend:   Math.round(spend * c.shareW),
  }));

  // ── Daily performance — derived from real daily data ──────────────────────
  // spend and conversions track actual daily sessions, so they mirror the
  // same seasonal patterns visible on the Dashboard.
  const dailyPerf = useMemo(() =>
    data.map((d) => {
      const dt = new Date(d.date + 'T00:00:00');
      const dc = Math.round(d.sessions * PAID_SHARE);
      return {
        date:        `${dt.getMonth() + 1}/${dt.getDate()}`,
        spend:       Math.round(dc * CPC),
        conversions: Math.round(dc * PAID_CONV_RATE),
      };
    }), [data]);

  // ─── Render ───────────────────────────────────────────────────────────────
  return (
    <div className={styles.page}>

      {/* Header */}
      <div className={styles.pageHeader}>
        <div className={styles.headerText}>
          <h1 className={styles.pageTitle}>Advertising Snapshot</h1>
          <p className={styles.pageSubtitle}>Last 30 Days — Google Ads &amp; Paid Channels</p>
        </div>
        <span className={styles.simulatedBadge}>Simulated Data</span>
      </div>

      {/* Reconciliation note */}
      <div className={styles.reconcileNote}>
        <strong>How this connects:</strong> Paid Search sessions ({clicks.toLocaleString()} clicks) = 18% of the {totals.sessions.toLocaleString()} total sessions on Home.
        Ad revenue (${adRevenue.toLocaleString()}) is {totals.revenue > 0 ? ((adRevenue / totals.revenue) * 100).toFixed(1) : 0}% of the ${Math.round(totals.revenue).toLocaleString()} total revenue shown on Home.
        Ad conversions ({adConv.toLocaleString()}) account for {totals.conversions > 0 ? ((adConv / totals.conversions) * 100).toFixed(1) : 0}% of all {totals.conversions.toLocaleString()} conversions.
      </div>

      {/* Scorecards */}
      <div className={styles.scorecardsRow}>
        <Scorecard title="Impressions"  value={impressions.toLocaleString()}         change={15.2}  description="Total ad impressions — last 30 days." />
        <Scorecard title="Clicks"       value={clicks.toLocaleString()}              change={9.7}   description={`Paid Search clicks = 18% of ${totals.sessions.toLocaleString()} total sessions (matches Reports channel chart).`} />
        <Scorecard title="CTR"          value={`${(CTR * 100).toFixed(2)}%`}        change={-0.4}  description="Click-through rate (Clicks ÷ Impressions)." />
        <Scorecard title="Avg. CPC"     value={`$${CPC.toFixed(2)}`}                change={-7.3}  description="Average cost per click — lower is better." />
        <Scorecard title="Total Spend"  value={`$${spend.toLocaleString()}`}         change={3.1}   description="Total ad spend across all campaigns — last 30 days." />
        <Scorecard title="ROAS"         value={`${roas.toFixed(1)}x`}               change={18.6}  description={`Return on Ad Spend: $${adRevenue.toLocaleString()} ad revenue ÷ $${spend.toLocaleString()} spend.`} />
      </div>

      {/* Campaign Performance */}
      <div className={`card ${styles.tableCard}`}>
        <h2 className={styles.sectionTitle}>Campaign Performance</h2>
        <p className={styles.chartSubtitle}>All campaigns — clicks and conversions proportionally derived from total paid traffic</p>
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th className={styles.thLeft}>Campaign Name</th>
                <th className={styles.thLeft}>Status</th>
                <th className={styles.thRight}>Impressions</th>
                <th className={styles.thRight}>Clicks</th>
                <th className={styles.thRight}>CTR</th>
                <th className={styles.thRight}>Avg. CPC</th>
                <th className={styles.thRight}>Cost</th>
                <th className={styles.thRight}>Conversions</th>
                <th className={styles.thRight}>Conv. Rate</th>
                <th className={styles.thRight}>ROAS</th>
              </tr>
            </thead>
            <tbody>
              {campaigns.map((c, i) => (
                <tr key={c.name} className={i % 2 === 1 ? styles.rowAlt : ''}>
                  <td className={styles.tdLeft}>{c.name}</td>
                  <td className={styles.tdLeft}><StatusPill status={c.status} /></td>
                  <td className={styles.tdRight}>{c.impressions}</td>
                  <td className={styles.tdRight}>{c.clicks}</td>
                  <td className={styles.tdRight}>{c.ctr}</td>
                  <td className={styles.tdRight}>{c.cpc}</td>
                  <td className={styles.tdRight}>{c.cost}</td>
                  <td className={styles.tdRight}>{c.conversions}</td>
                  <td className={styles.tdRight}>{c.convRate}</td>
                  <td className={styles.tdRight}><strong>{c.roas}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Two-column: Channel Spend + Attribution */}
      <div className={styles.twoCol}>

        <div className={`card ${styles.chartCard}`}>
          <h2 className={styles.sectionTitle}>Channel Spend</h2>
          <p className={styles.chartSubtitle}>Distribution of ${spend.toLocaleString()} total spend — last 30 days</p>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={channelSpend} layout="vertical" margin={{ top: 4, right: 24, left: 8, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" horizontal={false} />
              <XAxis type="number" tickFormatter={(v) => `$${(v / 1000).toFixed(1)}k`} tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="channel" width={130} tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} />
              <Tooltip content={<ChannelTooltip />} />
              <Bar dataKey="spend" radius={[0, 4, 4, 0]}>
                {channelSpend.map((_, i) => (
                  <Cell key={i} fill={i % 2 === 0 ? 'var(--accent-blue)' : 'var(--accent-green)'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className={`card ${styles.chartCard}`}>
          <h2 className={styles.sectionTitle}>Conversion Attribution</h2>
          <p className={styles.chartSubtitle}>Share of {adConv} paid conversions by attribution model</p>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={ATTRIBUTION} cx="50%" cy="45%" innerRadius={60} outerRadius={95} paddingAngle={3} dataKey="value" label={({ value }) => `${value}%`} labelLine={false}>
                {ATTRIBUTION.map((_, i) => <Cell key={i} fill={ATTR_COLORS[i]} />)}
              </Pie>
              <Tooltip formatter={(value: number | undefined) => [`${value ?? 0}%`, 'Share']} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '12px', color: 'var(--text-secondary)' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Keyword Performance */}
      <div className={`card ${styles.tableCard}`}>
        <h2 className={styles.sectionTitle}>Keyword Performance</h2>
        <p className={styles.chartSubtitle}>Top keywords — clicks and conversions proportionally derived from {clicks.toLocaleString()} total paid clicks</p>
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th className={styles.thLeft}>Keyword</th>
                <th className={styles.thLeft}>Match Type</th>
                <th className={styles.thRight}>Impressions</th>
                <th className={styles.thRight}>Clicks</th>
                <th className={styles.thRight}>CTR</th>
                <th className={styles.thRight}>Avg. CPC</th>
                <th className={styles.thRight}>Quality Score</th>
                <th className={styles.thRight}>Conversions</th>
              </tr>
            </thead>
            <tbody>
              {keywords.map((kw, i) => (
                <tr key={kw.keyword} className={i % 2 === 1 ? styles.rowAlt : ''}>
                  <td className={`${styles.tdLeft} ${styles.keywordCell}`}>{kw.keyword}</td>
                  <td className={styles.tdLeft}><MatchPill type={kw.matchType} /></td>
                  <td className={styles.tdRight}>{kw.impressions}</td>
                  <td className={styles.tdRight}>{kw.clicks}</td>
                  <td className={styles.tdRight}>{kw.ctr}</td>
                  <td className={styles.tdRight}>{kw.cpc}</td>
                  <td className={styles.tdRight}><QS score={kw.qualityNum} label={kw.qualityScore} /></td>
                  <td className={styles.tdRight}>{kw.conversions}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Performance Over Time */}
      <div className={`card ${styles.tableCard}`}>
        <h2 className={styles.sectionTitle}>Performance Over Time</h2>
        <p className={styles.chartSubtitle}>Daily paid spend and conversions — follows same seasonal pattern as overall traffic on Home</p>
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={dailyPerf} margin={{ top: 8, right: 40, left: 8, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
            <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} interval={4} />
            <YAxis yAxisId="left" tickFormatter={(v) => `$${v}`} tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} domain={[0, 'auto']} width={52} />
            <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} domain={[0, 'auto']} width={32} />
            <Tooltip content={<PerfTooltip />} />
            <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '12px', color: 'var(--text-secondary)' }} formatter={(v) => v === 'spend' ? 'Daily Spend ($)' : 'Conversions'} />
            <Line yAxisId="left"  type="monotone" dataKey="spend"       stroke="var(--accent-blue)"   strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
            <Line yAxisId="right" type="monotone" dataKey="conversions" stroke="var(--accent-green)"  strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>

    </div>
  );
};

export default Advertising;
