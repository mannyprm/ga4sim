import React, { useMemo } from 'react';
import { useData } from '../context/DataContext';
import Scorecard from '../components/Scorecard';
import {
    BarChart,
    Bar,
    Cell,
    PieChart,
    Pie,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
} from 'recharts';
import styles from './Reports.module.css';

// ─── Types ────────────────────────────────────────────────────────────────────

interface LandingPageRow {
    title: string;
    path: string;
    sessions: number;
    bounceRate: string;
    avgDuration: string;
    conversions: number;
}

interface GeoRow {
    city: string;
    users: number;
    sessions: number;
    revenue: number;
    convRate: string;
    pct: number;
}

// ─── Custom Tooltip ───────────────────────────────────────────────────────────

const CustomBarTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
        return (
            <div className={styles.tooltip}>
                <p className={styles.tooltipLabel}>{label}</p>
                {payload.map((entry: any, i: number) => (
                    <p key={i} style={{ color: entry.fill || entry.color, fontSize: '0.813rem' }}>
                        {entry.name}: {typeof entry.value === 'number' ? entry.value.toLocaleString() : entry.value}
                    </p>
                ))}
            </div>
        );
    }
    return null;
};

const CustomPieTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
        return (
            <div className={styles.tooltip}>
                <p className={styles.tooltipLabel}>{payload[0].name}</p>
                <p style={{ color: payload[0].payload.fill, fontSize: '0.813rem' }}>
                    {payload[0].value.toLocaleString()} users ({payload[0].payload.pct}%)
                </p>
            </div>
        );
    }
    return null;
};

// ─── Component ────────────────────────────────────────────────────────────────

const Reports: React.FC = () => {
    const { allData } = useData();

    // Last 30 days slice
    const data = useMemo(() => allData.slice(-30), [allData]);

    // ── Aggregate totals ──────────────────────────────────────────────────────
    const totals = useMemo(() => {
        return data.reduce(
            (acc, curr) => ({
                users: acc.users + curr.users,
                newUsers: acc.newUsers + curr.newUsers,
                sessions: acc.sessions + curr.sessions,
                conversions: acc.conversions + curr.conversions,
                revenue: acc.revenue + curr.revenue,
            }),
            { users: 0, newUsers: 0, sessions: 0, conversions: 0, revenue: 0 }
        );
    }, [data]);

    // ── Channel data ──────────────────────────────────────────────────────────
    const channelData = useMemo(() => {
        const s = totals.sessions;
        return [
            { channel: 'Organic Search', sessions: Math.round(s * 0.38), pct: 38 },
            { channel: 'Direct', sessions: Math.round(s * 0.22), pct: 22 },
            { channel: 'Paid Search', sessions: Math.round(s * 0.18), pct: 18 },
            { channel: 'Social', sessions: Math.round(s * 0.10), pct: 10 },
            { channel: 'Email', sessions: Math.round(s * 0.07), pct: 7 },
            { channel: 'Referral', sessions: Math.round(s * 0.05), pct: 5 },
        ];
    }, [totals.sessions]);

    // ── Device breakdown ──────────────────────────────────────────────────────
    const deviceData = useMemo(() => {
        const u = totals.users;
        return [
            { name: 'Desktop', value: Math.round(u * 0.52), pct: 52, fill: 'var(--accent-blue)' },
            { name: 'Mobile', value: Math.round(u * 0.38), pct: 38, fill: 'var(--accent-green)' },
            { name: 'Tablet', value: Math.round(u * 0.10), pct: 10, fill: 'var(--accent-yellow)' },
        ];
    }, [totals.users]);

    // ── New vs Returning (4 weekly buckets) ───────────────────────────────────
    const weeklyData = useMemo(() => {
        const buckets = [
            { label: 'Week 1', slice: data.slice(0, 7) },
            { label: 'Week 2', slice: data.slice(7, 14) },
            { label: 'Week 3', slice: data.slice(14, 21) },
            { label: 'Week 4', slice: data.slice(21, 30) },
        ];
        return buckets.map(({ label, slice }) => {
            const newU = slice.reduce((a, d) => a + d.newUsers, 0);
            const sess = slice.reduce((a, d) => a + d.sessions, 0);
            const returning = Math.max(0, sess - newU);
            return { label, newUsers: newU, returning };
        });
    }, [data]);

    // ── Landing pages table ───────────────────────────────────────────────────
    // convShare weights sum to 1.0 — so total conversions matches totals.conversions exactly.
    const landingPages: LandingPageRow[] = useMemo(() => {
        const s = totals.sessions;
        const c = totals.conversions;
        const rows: Array<{
            title: string;
            path: string;
            sessPct: number;  // share of sessions
            convShare: number; // share of TOTAL conversions (all weights sum to 1.0)
            bounce: number;
            dur: string;
        }> = [
            { title: 'Home | HVAC Plumbing SWFL',       path: '/',                        sessPct: 0.38, convShare: 0.12, bounce: 48, dur: '2m 10s' },
            { title: 'AC Repair Services',               path: '/services/ac-repair',      sessPct: 0.20, convShare: 0.28, bounce: 52, dur: '3m 40s' },
            { title: 'Plumbing Services',                path: '/services/plumbing',       sessPct: 0.15, convShare: 0.20, bounce: 55, dur: '3m 05s' },
            { title: 'Contact Us',                       path: '/contact',                 sessPct: 0.10, convShare: 0.18, bounce: 45, dur: '1m 50s' },
            { title: 'How to Lower Energy Bills',        path: '/blog/lower-energy-bills', sessPct: 0.07, convShare: 0.05, bounce: 63, dur: '2m 55s' },
            { title: '24/7 Emergency Services',          path: '/services/emergency',      sessPct: 0.05, convShare: 0.10, bounce: 46, dur: '1m 10s' },
            { title: 'About Us',                         path: '/about-us',                sessPct: 0.03, convShare: 0.03, bounce: 60, dur: '1m 30s' },
            { title: 'HVAC Maintenance Plans',           path: '/services/maintenance',    sessPct: 0.02, convShare: 0.04, bounce: 57, dur: '2m 20s' },
        ];
        return rows.map((r) => ({
            title: r.title,
            path: r.path,
            sessions: Math.round(s * r.sessPct),
            bounceRate: `${r.bounce.toFixed(1)}%`,
            avgDuration: r.dur,
            // convShare × totals.conversions → landing page totals sum exactly to Dashboard total
            conversions: Math.round(c * r.convShare),
        }));
    }, [totals.sessions, totals.conversions]);

    // ── Geographic breakdown ──────────────────────────────────────────────────
    const geoData: GeoRow[] = useMemo(() => {
        const u = totals.users;
        const s = totals.sessions;
        const r = totals.revenue;
        const cities: Array<{ city: string; uPct: number; sPct: number; rPct: number; cr: string }> = [
            { city: 'Fort Myers', uPct: 0.40, sPct: 0.40, rPct: 0.42, cr: '4.8%' },
            { city: 'Cape Coral', uPct: 0.20, sPct: 0.20, rPct: 0.19, cr: '3.9%' },
            { city: 'Lehigh Acres', uPct: 0.12, sPct: 0.12, rPct: 0.11, cr: '3.2%' },
            { city: 'Naples', uPct: 0.10, sPct: 0.10, rPct: 0.11, cr: '4.1%' },
            { city: 'Bonita Springs', uPct: 0.08, sPct: 0.08, rPct: 0.09, cr: '3.7%' },
            { city: 'Estero', uPct: 0.05, sPct: 0.05, rPct: 0.05, cr: '3.4%' },
            { city: 'Port Charlotte', uPct: 0.03, sPct: 0.03, rPct: 0.02, cr: '2.8%' },
            { city: 'Marco Island', uPct: 0.02, sPct: 0.02, rPct: 0.01, cr: '2.1%' },
        ];
        return cities.map((c) => ({
            city: c.city,
            users: Math.round(u * c.uPct),
            sessions: Math.round(s * c.sPct),
            revenue: parseFloat((r * c.rPct).toFixed(2)),
            convRate: c.cr,
            pct: Math.round(c.uPct * 100),
        }));
    }, [totals]);

    // ── Render ────────────────────────────────────────────────────────────────
    return (
        <div className={styles.page}>

            {/* ── 1. Header ─────────────────────────────────────────────────── */}
            <header className={styles.header}>
                <div>
                    <h1 className={styles.pageTitle}>Traffic Acquisition</h1>
                    <p className={styles.subtitle}>Last 30 Days • Southwest Florida HVAC &amp; Plumbing</p>
                </div>
            </header>

            {/* ── 2. Scorecards ─────────────────────────────────────────────── */}
            <div className={styles.scorecardsGrid}>
                <Scorecard
                    title="Sessions"
                    value={totals.sessions.toLocaleString()}
                    change={3.2}
                    description="Total number of sessions initiated in the last 30 days."
                />
                <Scorecard
                    title="Users"
                    value={totals.users.toLocaleString()}
                    change={2.4}
                    description="Total distinct users who visited your site."
                />
                <Scorecard
                    title="New Users"
                    value={totals.newUsers.toLocaleString()}
                    change={-1.5}
                    description="Users interacting with your site for the first time."
                />
                <Scorecard
                    title="Avg. Session Duration"
                    value="1m 45s"
                    change={8.1}
                    description="Average time users spend per session."
                />
                <Scorecard
                    title="Bounce Rate"
                    value="41.2%"
                    change={-3.0}
                    description="Percentage of sessions with no engagement. Lower is better."
                />
                <Scorecard
                    title="Revenue"
                    value={`$${totals.revenue.toLocaleString(undefined, { maximumFractionDigits: 0 })}`}
                    change={12.0}
                    description="Total revenue attributed to this traffic in the last 30 days."
                />
            </div>

            {/* ── 3. Traffic Acquisition by Channel ─────────────────────────── */}
            <div className="card">
                <h3 className={styles.sectionTitle}>Traffic Acquisition by Channel</h3>
                <p className={styles.sectionSubtitle}>Session distribution across acquisition channels — last 30 days</p>
                <div className={styles.chartContainer280}>
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                            layout="vertical"
                            data={channelData}
                            margin={{ top: 4, right: 40, left: 16, bottom: 4 }}
                        >
                            <CartesianGrid
                                strokeDasharray="3 3"
                                stroke="var(--border-color)"
                                horizontal={false}
                            />
                            <XAxis
                                type="number"
                                stroke="var(--text-secondary)"
                                tick={{ fontSize: 12 }}
                                tickFormatter={(v) => v.toLocaleString()}
                            />
                            <YAxis
                                dataKey="channel"
                                type="category"
                                width={108}
                                stroke="var(--text-secondary)"
                                tick={{ fontSize: 12 }}
                            />
                            <Tooltip
                                content={<CustomBarTooltip />}
                                cursor={{ fill: 'rgba(0,0,0,0.04)' }}
                            />
                            <Bar dataKey="sessions" name="Sessions" radius={[0, 4, 4, 0]}>
                                {channelData.map((_, i) => (
                                    <Cell
                                        key={`ch-${i}`}
                                        fill={i % 2 === 0 ? 'var(--accent-blue)' : 'var(--accent-green)'}
                                    />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
                {/* Channel legend pills */}
                <div className={styles.channelLegend}>
                    {channelData.map((c, i) => (
                        <div key={c.channel} className={styles.channelPill}>
                            <span
                                className={styles.channelDot}
                                style={{ background: i % 2 === 0 ? 'var(--accent-blue)' : 'var(--accent-green)' }}
                            />
                            <span className={styles.channelName}>{c.channel}</span>
                            <span className={styles.channelPct}>{c.pct}%</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* ── 4. Two-column: Device + New vs Returning ───────────────────── */}
            <div className={styles.twoColGrid}>

                {/* Device Breakdown */}
                <div className="card">
                    <h3 className={styles.sectionTitle}>Device Breakdown</h3>
                    <p className={styles.sectionSubtitle}>Users by device category</p>
                    <div className={styles.chartContainer280}>
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={deviceData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={95}
                                    paddingAngle={3}
                                    dataKey="value"
                                >
                                    {deviceData.map((entry) => (
                                        <Cell key={entry.name} fill={entry.fill} />
                                    ))}
                                </Pie>
                                <Tooltip content={<CustomPieTooltip />} />
                                <Legend
                                    iconType="circle"
                                    iconSize={10}
                                    formatter={(value) => (
                                        <span style={{ color: 'var(--text-primary)', fontSize: '0.813rem' }}>
                                            {value}
                                        </span>
                                    )}
                                />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                    {/* Device stat list */}
                    <div className={styles.deviceStats}>
                        {deviceData.map((d) => (
                            <div key={d.name} className={styles.deviceStatRow}>
                                <span className={styles.deviceDot} style={{ background: d.fill }} />
                                <span className={styles.deviceLabel}>{d.name}</span>
                                <span className={styles.deviceValue}>{d.value.toLocaleString()}</span>
                                <span className={styles.devicePct}>{d.pct}%</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* New vs Returning */}
                <div className="card">
                    <h3 className={styles.sectionTitle}>New vs. Returning Users</h3>
                    <p className={styles.sectionSubtitle}>Grouped by week — last 30 days</p>
                    <div className={styles.chartContainer280}>
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                                data={weeklyData}
                                margin={{ top: 8, right: 16, left: -8, bottom: 4 }}
                                barCategoryGap="30%"
                                barGap={4}
                            >
                                <CartesianGrid
                                    strokeDasharray="3 3"
                                    stroke="var(--border-color)"
                                    vertical={false}
                                />
                                <XAxis
                                    dataKey="label"
                                    stroke="var(--text-secondary)"
                                    tick={{ fontSize: 12 }}
                                />
                                <YAxis
                                    stroke="var(--text-secondary)"
                                    tick={{ fontSize: 12 }}
                                    tickFormatter={(v) => v.toLocaleString()}
                                />
                                <Tooltip
                                    content={<CustomBarTooltip />}
                                    cursor={{ fill: 'rgba(0,0,0,0.04)' }}
                                />
                                <Legend
                                    iconType="circle"
                                    iconSize={10}
                                    formatter={(value) => (
                                        <span style={{ color: 'var(--text-primary)', fontSize: '0.813rem' }}>
                                            {value}
                                        </span>
                                    )}
                                />
                                <Bar
                                    dataKey="newUsers"
                                    name="New Users"
                                    fill="var(--accent-blue)"
                                    radius={[3, 3, 0, 0]}
                                />
                                <Bar
                                    dataKey="returning"
                                    name="Returning"
                                    fill="var(--accent-green)"
                                    radius={[3, 3, 0, 0]}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* ── 5. Top Landing Pages table ────────────────────────────────── */}
            <div className="card">
                <h3 className={styles.sectionTitle}>Top Landing Pages</h3>
                <p className={styles.sectionSubtitle}>Performance by entry page — last 30 days</p>
                <div className={styles.tableWrapper}>
                    <table className={styles.dataTable}>
                        <thead>
                            <tr>
                                <th>Page Title</th>
                                <th className={styles.numCell}>Sessions</th>
                                <th className={styles.numCell}>Bounce Rate</th>
                                <th className={styles.numCell}>Avg. Duration</th>
                                <th className={styles.numCell}>Conversions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {landingPages.map((row, i) => (
                                <tr key={i} className={styles.tableRow}>
                                    <td>
                                        <div className={styles.pageTitle}>{row.title}</div>
                                        <div className={styles.pagePath}>{row.path}</div>
                                    </td>
                                    <td className={styles.numCell}>{row.sessions.toLocaleString()}</td>
                                    <td className={styles.numCell}>{row.bounceRate}</td>
                                    <td className={styles.numCell}>{row.avgDuration}</td>
                                    <td className={styles.numCell}>{row.conversions.toLocaleString()}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* ── 6. Engagement Metrics ─────────────────────────────────────── */}
            <div className="card">
                <h3 className={styles.sectionTitle}>Engagement Metrics</h3>
                <p className={styles.sectionSubtitle}>Average engagement signals — last 30 days</p>
                <div className={styles.engagementRow}>
                    <div className={styles.engagementStat}>
                        <div className={styles.engagementValue}>3.8</div>
                        <div className={styles.engagementLabel}>Pages / Session</div>
                    </div>
                    <div className={styles.engagementDivider} />
                    <div className={styles.engagementStat}>
                        <div className={styles.engagementValue}>1m 45s</div>
                        <div className={styles.engagementLabel}>Avg. Session Duration</div>
                    </div>
                    <div className={styles.engagementDivider} />
                    <div className={styles.engagementStat}>
                        {/* Derived from real data: newUsers / sessions */}
                        <div className={styles.engagementValue}>
                            {totals.sessions > 0
                                ? `${((totals.newUsers / totals.sessions) * 100).toFixed(1)}%`
                                : '—'}
                        </div>
                        <div className={styles.engagementLabel}>% New Sessions</div>
                    </div>
                </div>
            </div>

            {/* ── 7. Geographic Breakdown ───────────────────────────────────── */}
            <div className="card">
                <h3 className={styles.sectionTitle}>Geographic Breakdown</h3>
                <p className={styles.sectionSubtitle}>Top cities in Southwest Florida — last 30 days</p>
                <div className={styles.tableWrapper}>
                    <table className={styles.dataTable}>
                        <thead>
                            <tr>
                                <th>City</th>
                                <th>Users</th>
                                <th className={styles.numCell}>Sessions</th>
                                <th className={styles.numCell}>Revenue</th>
                                <th className={styles.numCell}>Conv. Rate</th>
                            </tr>
                        </thead>
                        <tbody>
                            {geoData.map((row, i) => (
                                <tr key={i} className={styles.tableRow}>
                                    <td className={styles.cityCell}>{row.city}</td>
                                    <td>
                                        <div className={styles.userBarCell}>
                                            <span className={styles.userBarValue}>{row.users.toLocaleString()}</span>
                                            <div className={styles.userBarTrack}>
                                                <div
                                                    className={styles.userBarFill}
                                                    style={{ width: `${row.pct}%` }}
                                                />
                                            </div>
                                        </div>
                                    </td>
                                    <td className={styles.numCell}>{row.sessions.toLocaleString()}</td>
                                    <td className={styles.numCell}>
                                        ${row.revenue.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                                    </td>
                                    <td className={styles.numCell}>
                                        <span className={styles.convBadge}>{row.convRate}</span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

        </div>
    );
};

export default Reports;
