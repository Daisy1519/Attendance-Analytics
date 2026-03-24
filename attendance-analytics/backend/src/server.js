const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
// Import all controller functions
const { getStats, applyLeave, updateLeaveStatus, askAI } = require('./controllers/statsController');

const app = express();
const PORT = 5000;
const SECRET_KEY = "HR_ANALYTICS_SUPER_SECRET_KEY";

app.use(cors());
app.use(express.json());

// Auth Middleware
const auth = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).send("Denied");
  jwt.verify(token, SECRET_KEY, (err, decoded) => {
    if (err) return res.status(403).send("Invalid");
    req.user = decoded;
    next();
  });
};

// --- ROUTES ---

// 1. Login (Public)
app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  let userPayload = null;

  if (email === 'admin@hrms.com' && password === 'admin123') {
    userPayload = { role: 'Admin', name: 'Admin User', employeeId: 'ADMIN' };
  } else if (email === 'employee@hrms.com' && password === 'emp123') {
    userPayload = { role: 'Employee', name: 'Alice Smith', employeeId: 'EMP001', department: 'Engineering' };
  }

  if (userPayload) {
    const token = jwt.sign(userPayload, SECRET_KEY, { expiresIn: '2h' });
    return res.json({ token, ...userPayload });
  }
  res.status(401).json({ error: 'Invalid credentials' });
});

// 2. Dashboard Analytics (Protected)
app.get('/api/dashboard-stats', auth, getStats);

// 3. Apply Leave (Protected) - FIXES THE POST ERROR
app.post('/api/apply-leave', auth, applyLeave);

// 4. Update Leave Status (Protected) - FIXES THE PUT ERROR
app.put('/api/update-leave-status', auth, updateLeaveStatus);

// 5. AI Assistant Chat (Protected) - FIXES THE POST /ask-ai ERROR
app.post('/api/ask-ai', auth, askAI);


app.listen(PORT, () => console.log(`Professional BE running on ${PORT}`));