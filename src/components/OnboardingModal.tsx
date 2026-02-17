
import React, { useState, useEffect } from 'react';
import { MdDataUsage, MdPlace, MdWbSunny, MdLockOpen, MdClose, MdArrowForward } from 'react-icons/md';
import styles from './OnboardingModal.module.css';

const OnboardingModal: React.FC = () => {
    const [isOpen, setIsOpen] = useState(false);

    useEffect(() => {
        const hasSeenOnboarding = localStorage.getItem('hasSeenOnboarding');
        if (!hasSeenOnboarding) {
            setIsOpen(true);
        }
    }, []);

    const handleClose = () => {
        setIsOpen(false);
        localStorage.setItem('hasSeenOnboarding', 'true');
    };

    if (!isOpen) return null;

    return (
        <div className={styles.overlay}>
            <div className={`${styles.modal} glass`}>
                <div className={styles.header}>
                    <h2>Welcome to Simulated Analytics</h2>
                    <button className={styles.closeButton} onClick={handleClose}>
                        <MdClose />
                    </button>
                </div>
                <div className={styles.content}>
                    <p>This is a simulated Google Analytics 4 (GA4) dashboard designed for educational purposes.</p>
                    <ul className={styles.featuresList}>
                        <li>
                            <MdDataUsage className={styles.listIcon} />
                            <strong>Simulated Data:</strong> 18 months of realistic HVAC & Plumbing data for Southwest Florida.
                        </li>
                        <li>
                            <MdWbSunny className={styles.listIcon} />
                            <strong>Seasonal Trends:</strong> Observe peaks in Summer (AC) and Winter (Heating).
                        </li>
                        <li>
                            <MdPlace className={styles.listIcon} />
                            <strong>Local Context:</strong> Data tailored for Lee County, Fort Myers, Lehigh Acres, and Naples.
                        </li>
                        <li>
                            <MdLockOpen className={styles.listIcon} />
                            <strong>No Login Required:</strong> Instant access for students and educators.
                        </li>
                    </ul>
                    <p className={styles.note}>Explore reports, analyze trends, and practice data interpretation without privacy concerns.</p>
                </div>
                <div className={styles.footer}>
                    <button className={styles.primaryButton} onClick={handleClose}>
                        <span>Get Started</span>
                        <MdArrowForward />
                    </button>
                </div>
            </div>
        </div>
    );
};

export default OnboardingModal;
