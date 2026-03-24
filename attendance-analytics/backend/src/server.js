const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { exec } = require('child_process');
const csv = require('csvtojson'); // You'll need to run: npm install csvtojson

// Import controllers
const { getStats, applyLeave, updateLeaveStatus, askAI } = require('./controllers/statsController');
const MLService = require('./services/mlService');

const app = express();
const PORT = 5000;
const SECRET_KEY = "HR_ANALYTICS_SUPER_SECRET_KEY";

app.use(cors());
app.use(express.json());

// --- FILE UPLOAD CONFIGURATION ---
const upload = multer({ dest: 'uploads/' });

// Ensure data directory exists
const dataDir = path.join(__dirname, '../data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir);

// --- AUTH MIDDLEWARE ---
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

// 2. Upload Dataset & Auto-Retrain (Protected)
// This handles CSV, SQL(exported as JSON), or JSON files
app.post('/api/upload-dataset', auth, upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });

  const tempPath = req.file.path;
  const targetPath = path.join(__dirname, '../data/mockData.json');

  try {
    let finalData;
    if (req.file.originalname.endsWith('.csv')) {
      // Convert CSV to JSON to keep the Python script compatible
      finalData = await csv().fromFile(tempPath);
      fs.writeFileSync(targetPath, JSON.stringify(finalData, null, 2));
    } else {
      // If JSON or other, just move it
      fs.copyFileSync(tempPath, targetPath);
    }
    fs.unlinkSync(tempPath); // Clean up temp file

    // Trigger Python Training Script
    exec('python ./ml/train_model.py', (error, stdout, stderr) => {
      if (error) return res.status(500).json({ error: "Retraining failed", details: stderr });
      res.json({ message: "Model retrained successfully!", log: stdout });
    });
  } catch (err) {
    res.status(500).json({ error: "File processing error", details: err.message });
  }
});

// 3. Quick Manual Prediction (Protected)
app.get('/api/predict', auth, async (req, res) => {
  const { empId, dept } = req.query;
  if (!empId || !dept) return res.status(400).json({ error: "Missing parameters" });

  try {
    // Bridges to Python predict.py
    const prediction = await MLService.getPrediction(dept, empId);
    res.json({ predictedStatus: prediction });
  } catch (error) {
    res.status(500).json({ error: "ML Engine error" });
  }
});

// 4. Standard Dashboard Analytics
app.get('/api/dashboard-stats', auth, getStats);

// 5. Leave Management
app.post('/api/apply-leave', auth, applyLeave);
app.put('/api/update-leave-status', auth, updateLeaveStatus);

// 6. Gemini AI Assistant
app.post('/api/ask-ai', auth, askAI);

app.listen(PORT, () => console.log(`Professional BE running on ${PORT}`));