import { useState, useEffect } from 'react';
import axios from 'axios';

const ApplyLeave = ({ user }) => {
  const [formData, setFormData] = useState({
    employeeId: user?.employeeId || '',
    name: user?.name || '',
    department: user?.department || 'Engineering',
    date: '',
    leaveType: 'Sick',
    reason: ''
  });
  
  const [statusMsg, setStatusMsg] = useState(null);
  const [myLeaves, setMyLeaves] = useState([]); 
  
  // State to hold our unique list of employees for the dropdowns
  const [employeeList, setEmployeeList] = useState([]);

    useEffect(() => {
        fetchMyLeaves();
    }, [user]);

  const fetchMyLeaves = async () => {
    try {
      // 1. JWT Middleware handles identification, no need for ?employeeId= query
      const response = await axios.get(`http://localhost:5000/api/dashboard-stats`);
      
      // 2. Access the data from 'rawData' key provided by the new Service
      const allData = response.data.rawData || [];
      
      // 3. Build Employee List for Admin dropdowns
      if (user?.role === 'Admin') {
        const empMap = {};
        allData.forEach(record => {
          if (record.employeeId && record.employeeId !== 'ADMIN') {
            empMap[record.employeeId] = {
              id: record.employeeId,
              name: record.name,
              department: record.department
            };
          }
        });
        setEmployeeList(Object.values(empMap));
      }

      // 4. Filter for Right-Side History Cards
      // If Employee: Backend already filtered allData to only their records
      // If Admin: This shows all system leave activity
      const leaveRecords = allData.filter(
        record => record.status === 'Pending' || record.status === 'Leave' || record.status === 'Rejected'
      );
      
      leaveRecords.sort((a, b) => new Date(b.date) - new Date(a.date));
      setMyLeaves(leaveRecords);
    } catch (error) {
      console.error("Failed to fetch leave history:", error);
    }
  };
  // Handler: When Admin selects an ID from the dropdown
  const handleIdSelection = (e) => {
    const selectedId = e.target.value;
    const emp = employeeList.find(e => e.id === selectedId);
    
    if (emp) {
      // Auto-fill Name and Department
      setFormData(prev => ({ ...prev, employeeId: emp.id, name: emp.name, department: emp.department }));
    } else {
      // If they clear the dropdown, clear the form
      setFormData(prev => ({ ...prev, employeeId: '', name: '', department: 'Engineering' }));
    }
  };

  // Handler: When Admin selects a Name from the dropdown
  const handleNameSelection = (e) => {
    const selectedName = e.target.value;
    const emp = employeeList.find(e => e.name === selectedName);
    
    if (emp) {
      // Auto-fill ID and Department
      setFormData(prev => ({ ...prev, employeeId: emp.id, name: emp.name, department: emp.department }));
    } else {
      // If they clear the dropdown, clear the form
      setFormData(prev => ({ ...prev, employeeId: '', name: '', department: 'Engineering' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = { 
        ...formData, 
        appliedBy: user.name 
      };

      await axios.post('http://localhost:5000/api/apply-leave', payload);
      setStatusMsg({ type: 'success', text: 'Leave request submitted successfully!' });
      
      // Keep the selected user, just clear the date and reason so Admin can add multiple
      setFormData({ ...formData, date: '', reason: '' }); 
      fetchMyLeaves(); 
      setTimeout(() => setStatusMsg(null), 4000);
    } catch (error) {
      setStatusMsg({ type: 'danger', text: 'Failed to submit request. Please check all fields.' });
    }
  };

  const getStatusConfig = (status) => {
    switch(status) {
      case 'Pending': return { color: 'warning', text: 'Pending Approval', border: 'border-warning' };
      case 'Leave': return { color: 'success', text: 'Approved', border: 'border-success' }; 
      case 'Rejected': return { color: 'danger', text: 'Rejected', border: 'border-danger' };
      default: return { color: 'secondary', text: status, border: 'border-secondary' };
    }
  };

  // Fields should be locked if an employee is logged in, OR if an Admin has selected someone
  const lockDept = user?.role === 'Employee' || (user?.role === 'Admin' && formData.employeeId !== '');

  return (
    <div className="container-fluid py-4">
      <div className="d-flex justify-content-between align-items-end mb-4">
        <div>
          <h2 className="fw-bold text-dark mb-0">Leave Management</h2>
          <p className="text-muted mb-0">Apply for time off and track your request statuses.</p>
        </div>
      </div>
      
      <div className="row g-4">
        {/* LEFT COLUMN: The Application Form */}
        <div className="col-lg-7">
          <div className="card shadow-sm border-0">
            <div className="card-header bg-white border-bottom pt-4 pb-3">
              <h5 className="mb-0 fw-bold text-primary">📝 Submit New Request</h5>
            </div>
            <div className="card-body p-4 bg-light">
              
              {statusMsg && (
                <div className={`alert alert-${statusMsg.type} shadow-sm border-0 d-flex align-items-center`}>
                  <span className="me-2">{statusMsg.type === 'success' ? '✅' : '⚠️'}</span>
                  {statusMsg.text}
                </div>
              )}

              <form onSubmit={handleSubmit}>
                <div className="row mb-4">
                  <div className="col-md-6">
                    <label className="fw-bold mb-2 text-secondary small text-uppercase">Employee ID</label>
                    {user?.role === 'Admin' ? (
                      <select 
                        className="form-select bg-white shadow-sm cursor-pointer border-primary" 
                        required 
                        value={formData.employeeId} 
                        onChange={handleIdSelection}
                      >
                        <option value="">-- Select ID --</option>
                        {employeeList.map(emp => (
                          <option key={emp.id} value={emp.id}>{emp.id}</option>
                        ))}
                      </select>
                    ) : (
                      <input 
                        type="text" 
                        className="form-control bg-light text-muted shadow-sm" 
                        required 
                        readOnly 
                        value={formData.employeeId} 
                      />
                    )}
                  </div>
                  
                  <div className="col-md-6">
                    <label className="fw-bold mb-2 text-secondary small text-uppercase">Full Name</label>
                    {user?.role === 'Admin' ? (
                      <select 
                        className="form-select bg-white shadow-sm cursor-pointer border-primary" 
                        required 
                        value={formData.name} 
                        onChange={handleNameSelection}
                      >
                        <option value="">-- Select Name --</option>
                        {employeeList.map(emp => (
                          <option key={`name-${emp.id}`} value={emp.name}>{emp.name}</option>
                        ))}
                      </select>
                    ) : (
                      <input 
                        type="text" 
                        className="form-control bg-light text-muted shadow-sm" 
                        required 
                        readOnly 
                        value={formData.name} 
                      />
                    )}
                  </div>
                </div>

                <div className="row mb-4">
                  <div className="col-md-6">
                    <label className="fw-bold mb-2 text-secondary small text-uppercase">Department</label>
                    <select 
                      className={`form-select shadow-sm ${lockDept ? 'bg-light text-muted' : 'bg-white'}`}
                      disabled={lockDept}
                      value={formData.department} 
                      onChange={(e) => setFormData({...formData, department: e.target.value})}
                    >
                      <option value="Engineering">Engineering</option>
                      <option value="Sales">Sales</option>
                      <option value="HR">HR</option>
                      <option value="Marketing">Marketing</option>
                    </select>
                  </div>
                  <div className="col-md-6">
                    <label className="fw-bold mb-2 text-secondary small text-uppercase">Leave Type</label>
                    <select 
                      className="form-select bg-white shadow-sm cursor-pointer" 
                      value={formData.leaveType} 
                      onChange={(e) => setFormData({...formData, leaveType: e.target.value})}
                    >
                      <option value="Sick">Sick Leave</option>
                      <option value="Casual">Casual Leave</option>
                      <option value="Vacation">Vacation</option>
                    </select>
                  </div>
                </div>

                <div className="mb-4">
                  <label className="fw-bold mb-2 text-secondary small text-uppercase">Date of Leave</label>
                  <input 
                    type="date" 
                    className="form-control bg-white shadow-sm cursor-pointer" 
                    required 
                    value={formData.date} 
                    onChange={(e) => setFormData({...formData, date: e.target.value})} 
                  />
                </div>

                <div className="mb-4">
                  <label className="fw-bold mb-2 text-secondary small text-uppercase">Reason Details</label>
                  <textarea 
                    className="form-control bg-white shadow-sm" 
                    rows="3" 
                    required 
                    placeholder="Briefly explain the reason for your leave..."
                    value={formData.reason} 
                    onChange={(e) => setFormData({...formData, reason: e.target.value})}
                  ></textarea>
                </div>

                <button type="submit" className="btn btn-primary w-100 fw-bold py-3 shadow-sm mt-2" disabled={!formData.employeeId || !formData.date}>
                  Submit Request
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Leave History Cards */}
        <div className="col-lg-5">
          <div className="card shadow-sm border-0 h-100">
             <div className="card-header bg-white border-bottom pt-4 pb-3">
              <h5 className="mb-0 fw-bold text-dark">📋 My Recent Requests</h5>
            </div>
            <div className="card-body bg-light" style={{ maxHeight: '600px', overflowY: 'auto' }}>
              
              {myLeaves.length === 0 ? (
                <div className="text-center text-muted py-5">
                  <span className="fs-1 d-block mb-3">📂</span>
                  You have no past or pending leave requests.
                </div>
              ) : (
                myLeaves.map((leave, index) => {
                  const config = getStatusConfig(leave.status);
                  const isSelf = leave.appliedBy === user.name || !leave.appliedBy;
                  
                  return (
                    <div key={index} className={`card border-0 shadow-sm mb-3 border-start ${config.border} border-4`}>
                      <div className="card-body">
                        <div className="d-flex justify-content-between align-items-center mb-2">
                          <h6 className="fw-bold mb-0 text-dark">{new Date(leave.date).toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}</h6>
                          <span className={`badge bg-${config.color} text-${config.color === 'warning' ? 'dark' : 'white'} px-3 py-2 rounded-pill`}>
                            {config.text}
                          </span>
                        </div>
                        <div className="d-flex justify-content-between align-items-end mt-3">
                          <div>
                            <span className="badge bg-light text-secondary border me-2">{leave.leaveType}</span>
                            <small className="text-muted d-block mt-2 text-truncate" style={{ maxWidth: '250px' }} title={leave.reason}>
                              "{leave.reason}"
                            </small>
                            <small className="d-block mt-2 fw-semibold text-primary">
                              <span className="text-muted fw-normal">Requested by: </span>
                              {isSelf ? "You" : leave.appliedBy}
                            </small>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}

            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default ApplyLeave;