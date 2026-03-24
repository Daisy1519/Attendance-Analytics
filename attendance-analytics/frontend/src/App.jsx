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

function App() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    // 1. Look for the saved user in the browser's permanent storage
    const savedUser = localStorage.getItem('hrms_user');
    
    if (savedUser) {
      try {
        const userData = JSON.parse(savedUser);
        setUser(userData);
        
        // 2. CRITICAL: Re-attach the token to Axios immediately
        // Without this, switching tabs or refreshing makes Axios "forget" the token
        if (userData.token) {
          axios.defaults.headers.common['Authorization'] = `Bearer ${userData.token}`;
        }
      } catch (e) {
        console.error("Session corrupted, clearing...");
        localStorage.removeItem('hrms_user');
      }
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('hrms_user');
    setUser(null);
  };

  // If not logged in, force them to the Login screen
  if (!user) {
    return <Login onLogin={setUser} />;
  }

  return (
    <Router>
      <div className="d-flex bg-light min-vh-100">
        <Sidebar user={user} onLogout={handleLogout} />
        <main className="flex-grow-1 overflow-auto">
          <Routes>
            {/* Pass the logged-in user down to components that need it */}
            <Route path="/" element={<Dashboard user={user} />} />
            <Route path="/apply-leave" element={<ApplyLeave user={user} />} />
            
            {/* Protect Admin Routes - If an employee tries to type the URL manually, redirect them to dashboard */}
            <Route path="/employees" element={user.role === 'Admin' ? <Employees /> : <Navigate to="/" />} />
            <Route path="/leave-requests" element={user.role === 'Admin' ? <LeaveRequests /> : <Navigate to="/" />} />
            <Route path="/export" element={user.role === 'Admin' ? <ExportCenter /> : <Navigate to="/" />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;