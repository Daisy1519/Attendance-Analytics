import pandas as pd
import pickle
import os
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import LabelEncoder

def train_model():
    if not os.path.exists('./data/mockData.json'):
        print("❌ Error: mockData.json not found!")
        return

    df = pd.read_json('./data/mockData.json')

    # Encoders for String to Numeric conversion
    le_emp = LabelEncoder()
    df['emp_n'] = le_emp.fit_transform(df['employeeId'])

    le_dept = LabelEncoder()
    df['dept_n'] = le_dept.fit_transform(df['department'])

    le_status = LabelEncoder()
    df['status_n'] = le_status.fit_transform(df['status'])

    # Train Random Forest
    X = df[['emp_n', 'dept_n']]
    y = df['status_n']
    model = RandomForestClassifier(n_estimators=100).fit(X, y)

    # Save all assets to /ml folder
    os.makedirs('./ml', exist_ok=True)
    pickle.dump(model, open('./ml/hr_model.pkl', 'wb'))
    pickle.dump(le_emp, open('./ml/emp_encoder.pkl', 'wb'))
    pickle.dump(le_dept, open('./ml/dept_encoder.pkl', 'wb'))
    pickle.dump(le_status, open('./ml/status_encoder.pkl', 'wb'))

    print("✅ Pickle Model Tuned & Saved!")

if __name__ == "__main__":
    train_model()