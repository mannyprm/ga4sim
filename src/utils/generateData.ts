
import { eachDayOfInterval, subMonths, getMonth, format } from 'date-fns';

export interface DailyData {
    date: string;
    users: number;
    newUsers: number;
    sessions: number;
    engagementRate: number;
    eventsCount: number;
    conversions: number;
    revenue: number;
}

export const generateHistoricalData = (endDate: Date = new Date()): DailyData[] => {
    const startDate = subMonths(endDate, 18);
    const days = eachDayOfInterval({ start: startDate, end: endDate });

    return days.map((day) => {
        const month = getMonth(day); // 0-11

        const dayOfWeek = day.getDay(); // 0-6 (Sun-Sat)

        // Base seasonality factor (0.8 to 1.5)
        let seasonality = 1.0;

        // Summer peak (May-Sept) - Hot in SVG
        if (month >= 4 && month <= 8) {
            seasonality = 1.4 + (Math.random() * 0.2); // 1.4-1.6
        }
        // Winter peak (Dec-Jan) - Heating needs
        else if (month === 11 || month === 0) {
            seasonality = 1.2 + (Math.random() * 0.1); // 1.2-1.3
        }
        // Shoulder seasons (Oct-Nov, Feb-Apr)
        else {
            seasonality = 0.8 + (Math.random() * 0.1); // 0.8-0.9
        }

        // Weekly variation (Weekdays higher for B2B/Service inquiries?)
        // Actually, emergencies happen on weekends too. Let's assume slight dip on weekends.
        if (dayOfWeek === 0 || dayOfWeek === 6) {
            seasonality *= 0.85;
        }

        // Random daily fluctuation
        const fluctuation = 0.9 + (Math.random() * 0.2); // +/- 10%

        // Base values for a reasonably busy local HVAC business in SWFL
        const baseUsers = 150;

        const users = Math.round(baseUsers * seasonality * fluctuation);
        const newUsers = Math.round(users * (0.6 + Math.random() * 0.2)); // 60-80% new
        const sessions = Math.round(users * (1.1 + Math.random() * 0.2)); // 1.1-1.3 sessions per user
        const engagementRate = 0.55 + (Math.random() * 0.1); // 55-65%
        const eventsCount = Math.round(sessions * (2 + Math.random() * 1.5)); // 2-3.5 events per session
        const conversions = Math.round(sessions * (0.03 + Math.random() * 0.04)); // 3-7% conversion rate
        const revenue = conversions * (150 + Math.random() * 350); // Average ticket value

        return {
            date: format(day, 'yyyy-MM-dd'),
            users,
            newUsers,
            sessions,
            engagementRate,
            eventsCount,
            conversions,
            revenue: parseFloat(revenue.toFixed(2)),
        };
    });
};
