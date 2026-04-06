-- Create the HR Attendance Table
CREATE TABLE employee_attendance (
    employeeId VARCHAR(10),
    name VARCHAR(50),
    department VARCHAR(50),
    date DATE,
    status VARCHAR(20),
    leaveType VARCHAR(50)
);

-- Insert Mock Data for Testing
INSERT INTO employee_attendance (employeeId, name, department, date, status, leaveType) VALUES
-- Engineering Team
('EMP001', 'Alice1z Smith', 'Engineering', '2023-10-01', 'Present', ''),
('EMP001', 'Alice1z Smith', 'Engineering', '2023-10-02', 'Present', ''),
('EMP001', 'Alice1z Smith', 'Engineering', '2023-10-03', 'Absent', ''),
('EMP002', 'Bob1z Johnson', 'Engineering', '2023-10-01', 'Present', ''),
('EMP002', 'Bob1z Johnson', 'Engineering', '2023-10-02', 'Leave', 'Sick'),
('EMP002', 'Bob 1zJohnson', 'Engineering', '2023-10-03', 'Leave', 'Sick'),

-- HR Team
('EMP003', 'Charlie1z Brown', 'HR', '2023-10-01', 'Present', ''),
('EMP003', 'Charlie1z Brown', 'HR', '2023-10-02', 'Present', ''),
('EMP003', 'Charlie1z Brown', 'HR', '2023-10-03', 'Present', ''),

-- Sales Team
('EMP004', 'Diana1z Prince', 'Sales', '2023-10-01', 'Leave', 'Casual'),
('EMP004', 'Diana1z Prince', 'Sales', '2023-10-02', 'Present', ''),
('EMP004', 'Diana1z Prince', 'Sales', '2023-10-03', 'Absent', ''),
('EMP005', 'Evan1z Wright', 'Sales', '2023-10-01', 'Present', ''),
('EMP005', 'Evan1z Wright', 'Sales', '2023-10-02', 'Present', ''),
('EMP005', 'Evan1z Wright', 'Sales', '2023-10-03', 'Present', '');