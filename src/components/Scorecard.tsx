
import React, { useState } from 'react';
import { MdArrowUpward, MdArrowDownward, MdHorizontalRule, MdHelpOutline } from 'react-icons/md';
import styles from './Scorecard.module.css';

interface ScorecardProps {
  title: string;
  value: string;
  change: number; // percentage
  trend?: 'up' | 'down' | 'neutral';
  description?: string;
}

const Scorecard: React.FC<ScorecardProps> = ({ title, value, change, description }) => {
  const isPositive = change >= 0;
  const isNeutral = change === 0;
  const [showTooltip, setShowTooltip] = useState(false);
  
  const trendColor = isNeutral 
    ? 'var(--text-secondary)' 
    : isPositive 
      ? 'var(--accent-green)' 
      : 'var(--accent-red)';

  return (
    <div className={`${styles.card} card`}>
      <div className={styles.header}>
        <h3 className={styles.title}>{title}</h3>
        {description && (
          <div 
            className={styles.tooltipContainer}
            onMouseEnter={() => setShowTooltip(true)}
            onMouseLeave={() => setShowTooltip(false)}
          >
            <MdHelpOutline className={styles.helpIcon} />
            {showTooltip && (
              <div className={styles.tooltip}>
                {description}
              </div>
            )}
          </div>
        )}
      </div>
      <div className={styles.value}>{value}</div>
      <div className={styles.change} style={{ color: trendColor }}>
        {isNeutral ? (
          <MdHorizontalRule className={styles.trendIcon} />
        ) : isPositive ? (
          <MdArrowUpward className={styles.trendIcon} />
        ) : (
          <MdArrowDownward className={styles.trendIcon} />
        )}
        {Math.abs(change)}%
      </div>
    </div>
  );
};

export default Scorecard;
