
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import Reports from './pages/Reports';
import Advertising from './pages/Advertising';
import OnboardingModal from './components/OnboardingModal';
import { DataProvider } from './context/DataContext';
import './index.css';

function App() {
  return (
    <DataProvider>
      <Router>
        <div style={{ display: 'flex', minHeight: '100vh', width: '100%' }}>
          <Sidebar />
          <main style={{ flex: 1, display: 'flex', flexDirection: 'column', overflowY: 'auto', background: 'var(--bg-primary)' }}>
            <Routes>
              {/* Home in GA4 is separate from Reports, but here Dashboard is our main entry */}
              <Route path="/" element={<Dashboard />} />
              <Route path="/reports" element={<Reports />} />
<Route path="/advertising" element={<Advertising />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          <OnboardingModal />
        </div>
      </Router>
    </DataProvider>
  );
}

export default App;
