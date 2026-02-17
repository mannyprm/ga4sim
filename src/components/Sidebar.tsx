
import React from 'react';
import { NavLink } from 'react-router-dom';
import { MdHome, MdInsertChartOutlined, MdCampaign, MdSettings, MdAnalytics } from 'react-icons/md';
import styles from './Sidebar.module.css';

const Sidebar: React.FC = () => {
    return (
        <aside className={styles.sidebar}>
            <div className={styles.logoArea}>
                <div className={styles.logo}>
                    <MdAnalytics className={styles.logoIcon} />
                    <span className={styles.logoText}>AnalyHVAC</span>
                </div>
            </div>
            <nav className={styles.nav}>
                <NavLink to="/" className={({ isActive }) => isActive ? `${styles.link} ${styles.active}` : styles.link}>
                    <MdHome className={styles.icon} /> Home
                </NavLink>
                <NavLink to="/reports" className={({ isActive }) => isActive ? `${styles.link} ${styles.active}` : styles.link}>
                    <MdInsertChartOutlined className={styles.icon} /> Reports
                </NavLink>
<NavLink to="/advertising" className={({ isActive }) => isActive ? `${styles.link} ${styles.active}` : styles.link}>
                    <MdCampaign className={styles.icon} /> Advertising
                </NavLink>
            </nav>
            <div className={styles.footer}>
                <div className={styles.admin}>
                    <MdSettings className={styles.icon} /> Admin
                </div>
            </div>
        </aside>
    );
};

export default Sidebar;
