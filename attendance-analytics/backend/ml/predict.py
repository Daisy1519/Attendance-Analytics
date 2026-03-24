import sys
import pickle
import os
import json
from datetime import datetime, timedelta

# Get the directory where this script lives
base_path = os.path.dirname(__file__)

def run_prediction():
    try:
        # 1. Load assets (Must match the 4 features: emp, dept, day, month)
        model = pickle.load(open(os.path.join(base_path, 'hr_model.pkl'), 'rb'))
        le_emp = pickle.load(open(os.path.join(base_path, 'emp_encoder.pkl'), 'rb'))
        le_dept = pickle.load(open(os.path.join(base_path, 'dept_encoder.pkl'), 'rb'))
        le_status = pickle.load(open(os.path.join(base_path, 'status_encoder.pkl'), 'rb'))

        # 2. Capture arguments
        emp_id = sys.argv[1]    # "EMP001"
        dept_name = sys.argv[2] # "Engineering"
        # mode: "single" or "forecast"
        mode = sys.argv[3] if len(sys.argv) > 3 else "single"

        # 3. Numeric Transformation
        emp_c = le_emp.transform([emp_id])[0]
        dept_c = le_dept.transform([dept_name])[0]
        
        if mode == "forecast":
            # --- NEW: 90-DAY FORECAST LOGIC ---
            forecast_results = []
            start_date = datetime.now()

            for i in range(90):
                current_date = start_date + timedelta(days=i)
                # Feature set: [emp_n, dept_n, day_of_week, month]
                features = [[emp_c, dept_c, current_date.weekday(), current_date.month]]
                pred_code = model.predict(features)[0]
                status = le_status.inverse_transform([pred_code])[0]
                
                forecast_results.append({
                    "date": current_date.strftime("%Y-%m-%d"),
                    "status": status
                })
            
            # Print as JSON string so Node.js can easily parse it
            print(json.dumps(forecast_results))

        else:
            # --- SINGLE PREDICTION (TODAY) ---
            today = datetime.now()
            features = [[emp_c, dept_c, today.weekday(), today.month]]
            pred_code = model.predict(features)[0]
            print(le_status.inverse_transform([pred_code])[0])

    except Exception as e:
        # Return a structured error for the backend to handle
        error_msg = {"error": str(e), "fallback": "Present"}
        print(json.dumps(error_msg) if mode == "forecast" else "Present")

if __name__ == "__main__":
    run_prediction()