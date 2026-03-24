import pandas as pd
import pickle
import os
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import LabelEncoder
import datetime

def train_model():
    # 1. Flexible Data Loading (JSON or CSV)
    json_path = './data/mockData.json'
    
    if not os.path.exists(json_path):
        print(f"❌ Error: {json_path} not found!")
        return

    df = pd.read_json(json_path)

    # 2. Feature Engineering: Convert Date to Numeric features for Forecasting
    # This allows the model to learn patterns based on the day of the week
    if 'date' in df.columns:
        df['date'] = pd.to_datetime(df['date'])
        df['day_of_week'] = df['date'].dt.dayofweek
        df['month'] = df['date'].dt.month
    else:
        # Fallback if date is missing
        df['day_of_week'] = 0
        df['month'] = 0

    # 3. Dynamic Encoding
    # We fit the encoders on the current dataset to ensure all new Departments/IDs are captured
    le_emp = LabelEncoder()
    df['emp_n'] = le_emp.fit_transform(df['employeeId'])

    le_dept = LabelEncoder()
    df['dept_n'] = le_dept.fit_transform(df['department'])

    le_status = LabelEncoder()
    df['status_n'] = le_status.fit_transform(df['status'])

    # 4. Training with Time Features
    # Adding day_of_week and month allows for 2-3 month future predictions
    X = df[['emp_n', 'dept_n', 'day_of_week', 'month']]
    y = df['status_n']
    
    model = RandomForestClassifier(n_estimators=100, random_state=42)
    model.fit(X, y)

    # 5. Save all assets to /ml folder
    os.makedirs('./ml', exist_ok=True)
    
    assets = {
        'hr_model.pkl': model,
        'emp_encoder.pkl': le_emp,
        'dept_encoder.pkl': le_dept,
        'status_encoder.pkl': le_status
    }

    for fileName, obj in assets.items():
        with open(os.path.join('./ml', fileName), 'wb') as f:
            pickle.dump(obj, f)

    print(f"✅ Model Retrained with {len(df)} records and {len(le_dept.classes_)} departments!")

if __name__ == "__main__":
    train_model()