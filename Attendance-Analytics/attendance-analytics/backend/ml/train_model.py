import pandas as pd
import pickle
import os
import argparse
import sqlite3
from sklearn.ensemble import RandomForestClassifier, IsolationForest
from sklearn.preprocessing import LabelEncoder
import warnings
warnings.filterwarnings('ignore')

def train_model(file_path):
    print(f"Loading data from {file_path}...", flush=True)
    
    # 1. Universal File Loader (Errors will now crash loudly so we can fix them!)
    ext = os.path.splitext(file_path)[1].lower()
    
    if ext == '.csv':
        df = pd.read_csv(file_path)
    elif ext in ['.xls', '.xlsx']:
        df = pd.read_excel(file_path)
    elif ext == '.json':
        df = pd.read_json(file_path)
    elif ext == '.sql':
        # Ignore strange text encodings from Windows
        with open(file_path, 'r', encoding='utf-8', errors='ignore') as f:
            sql_script = f.read()
            
        conn = sqlite3.connect(':memory:')
        conn.executescript(sql_script)
        
        cursor = conn.execute("SELECT name FROM sqlite_master WHERE type='table';")
        tables = cursor.fetchall()
        
        if not tables:
            raise ValueError("No tables found in the uploaded SQL file.")
            
        table_name = tables[0][0]
        df = pd.read_sql_query(f"SELECT * FROM {table_name}", conn)
        conn.close()
    else:
        raise ValueError(f"Unsupported file format: {ext}")

    # Standardize column names (lowercase)
    df.columns = [c.lower() for c in df.columns]
    col_map = {'employeeid': 'employeeId', 'dept': 'department', 'leavetype': 'leaveType'}
    df.rename(columns=col_map, inplace=True)

    # 2. Advanced Feature Engineering
    if 'date' in df.columns:
        df['date'] = pd.to_datetime(df['date'])
        df['day_of_week'] = df['date'].dt.dayofweek
        df['month'] = df['date'].dt.month
        df['is_weekend'] = df['day_of_week'].apply(lambda x: 1 if x >= 5 else 0)
        df['date'] = df['date'].dt.strftime('%Y-%m-%d')
    else:
        df['day_of_week'], df['month'], df['is_weekend'] = 0, 0, 0

    # 3. CRITICAL: Safely overwrite mockData.json using absolute paths
    data_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'data')
    os.makedirs(data_dir, exist_ok=True)
    df.to_json(os.path.join(data_dir, 'mockData.json'), orient='records')

    # 4. Dynamic Encoding
    le_emp = LabelEncoder()
    df['emp_n'] = le_emp.fit_transform(df['employeeId'].astype(str))

    le_dept = LabelEncoder()
    df['dept_n'] = le_dept.fit_transform(df['department'].astype(str))

    le_status = LabelEncoder()
    df['status_n'] = le_status.fit_transform(df['status'].astype(str))

    # 5. Train Models
    X_forecast = df[['emp_n', 'dept_n', 'day_of_week', 'month', 'is_weekend']]
    y_forecast = df['status_n']
    
    rf_model = RandomForestClassifier(n_estimators=100, max_depth=10, random_state=42)
    rf_model.fit(X_forecast, y_forecast)

    risk_model = IsolationForest(contamination=0.05, random_state=42)
    risk_model.fit(X_forecast)

    # Save ML Assets
    ml_dir = os.path.dirname(__file__)
    os.makedirs(ml_dir, exist_ok=True)
    df.to_pickle(os.path.join(ml_dir, 'master_data.pkl'))

    assets = {
        'hr_model.pkl': rf_model,
        'risk_model.pkl': risk_model,
        'emp_encoder.pkl': le_emp,
        'dept_encoder.pkl': le_dept,
        'status_encoder.pkl': le_status
    }

    for fileName, obj in assets.items():
        with open(os.path.join(ml_dir, fileName), 'wb') as f:
            pickle.dump(obj, f)

    print(f"Models Retrained Successfully!", flush=True)
    print(f"Processed {len(df)} records across {len(le_dept.classes_)} departments.", flush=True)

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument('--file', type=str, required=True)
    args = parser.parse_args()
    train_model(args.file)