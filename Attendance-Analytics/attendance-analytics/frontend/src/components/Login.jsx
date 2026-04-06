import { useState } from 'react';
import axios from 'axios';

const Login = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async (e) => {
  try {
    const res = await axios.post('http://localhost:5000/api/login', { email, password });
    
    // Save token to Axios memory for current session
    axios.defaults.headers.common['Authorization'] = `Bearer ${res.data.token}`;
    
    // Save to LocalStorage for persistence (tab switching/refreshing)
    localStorage.setItem('hrms_user', JSON.stringify(res.data));
    
    onLogin(res.data);
  } catch (err) {
    setError("Login failed");
  }
};

  // Professional SVG Icons
  const EyeIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
      <circle cx="12" cy="12" r="3"></circle>
    </svg>
  );

  const EyeOffIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
      <line x1="1" y1="1" x2="23" y2="23"></line>
    </svg>
  );

  return (
    <div className="d-flex justify-content-center align-items-center vh-100 bg-light">
      <div className="card shadow-lg border-0" style={{ width: '400px' }}>
        <div className="card-body p-5">
          <h3 className="text-center fw-bold mb-4">🚀 HRMS Login</h3>
          
          {error && <div className="alert alert-danger py-2 shadow-sm">{error}</div>}
          
          <form onSubmit={handleLogin}>
            <div className="mb-3">
              <label className="form-label fw-bold text-secondary">Email</label>
              <input type="email" className="form-control bg-light" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            
            <div className="mb-4">
              <label className="form-label fw-bold text-secondary">Password</label>
              <div className="input-group">
                <input 
                  type={showPassword ? "text" : "password"} 
                  className="form-control bg-light" 
                  value={password} 
                  onChange={(e) => setPassword(e.target.value)} 
                  required 
                />
                <button 
                  className="btn btn-outline-secondary bg-light" 
                  type="button" 
                  onClick={() => setShowPassword(!showPassword)}
                  title={showPassword ? "Hide Password" : "Show Password"}
                  style={{ borderLeft: 'none' }}
                >
                  {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                </button>
              </div>
            </div>
            
            <button type="submit" className="btn btn-primary w-100 fw-bold py-2 shadow-sm">Login</button>
          </form>

          <hr className="my-4" />
          <div className="text-muted small bg-light p-3 rounded border">
            <strong className="d-block mb-1 text-dark">Test Accounts:</strong>
            <span className="d-block">Admin: admin@hrms.com / admin123</span>
            <span className="d-block">Employee: employee@hrms.com / emp123</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;