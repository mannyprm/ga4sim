
import React, { createContext, useContext, useState, useMemo } from 'react';
import { generateHistoricalData, type DailyData } from '../utils/generateData';

// Context Type Definition
interface DataContextType {
    allData: DailyData[];
    dateRange: string;
    setDateRange: (range: string) => void;
    // For comparison logic
    compareEnabled: boolean;
    toggleCompare: () => void;
    // Helper to get formatted dates for display
    getDateLabel: (dateStr: string) => string;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    // 1. Generate ALL data once (18 months)
    // This ensures "Do not change metrics" when navigating around
    const allData = useMemo(() => generateHistoricalData(new Date()), []);

    const [dateRange, setDateRange] = useState('30d'); // Default view
    const [compareEnabled, setCompareEnabled] = useState(false);

    const toggleCompare = () => setCompareEnabled(prev => !prev);

    const getDateLabel = (dateStr: string) => {
        const d = new Date(dateStr);
        return `${d.getMonth() + 1}/${d.getDate()}`;
    };

    return (
        <DataContext.Provider value={{
            allData,
            dateRange,
            setDateRange,
            compareEnabled,
            toggleCompare,
            getDateLabel
        }}>
            {children}
        </DataContext.Provider>
    );
};

export const useData = () => {
    const context = useContext(DataContext);
    if (context === undefined) {
        throw new Error('useData must be used within a DataProvider');
    }
    return context;
};
