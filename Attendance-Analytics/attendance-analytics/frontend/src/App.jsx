import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Dashboard from './components/Dashboard';
import Sidebar from './components/Sidebar';
import Employees from './components/Employees';
import ExportCenter from './components/ExportCenter';
import ApplyLeave from './components/ApplyLeave';
import LeaveRequests from './components/LeaveRequests';
import Login from './components/Login';
import axios from 'axios';
import './App.css';

function App() {
  const [user, setUser] = useState(null);
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    // Check local storage on initial load
    const savedUser = localStorage.getItem('hrms_user');
    if (savedUser) {
      try {
        const userData = JSON.parse(savedUser);
        setUser(userData);
        // Set the default header for all future requests
        axios.defaults.headers.common['Authorization'] = `Bearer ${userData.token}`;
      } catch (e) {
        localStorage.removeItem('hrms_user');
      }
    }
    // Mark initialization as complete so child components can safely fetch
    setIsInitializing(false);
  }, []);

  const handleLogin = (userData) => {
    localStorage.setItem('hrms_user', JSON.stringify(userData));
    axios.defaults.headers.common['Authorization'] = `Bearer ${userData.token}`;
    setUser(userData);
  };

  const handleLogout = () => {
    localStorage.removeItem('hrms_user');
    delete axios.defaults.headers.common['Authorization'];
    setUser(null);
  };

  if (isInitializing) {
    return <div className="d-flex justify-content-center align-items-center vh-100"><div className="spinner-border text-primary"></div></div>;
  }

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <Router>
      <div className="d-flex bg-light min-vh-100">
        <Sidebar user={user} onLogout={handleLogout} />
        <main className="flex-grow-1 overflow-auto">
          <Routes>
            <Route path="/" element={<Dashboard user={user} />} />
            <Route path="/apply-leave" element={<ApplyLeave user={user} />} />
            <Route path="/employees" element={user.role === 'Admin' ? <Employees user={user} /> : <Navigate to="/" />} />
            <Route path="/leave-requests" element={user.role === 'Admin' ? <LeaveRequests user={user} /> : <Navigate to="/" />} />
            <Route path="/export" element={user.role === 'Admin' ? <ExportCenter user={user} /> : <Navigate to="/" />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;