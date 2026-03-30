import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Announcements from './pages/Announcements';
import Contributions from './pages/Contributions';
import Attendance from './pages/Attendance';
import Midweek from './pages/Midweek';
import Members from './pages/Members';
import Staff from './pages/Staff';
import Accounts from './pages/Accounts';
import Login from './pages/Login';

function App() {
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/announcements" element={<Announcements />} />
          <Route path="/contributions" element={<Contributions />} />
          <Route path="/accounts" element={<Accounts />} />
          <Route path="/midweek" element={<Midweek />} />
          <Route path="/attendance" element={<Attendance />} />
          <Route path="/members" element={<Members />} />
          <Route path="/staff" element={<Staff />} />
          <Route path="/login" element={<Login />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </Router>
  );
}

export default App;
