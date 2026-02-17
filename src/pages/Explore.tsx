
import React from 'react';
import styles from '../components/GenericPage.module.css';
import { MdTimeline, MdPieChart, MdMap, MdList } from 'react-icons/md';

const Explore: React.FC = () => {
    const templates = [
        { title: 'Free form', desc: 'Explore your data with a flexible canvas.', icon: <MdList /> },
        { title: 'Funnel exploration', desc: 'Visualize the steps your users take to complete tasks.', icon: <MdTimeline /> },
        { title: 'Path exploration', desc: 'Understand how users navigate your app.', icon: <MdMap /> },
        { title: 'Segment overlap', desc: 'See how different user segments relate to each other.', icon: <MdPieChart /> }
    ];

    return (
        <div className={styles.page}>
            <header className={styles.header}>
                <h1 className={styles.title}>Explorations</h1>
                <p className={styles.subtitle}>Start a new exploration to uncover deeper insights.</p>
            </header>
            <div className={styles.grid}>
                {templates.map((t, i) => (
                    <div className={styles.card} key={i}>
                        <div className={styles.cardIcon}>{t.icon}</div>
                        <div>
                            <div className={styles.cardTitle}>{t.title}</div>
                            <div className={styles.cardDesc}>{t.desc}</div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default Explore;
