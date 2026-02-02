import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import Calendar from './pages/Calendar';
import TeamVisibility from './pages/TeamVisibility';
import Analytics from './pages/Analytics';
import EmployeeManagement from './pages/EmployeeManagement';
import LeaveTypes from './pages/LeaveTypes';

function App() {
  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f8fafc' }}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/calendar" element={<Calendar />} />
          <Route path="/team-visibility" element={<TeamVisibility />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/employees" element={<EmployeeManagement />} />
          <Route path="/leave-types" element={<LeaveTypes />} />


        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;
