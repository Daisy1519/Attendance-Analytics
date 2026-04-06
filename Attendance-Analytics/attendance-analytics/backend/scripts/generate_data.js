const fs = require('fs');
const path = require('path');

const departments = ['Engineering', 'Sales', 'HR', 'Marketing', 'Product'];
const names = ['Alice Smith', 'Bob Jones', 'Charlie Brown', 'Daisy Miller', 'Ethan Hunt', 'Fiona Glen', 'George Costanza'];

const generateSyntheticData = (rowCount) => {
  const data = [];
  const dir = './data';
  if (!fs.existsSync(dir)) fs.mkdirSync(dir);

  for (let i = 0; i < rowCount; i++) {
    const empNum = (i % 20) + 1; // 20 Unique Employees
    const empId = `EMP${empNum.toString().padStart(3, '0')}`;
    const name = names[empNum % names.length];
    const dept = departments[empNum % departments.length];
    
    // Logic: Give EMP001 a 95% attendance rate so they are the "Highest"
    const isTopPerformer = empId === 'EMP001';
    const rand = Math.random();
    let status = 'Present';
    if (!isTopPerformer && rand > 0.7) status = 'Absent'; // Others have lower rates
    if (isTopPerformer && rand > 0.95) status = 'Absent';

    data.push({
      id: 101 + i,
      employeeId: empId,
      name: name,
      department: dept,
      date: "2026-03-22",
      status: status,
      leaveType: status === 'Leave' ? 'Sick' : null
    });
  }
  return data;
};

const mockData = generateSyntheticData(1000);
fs.writeFileSync('./data/mockData.json', JSON.stringify(mockData, null, 2));
console.log("✅ Data Refreshed: data/mockData.json now has Names and EMP IDs.");