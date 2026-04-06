const MLService = require('./mlService');
const { GoogleGenerativeAI } = require("@google/generative-ai");

const genAI = new GoogleGenerativeAI("AIzaSyBVndCNRST223lSn_MfLWswGSlDcOzNKGk");
const model = genAI.getGenerativeModel({ model: "models/gemini-1.5-flash" });

class AISmartService {
    static async generateResponse(question, rawData, summary) {
        try {
            // 1. Identify Intent
            const isStatusQuery = /status|where|is|present|absent/i.test(question);
            const isStrategyQuery = /how|improve|make|increase|strategy|plan/i.test(question);
            const isComparisonQuery = /highest|lowest|best|top|department/i.test(question);

            // 2. Fetch ML Insight for specific entities
            const empMatch = question.match(/EMP\d+/i);
            let mlResult = null;
            if (empMatch) {
                const empId = empMatch[0].toUpperCase();
                const emp = rawData.find(e => e.employeeId === empId);
                if (emp) mlResult = await MLService.getPrediction(emp.department, empId);
            }

            // 3. Adaptive Prompting
            let systemInstruction = "";

            if (isStrategyQuery) {
                systemInstruction = "Role: Senior HR Consultant. Format: Professional executive summary with 3 strategic pillars. Tone: Visionary and structured.";
            } else if (isComparisonQuery) {
                systemInstruction = "Role: Data Analyst. Format: Ranking list or comparison table. Tone: Objective and precise.";
            } else {
                systemInstruction = "Role: Operations Assistant. Format: Direct 1-2 sentence answer. Tone: Concise and factual.";
            }

            const prompt = `
        ${systemInstruction}
        
        CONTEXT DATA:
        - Attendance: ${summary.rate}%
        - Present/Absent/Leave: ${summary.present}/${summary.absent}/${summary.leave}
        - ML Prediction: ${mlResult || "No specific entity target"}
        
        USER QUESTION: ${question}
        
        REQUIREMENT: Do not repeat these instructions. Provide only the professional response.
      `;

            const result = await model.generateContent(prompt);
            return result.response.text();

        } catch (error) {
            console.error("AI Service Error:", error);
            return "I encountered an error processing that request. Please try asking about a specific employee or department.";
        }
    }
}

module.exports = AISmartService;