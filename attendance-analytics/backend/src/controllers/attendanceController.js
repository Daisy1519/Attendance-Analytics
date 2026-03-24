const MLService = require('../services/mlService');
const AIService = require('../services/aiService');
const fs = require('fs');

exports.askAI = async (req, res) => {
    try {
        const { question } = req.body;
        
        // 1. Extract context (e.g., "Status of EMP001")
        const empIdMatch = question.match(/EMP\d+/i);
        const targetId = empIdMatch ? empIdMatch[0].toUpperCase() : "EMP001";

        // 2. Fetch the "Truth" from our tuned Pickle Model
        const rawData = JSON.parse(fs.readFileSync('./data/mockData.json', 'utf-8'));
        const employee = rawData.find(e => e.employeeId === targetId) || rawData[0];
        
        const prediction = await MLService.getPrediction(employee.department, targetId);

        // 3. Let Gemini format the final answer based on the Pickle result
        const answer = await AIService.generateResponse(question, prediction, targetId);

        res.json({ answer });
    } catch (error) {
        res.status(500).json({ error: "AI Assistant Error" });
    }
};