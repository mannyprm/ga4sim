
# Hvac Analytics Dashboard Simulation

A simulated Google Analytics 4 (GA4) dashboard for an HVAC & Plumbing company in Southwest Florida.
It provides simulated historical data for the past 18 months, reflecting seasonal trends typical for the region.

## Features

- **Simulated Data**: 18 months of realistic data generation.
- **Seasonality**:
  - High traffic in Summer (May-Sept) due to AC demand.
  - Winter spikes (Dec-Jan) for heating.
  - Shoulder seasons with lower traffic.
- **Scorecards**: Key metrics (Users, New Users, Engagement Time, Revenue).
- **Charts**:
  - User Trend over time.
  - City Breakdown (Fort Myers, Cape Coral, Lehigh Acres, Naples).
  - Revenue & Conversion trends.
- **Onboarding Modal**: Introduction screen for students.
- **No Login**: Direct access.

## Tech Stack

- **Framework**: React + Vite + TypeScript
- **Styling**: Vanilla CSS Modules (Glassmorphism, Dark Mode)
- **Charts**: Recharts
- **Date Handling**: date-fns

## How to Run

1.  Install dependencies:
    ```bash
    npm install
    ```
2.  Start the development server:
    ```bash
    npm run dev
    ```
3.  Open [http://localhost:5173](http://localhost:5173) in your browser.

## Customization

You can adjust seasonality logic in `src/utils/generateData.ts`.
