import { useState, useEffect } from 'react';
import axios from 'axios';
import { Tooltip } from 'react-tooltip';

const Employees = () => {
  const [employees, setEmployees] = useState([]);
  const [allRawData, setAllRawData] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // States for the Right-Side Panel
  const [selectedEmp, setSelectedEmp] = useState(null);
  const [empHistory, setEmpHistory] = useState([]);
  const [aiInsight, setAiInsight] = useState("");

  useEffect(() => {
    axios.get('http://localhost:5000/api/dashboard-stats')
      .then(response => {
        const rawData = response.data.rawData;
        setAllRawData(rawData); 
        
        const empMap = {};
        rawData.forEach(record => {
          if (!empMap[record.employeeId]) {
            empMap[record.employeeId] = {
              id: record.employeeId,
              name: record.name,
              department: record.department,
              present: 0,
              absent: 0,
              leave: 0
            };
          }
          if (record.status === 'Present') empMap[record.employeeId].present++;
          if (record.status === 'Absent') empMap[record.employeeId].absent++;
          if (record.status === 'Leave') empMap[record.employeeId].leave++;
        });
        
        setEmployees(Object.values(empMap));
        setLoading(false);
      })
      .catch(error => {
        console.error("Error fetching data:", error);
        setLoading(false);
      });
  }, []);

  const generateEmployeeInsight = (history) => {
    const leaves = history.filter(h => h.status === 'Leave');
    const absences = history.filter(h => h.status === 'Absent');
    
    if (absences.length > 0) {
      return { type: 'danger', icon: '⚠️', text: "High risk: Unplanned absences detected. Check in for support." };
    }
    if (leaves.length === 0) {
      return { type: 'success', icon: '🌟', text: "Perfect attendance streak. Highly engaged!" };
    }
    
    const weekendAdjacentLeaves = leaves.filter(l => {
      const day = new Date(l.date).getDay();
      return day === 1 || day === 5;
    });

    if (weekendAdjacentLeaves.length >= leaves.length / 2 && leaves.length > 0) {
      return { type: 'warning', icon: '💡', text: "Pattern: High tendency to take leaves around the weekend (Fridays/Mondays)." };
    }

    return { type: 'info', icon: '📊', text: "Standard attendance pattern with planned leaves." };
  };

  const handleRowClick = (emp) => {
    setSelectedEmp(emp);
    
    const history = allRawData
      .filter(record => record.employeeId === emp.id)
      .sort((a, b) => new Date(b.date) - new Date(a.date));
      
    setEmpHistory(history);
    setAiInsight(generateEmployeeInsight(history));
  };

  if (loading) return <div className="text-center mt-5"><div className="spinner-border text-primary"></div></div>;

  return (
    <div className="container-fluid py-4">
      <h2 className="mb-4 fw-bold text-dark">Employee Directory & Leave Usage</h2>
      
      <Tooltip id="fast-tooltip" className="shadow-lg z-3" style={{ backgroundColor: '#212529', color: '#fff', fontWeight: 'bold' }} />

      <div className="row g-4">
        {/* FIX: Removed the style={{ transition: "..." }} to prevent the layout jump */}
        <div className={selectedEmp ? "col-lg-8" : "col-lg-12"}>
          <div className="card shadow border-0">
            <div className="card-body p-0">
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead className="">
                    <tr>
                      <th style={{ backgroundColor: 'rgb(129, 140, 248)', color: '#f8fafc' }}>Emp ID</th>
                      <th style={{ backgroundColor: 'rgb(129, 140, 248)', color: '#f8fafc' }}>Name</th>
                      <th style={{ backgroundColor: 'rgb(129, 140, 248)', color: '#f8fafc' }}>Department</th>
                      <th style={{ backgroundColor: 'rgb(129, 140, 248)', color: '#f8fafc' }} className="text-center">Present</th>
                      <th style={{ backgroundColor: 'rgb(129, 140, 248)', color: '#f8fafc' }} className="text-center">Absences</th>
                      <th style={{ backgroundColor: 'rgb(129, 140, 248)', color: '#f8fafc' }} className="text-center">Leaves</th>
                    </tr>
                  </thead>
                  <tbody>
                    {employees.map(emp => (
                      <tr 
                        key={emp.id} 
                        onClick={() => handleRowClick(emp)}
                        style={{ cursor: "pointer" }}
                        className={selectedEmp?.id === emp.id ? "table-active" : ""}
                        data-tooltip-id="fast-tooltip"
                        data-tooltip-content="Click to view history and AI analysis"
                      >
                        <td className="px-4 text-primary" data-tooltip-id="fast-tooltip" data-tooltip-content={`Employee ID: ${emp.id}`}>
                          <strong>{emp.id}</strong>
                        </td>
                        <td className="fw-semibold" data-tooltip-id="fast-tooltip" data-tooltip-content={`Employee Name: ${emp.name}`}>
                          {emp.name}
                        </td>
                        <td data-tooltip-id="fast-tooltip" data-tooltip-content={`Department: ${emp.department}`}>
                          <span className="badge bg-secondary">{emp.department}</span>
                        </td>
                        <td className="text-center text-success fw-bold" data-tooltip-id="fast-tooltip" data-tooltip-content={`${emp.name} has been present for ${emp.present} days`}>
                          {emp.present}
                        </td>
                        <td className="text-center text-danger fw-bold" data-tooltip-id="fast-tooltip" data-tooltip-content={`${emp.name} has ${emp.absent} unplanned absences`}>
                          {emp.absent}
                        </td>
                        <td className="text-center text-warning text-dark fw-bold" data-tooltip-id="fast-tooltip" data-tooltip-content={`${emp.name} has taken ${emp.leave} planned leaves`}>
                          {emp.leave}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: History Panel */}
        {selectedEmp && (
          <div className="col-lg-4">
            <div className="card shadow border-0 h-100 border-top border-primary border-4">
              <div className="card-header bg-white border-0 pt-4 pb-0 d-flex justify-content-between align-items-center">
                <h5 className="mb-0 fw-bold">{selectedEmp.name}</h5>
                <button className="btn-close" onClick={() => setSelectedEmp(null)}></button>
              </div>
              <div className="card-body">
                <p className="text-muted mb-4">{selectedEmp.id} • {selectedEmp.department}</p>
                
                <div className={`alert alert-${aiInsight.type} shadow-sm border-0 mb-4`}>
                  <strong className="d-block mb-1">{aiInsight.icon} AI Leave Pattern</strong>
                  {aiInsight.text}
                </div>

                <h6 className="fw-bold mb-3">Recent Activity</h6>
                <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                  <ul className="list-group list-group-flush">
                    {empHistory.map((record, index) => (
                      <li key={index} className="list-group-item px-0 d-flex justify-content-between align-items-center">
                        <span className="text-secondary">{record.date}</span>
                        <span className={`badge rounded-pill ${
                          record.status === 'Present' ? 'bg-success' : 
                          record.status === 'Absent' ? 'bg-danger' : 'bg-warning text-dark'
                        }`}>
                          {record.status} {record.leaveType ? `(${record.leaveType})` : ''}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Employees;