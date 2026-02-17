
import React, { useMemo } from 'react';
import { useData } from '../context/DataContext';
import Scorecard from '../components/Scorecard';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts';
import styles from './Dashboard.module.css';

const Dashboard: React.FC = () => {
    // 1. Consume Data from Context (Persistent)
    const { allData, dateRange, setDateRange, compareEnabled, toggleCompare, getDateLabel } = useData();

    // 2. Filter Logic (Range)
    // "Allow for months to be selected and/or compared"
    // We'll update filteredData to respect a finer grain control if needed, 
    // but typically GA4 uses preset ranges or custom picker.
    // For this simulation, we'll keep the presets but add a "Custom Month" simulation if requested.
    // Let's implement the basic filtering first.

    const filteredData = useMemo(() => {
        if (dateRange === '30d') return allData.slice(-30);
        if (dateRange === '7d') return allData.slice(-7);
        if (dateRange === '90d') return allData.slice(-90);
        // Custom Month handling (simulated with slice for now, could be better)
        if (dateRange.startsWith('month-')) {
            // e.g. month-0 (current), month-1 (prev)
            const offset = parseInt(dateRange.split('-')[1]);
            const end = allData.length - (offset * 30);
            const start = end - 30;
            return allData.slice(Math.max(0, start), end);
        }
        return allData;
    }, [allData, dateRange]);

    // 3. Comparison Logic
    // If compare is enabled, we need a "previous" dataset.
    const previousData = useMemo(() => {
        if (!compareEnabled) return [];
        // Simple shift: same length, immediately before
        const len = filteredData.length;
        const endIndex = allData.indexOf(filteredData[0]);
        if (endIndex < len) return []; // Not enough history
        return allData.slice(endIndex - len, endIndex);
    }, [allData, filteredData, compareEnabled]);

    // Merge for Chart: array of { date, value, prevValue }
    const chartData = useMemo(() => {
        return filteredData.map((d, i) => ({
            ...d,
            prevUsers: previousData[i] ? previousData[i].users : undefined,
            prevRevenue: previousData[i] ? previousData[i].revenue : undefined,
            prevSession: previousData[i] ? previousData[i].sessions : undefined,
        }));
    }, [filteredData, previousData]);

    // 4. Totals Aggregation
    const totals = useMemo(() => {
        return filteredData.reduce((acc, curr) => ({
            users: acc.users + curr.users,
            newUsers: acc.newUsers + curr.newUsers,
            sessions: acc.sessions + curr.sessions,
            eventsCount: acc.eventsCount + curr.eventsCount,
            conversions: acc.conversions + curr.conversions,
            revenue: acc.revenue + curr.revenue
        }), { users: 0, newUsers: 0, sessions: 0, eventsCount: 0, conversions: 0, revenue: 0 });
    }, [filteredData]);

    const prevTotals = useMemo(() => {
        if (previousData.length === 0) return null;
        return previousData.reduce((acc, curr) => ({
            users: acc.users + curr.users,
            newUsers: acc.newUsers + curr.newUsers,
            revenue: acc.revenue + curr.revenue
        }), { users: 0, newUsers: 0, revenue: 0 });
    }, [previousData]);

    // Calculate percent change based on selection
    const getChange = (current: number, prev: number | undefined) => {
        if (!prev) return 0;
        return parseFloat((((current - prev) / prev) * 100).toFixed(1));
    };

    // City and Page Distributions (Using totals)
    const cityData = [
        { name: 'Fort Myers', value: Math.round(totals.users * 0.40) },
        { name: 'Cape Coral', value: Math.round(totals.users * 0.20) },
        { name: 'Lehigh Acres', value: Math.round(totals.users * 0.12) },
        { name: 'Naples', value: Math.round(totals.users * 0.10) },
        { name: 'Bonita Springs', value: Math.round(totals.users * 0.08) },
        { name: 'Estero', value: Math.round(totals.users * 0.05) },
        { name: 'Port Charlotte', value: Math.round(totals.users * 0.05) },
    ];

    const pageData = [
        { path: '/', title: 'Home | HVAC Plumbing SWFL', views: Math.round(totals.sessions * 1.5) },
        { path: '/services/ac-repair', title: 'AC Repair Services', views: Math.round(totals.sessions * 0.8) },
        { path: '/services/plumbing', title: 'Plumbing Services', views: Math.round(totals.sessions * 0.6) },
        { path: '/contact', title: 'Contact Us', views: Math.round(totals.sessions * 0.4) },
        { path: '/blog/lower-energy-bills', title: 'How to Lower Energy Bills', views: Math.round(totals.sessions * 0.3) },
        { path: '/services/emergency', title: '24/7 Emergency Services', views: Math.round(totals.sessions * 0.25) },
        { path: '/about-us', title: 'About Us', views: Math.round(totals.sessions * 0.2) },
    ];

    const CustomTooltip = ({ active, payload, label }: any) => {
        if (active && payload && payload.length) {
            return (
                <div className={styles.tooltip}>
                    <p className={styles.tooltipLabel}>{getDateLabel(label)}</p>
                    {payload.map((entry: any, index: number) => (
                        <p key={index} style={{ color: entry.color }}>
                            {`${entry.name}: ${entry.value}`}
                        </p>
                    ))}
                </div>
            );
        }
        return null;
    };

    return (
        <div className={styles.dashboard}>
            <header className={styles.header}>
                <div>
                    <h1 className={styles.pageTitle}>Reports snapshot</h1>
                    <p className={styles.subtitle}>Southwest Florida HVAC & Plumbing Data</p>
                </div>
                <div className={styles.controls}>
                    {/* Month Selection / Comparison */}
                    <div className={styles.controlGroup}>
                        <label className={styles.controlLabel}>
                            <input
                                type="checkbox"
                                checked={compareEnabled}
                                onChange={toggleCompare}
                                disabled={dateRange === '18m'} // Compare doesn't make sense for max range in this simple logic
                            /> Compare
                        </label>
                    </div>

                    <select
                        value={dateRange}
                        onChange={(e) => setDateRange(e.target.value)}
                        className={styles.select}
                    >
                        <option value="18m">Last 18 Months</option>
                        <option value="90d">Last 90 Days</option>
                        <option value="30d">Last 30 Days</option>
                        <option value="7d">Last 7 Days</option>
                        <option disabled>--- Months ---</option>
                        <option value="month-0">Current Month</option>
                        <option value="month-1">Last Month</option>
                        <option value="month-2">2 Months Ago</option>
                        <option value="month-3">3 Months Ago</option>
                        <option value="month-6">6 Months Ago</option>
                        <option value="month-12">12 Months Ago</option>
                    </select>

                    <div className={styles.userProfile}>
                        <div className={styles.avatar}>S</div>
                    </div>
                </div>
            </header>

            <div className={styles.scorecardsGrid}>
                <Scorecard
                    title="Users"
                    value={totals.users.toLocaleString()}
                    change={prevTotals ? getChange(totals.users, prevTotals.users) : 2.4}
                    description="Total number of distinct users who have visited your website."
                />
                <Scorecard
                    title="New Users"
                    value={totals.newUsers.toLocaleString()}
                    change={prevTotals ? getChange(totals.newUsers, prevTotals.newUsers) : -1.1}
                    description="Number of users who interacted with your site for the first time."
                />
                <Scorecard
                    title="Average Engagement Time"
                    value="1m 32s"
                    change={5.3} // Static for now as not easily aggregatable in this simple structure
                    description="Average length of time that the app was in the foreground or the website had focus."
                />
                <Scorecard
                    title="Total Revenue"
                    value={`$${totals.revenue.toLocaleString(undefined, { maximumFractionDigits: 0 })}`}
                    change={prevTotals ? getChange(totals.revenue, prevTotals.revenue) : 12.5}
                    description="Sum of revenue from purchases, subscriptions, and advertising."
                />
            </div>

            <div className={styles.chartsGrid}>
                {/* Main Trend Chart */}
                <div className={`${styles.chartCard} card span-2`}>
                    <h3 className={styles.chartTitle}>Users over time</h3>
                    <div className={styles.chartContainer}>
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={chartData}>
                                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                                <XAxis
                                    dataKey="date"
                                    tickFormatter={getDateLabel}
                                    stroke="var(--text-secondary)"
                                    minTickGap={30}
                                />
                                <YAxis stroke="var(--text-secondary)" />
                                <Tooltip content={<CustomTooltip />} />
                                <Line
                                    type="monotone"
                                    dataKey="users"
                                    stroke="var(--accent-blue)"
                                    strokeWidth={2}
                                    dot={false}
                                    activeDot={{ r: 6 }}
                                    name="Users"
                                />
                                {compareEnabled && (
                                    <Line
                                        type="monotone"
                                        dataKey="prevUsers"
                                        stroke="var(--accent-blue)"
                                        strokeWidth={2}
                                        strokeDasharray="5 5"
                                        dot={false}
                                        name="Previous Period"
                                    />
                                )}
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* City Breakdown */}
                <div className={`${styles.chartCard} card`}>
                    <h3 className={styles.chartTitle}>Users by City</h3>
                    <div className={styles.chartContainer}>
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart layout="vertical" data={cityData}>
                                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" horizontal={false} />
                                <XAxis type="number" stroke="var(--text-secondary)" hide />
                                <YAxis dataKey="name" type="category" width={100} stroke="var(--text-secondary)" />
                                <Tooltip cursor={{ fill: 'rgba(0,0,0,0.05)' }} contentStyle={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }} />
                                <Bar dataKey="value" fill="var(--accent-blue)" radius={[0, 4, 4, 0]}>
                                    {cityData.map((_, index) => (
                                        <Cell key={`cell-${index}`} fill={index % 2 === 0 ? 'var(--accent-blue)' : 'var(--accent-green)'} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Pages Section */}
                <div className={`${styles.chartCard} card span-2`}>
                    <h3 className={styles.chartTitle}>Views by Page Page and Screen Class</h3>
                    <div className={styles.tableContainer}>
                        <table className={styles.dataTable}>
                            <thead>
                                <tr>
                                    <th>Page path + query string</th>
                                    <th>Page title</th>
                                    <th style={{ textAlign: 'right' }}>Views</th>
                                </tr>
                            </thead>
                            <tbody>
                                {pageData.map((page, index) => (
                                    <tr key={index}>
                                        <td>{page.path}</td>
                                        <td>{page.title}</td>
                                        <td style={{ textAlign: 'right' }}>{page.views.toLocaleString()}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Acquisition or Event Count */}
                <div className={`${styles.chartCard} card`}>
                    <h3 className={styles.chartTitle}>Event Count by Name</h3>
                    <div className={styles.listContainer}>
                        <div className={styles.listItem}>
                            <span>page_view</span>
                            <span>{(totals.sessions * 4.2).toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                        </div>
                        <div className={styles.listItem}>
                            <span>session_start</span>
                            <span>{totals.sessions.toLocaleString()}</span>
                        </div>
                        <div className={styles.listItem}>
                            <span>first_visit</span>
                            <span>{totals.newUsers.toLocaleString()}</span>
                        </div>
                        <div className={styles.listItem}>
                            <span>user_engagement</span>
                            <span>{(totals.sessions * 0.8).toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                        </div>
                        <div className={styles.listItem}>
                            <span>click_to_call</span>
                            <span>{(totals.conversions * 0.6).toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                        </div>
                        <div className={styles.listItem}>
                            <span>form_submit</span>
                            <span>{(totals.conversions * 0.4).toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                        </div>
                    </div>
                </div>

                {/* Seasonality Highlight */}
                <div className={`${styles.chartCard} card span-2`}>
                    <h3 className={styles.chartTitle}>Revenue & Conversions (Seasonality Impact)</h3>
                    <div className={styles.chartContainer}>
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={chartData}>
                                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                                <XAxis
                                    dataKey="date"
                                    tickFormatter={getDateLabel}
                                    stroke="var(--text-secondary)"
                                    minTickGap={30}
                                />
                                <YAxis yAxisId="left" stroke="var(--accent-yellow)" />
                                <YAxis yAxisId="right" orientation="right" stroke="var(--accent-red)" />
                                <Tooltip content={<CustomTooltip />} />
                                <Line
                                    yAxisId="left"
                                    type="monotone"
                                    dataKey="revenue"
                                    stroke="var(--accent-yellow)"
                                    strokeWidth={2}
                                    dot={false}
                                    name="Revenue ($)"
                                />
                                <Line
                                    yAxisId="right"
                                    type="monotone"
                                    dataKey="conversions"
                                    stroke="var(--accent-red)"
                                    strokeWidth={2}
                                    dot={false}
                                    name="Conversions"
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </div>

            </div>
        </div>
    );
};

export default Dashboard;
