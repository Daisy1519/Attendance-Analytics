import sys
import pickle
import os
import json
import pandas as pd
from datetime import datetime, timedelta

base_path = os.path.dirname(__file__)

def load_assets():
    model = pickle.load(open(os.path.join(base_path, 'hr_model.pkl'), 'rb'))
    risk_model = pickle.load(open(os.path.join(base_path, 'risk_model.pkl'), 'rb'))
    le_emp = pickle.load(open(os.path.join(base_path, 'emp_encoder.pkl'), 'rb'))
    le_dept = pickle.load(open(os.path.join(base_path, 'dept_encoder.pkl'), 'rb'))
    le_status = pickle.load(open(os.path.join(base_path, 'status_encoder.pkl'), 'rb'))
    return model, risk_model, le_emp, le_dept, le_status

def run_prediction():
    try:
        model, risk_model, le_emp, le_dept, le_status = load_assets()
        
        mode = sys.argv[1] # "forecast", "risk", "leave_approval"
        
        if mode == "forecast":
            emp_id = sys.argv[2]
            dept_name = sys.argv[3]
            emp_c = le_emp.transform([emp_id])[0]
            dept_c = le_dept.transform([dept_name])[0]
            
            forecast_results = []
            start_date = datetime.now()
            for i in range(30):
                current_date = start_date + timedelta(days=i)
                is_weekend = 1 if current_date.weekday() >= 5 else 0
                features = [[emp_c, dept_c, current_date.weekday(), current_date.month, is_weekend]]
                pred_code = model.predict(features)[0]
                status = le_status.inverse_transform([pred_code])[0]
                forecast_results.append({"date": current_date.strftime("%Y-%m-%d"), "status": status})
            print(json.dumps(forecast_results))

        elif mode == "risk":
            # Check if employee is flagged for burnout
            emp_id = sys.argv[2]
            dept_name = sys.argv[3]
            emp_c = le_emp.transform([emp_id])[0]
            dept_c = le_dept.transform([dept_name])[0]
            today = datetime.now()
            is_weekend = 1 if today.weekday() >= 5 else 0
            
            anomaly = risk_model.predict([[emp_c, dept_c, today.weekday(), today.month, is_weekend]])[0]
            risk_level = "High (Burnout Risk)" if anomaly == -1 else "Normal"
            print(json.dumps({"empId": emp_id, "riskLevel": risk_level}))

        elif mode == "leave_approval":
            # Smart logic: Should we approve leave based on department availability?
            emp_id = sys.argv[2]
            dept_name = sys.argv[3]
            leave_date = datetime.strptime(sys.argv[4], "%Y-%m-%d")
            
            # Predict how many people in this dept will be absent on that day
            dept_c = le_dept.transform([dept_name])[0]
            is_weekend = 1 if leave_date.weekday() >= 5 else 0
            
            total_absent_pred = 0
            for e in range(len(le_emp.classes_)):
                features = [[e, dept_c, leave_date.weekday(), leave_date.month, is_weekend]]
                if le_status.inverse_transform([model.predict(features)[0]])[0] in ['Absent', 'Leave']:
                    total_absent_pred += 1
                    
            recommendation = "Reject" if total_absent_pred > 3 else "Approve"
            reason = f"Predicted {total_absent_pred} employees absent in {dept_name} on {leave_date.strftime('%b %d')}."
            
            print(json.dumps({"recommendation": recommendation, "reason": reason}))

    except Exception as e:
        print(json.dumps({"error": str(e)}))

if __name__ == "__main__":
    run_prediction()