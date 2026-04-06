const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { exec } = require('child_process');

// Import controllers
const { getStats, applyLeave, updateLeaveStatus } = require('./controllers/statsController');

const app = express();
const PORT = 5000;
const SECRET_KEY = "HR_ANALYTICS_SUPER_SECRET_KEY";

app.use(cors());
app.use(express.json());

// --- FILE UPLOAD CONFIGURATION ---
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '../data')),
  filename: (req, file, cb) => cb(null, `upload_${Date.now()}${path.extname(file.originalname)}`)
});
const upload = multer({ storage: storage });

const auth = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).send("Denied");
  jwt.verify(token, SECRET_KEY, (err, decoded) => {
    if (err) return res.status(403).send("Invalid");
    req.user = decoded;
    next();
  });
};

// 1. Login
app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  let userPayload = email === 'admin@hrms.com' ? { role: 'Admin', name: 'Admin', employeeId: 'ADMIN' } : null;
  if (userPayload) return res.json({ token: jwt.sign(userPayload, SECRET_KEY, { expiresIn: '2h' }), ...userPayload });
  res.status(401).json({ error: 'Invalid credentials' });
});

// 2. Upload Dataset & Auto-Retrain
app.post('/api/upload-dataset', auth, upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });

  const filePath = req.file.path.replace(/\\/g, '/'); // Fix Windows paths

  // CHANGED 'python' to 'py' HERE
  const command = `py ./ml/train_model.py --file "${filePath}"`;

  console.log(`[ML Training] Running: ${command}`);

  exec(command, (error, stdout, stderr) => {
    if (error) {
      console.error("🚨 PYTHON CRASHED:\n", stderr || error.message);
      return res.status(500).json({ error: "Retraining failed", details: stderr });
    }
    console.log("✅ Training Success:\n", stdout);
    res.json({ message: "AI Models retrained successfully!", log: stdout });
  });
});

// 3. Advanced ML Endpoints (Forecast, Risk, Leave Approval)
app.get('/api/ml/:mode', auth, (req, res) => {
  const { mode } = req.params;
  const { empId, dept, date } = req.query;

  // CHANGED 'python' to 'py' HERE
  let command = `py ./ml/predict.py ${mode} ${empId} "${dept}"`;
  if (mode === 'leave_approval') command += ` "${date}"`;

  console.log(`[ML Engine] Running: ${command}`);

  exec(command, (error, stdout, stderr) => {
    if (error) {
      console.error("🚨 ML Error:\n", stderr || error.message);
      return res.status(500).json({ error: "ML Engine Error", details: stderr });
    }
    try {
      const jsonStart = stdout.search(/[\{\[]/);
      const cleanJson = jsonStart !== -1 ? stdout.substring(jsonStart) : stdout;
      res.json(JSON.parse(cleanJson));
    } catch (e) {
      console.error("🚨 Parse Error:\n", stdout);
      res.status(500).json({ error: "Failed to parse ML response" });
    }
  });
});

// 4. Data-Grounded AI Chat
app.post('/api/ask-ai', auth, (req, res) => {
  const { question } = req.body;
  const safeQuestion = question.replace(/"/g, '\\"');

  // CHANGED 'python' to 'py' HERE
  exec(`py ./ml/chat_agent.py "${safeQuestion}"`, (error, stdout, stderr) => {
    if (error) return res.status(500).json({ answer: "AI Agent is offline. Train the model first." });
    try {
      const jsonStart = stdout.search(/[\{\[]/);
      res.json(JSON.parse(jsonStart !== -1 ? stdout.substring(jsonStart) : stdout));
    } catch (e) {
      res.json({ answer: stdout });
    }
  });
});

app.get('/api/dashboard-stats', auth, getStats);

app.listen(PORT, () => console.log(`Professional Analytics Engine running on ${PORT}`));