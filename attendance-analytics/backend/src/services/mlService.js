const { spawn } = require('child_process');
const path = require('path');

class MLService {
  static getPrediction(department, employeeId) {
    return new Promise((resolve, reject) => {
      // Adjusted path to find the ml folder from src/services
      const scriptPath = path.join(__dirname, '../../ml/predict.py');
      
      // Standardizes the call: python ml/predict.py EMP001 Engineering
      const pythonProcess = spawn('python', [scriptPath, employeeId, department]);

      let result = '';
      let error = '';

      pythonProcess.stdout.on('data', (data) => {
        result += data.toString();
      });

      pythonProcess.stderr.on('data', (data) => {
        error += data.toString();
      });

      pythonProcess.on('close', (code) => {
        if (code !== 0) {
          console.error("ML Bridge Error:", error);
          return resolve("Record analysis pending"); // Fallback for AI
        }
        resolve(result.trim()); 
      });
    });
  }
}

module.exports = MLService;