const fs = require('fs');
const path = require('path');
const AnalyticsService = require('../services/analyticsService'); 
const AISmartService = require('../services/aiService');
const dataPath = path.join(__dirname, '../../data/mockData.json');

// Helper to write data back to JSON
const writeDB = (data) => fs.writeFileSync(dataPath, JSON.stringify(data, null, 2));
const readDB = () => JSON.parse(fs.readFileSync(dataPath));

// 1. GET Dashboard Stats
const getStats = (req, res) => {
  try {
    const rawData = readDB();
    const processedData = AnalyticsService.processDashboard(
      rawData, 
      req.user.role, 
      req.user.employeeId
    );
    res.json({ ...processedData, rawData });
  } catch (error) {
    console.error("Stats Error:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
};

// 2. POST Apply Leave - FIXES "Cannot POST /api/apply-leave"
const applyLeave = (req, res) => {
  try {
    const { employeeId, name, department, date, leaveType, reason, appliedBy } = req.body;
    const currentData = readDB();

    const newRequest = {
        id: Date.now(),
        employeeId, name, department, date, 
        status: "Pending", 
        leaveType, 
        reason: reason || "No reason provided",
        appliedBy: appliedBy || req.user.name 
    };

    currentData.push(newRequest);
    writeDB(currentData);
    res.status(201).json({ message: "Success", data: newRequest });
  } catch (error) {
    res.status(500).json({ error: "Failed to apply leave" });
  }
};

// 3. PUT Update Status - FIXES "Cannot PUT /api/update-leave-status"
const updateLeaveStatus = (req, res) => {
  try {
    const { id, newStatus } = req.body;
    const currentData = readDB();
    const index = currentData.findIndex(r => r.id === id);

    if (index === -1) return res.status(404).json({ error: "Not found" });

    currentData[index].status = newStatus;
    writeDB(currentData);
    res.json({ message: "Status updated successfully" });
  } catch (error) {
    res.status(500).json({ error: "Update failed" });
  }
};

const askAI = async (req, res) => {
    try {
        const { question } = req.body;
        const rawData = readDB();
        
        // Get summary stats to give the AI context
        const stats = AnalyticsService.processDashboard(rawData, req.user.role, req.user.employeeId);

        // Call the LLM with the question + context
        const answer = await AISmartService.generateResponse(question, rawData, stats.summary);

        res.json({ answer });
    } catch (error) {
        res.status(500).json({ error: "AI Processing Error" });
    }
};
// CRITICAL: Export all functions so server.js can see them
module.exports = { 
    getStats, 
    applyLeave, 
    updateLeaveStatus, 
    askAI 
};