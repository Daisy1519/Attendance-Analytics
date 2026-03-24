import { useState, useEffect } from 'react';
import axios from 'axios';

const LeaveRequests = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchRequests = () => {
    axios.get('http://localhost:5000/api/dashboard-stats')
      .then(response => {
        if (response.data.pendingRequests) setRequests(response.data.pendingRequests);
        setLoading(false);
      }).catch(() => setLoading(false));
  };

  useEffect(() => { fetchRequests(); }, []);

  const handleAction = async (id, action) => {
    const newStatus = action === 'Approve' ? 'Leave' : 'Rejected'; 
    try {
      await axios.put('http://localhost:5000/api/update-leave-status', { id, newStatus });
      fetchRequests();
    } catch { alert("Failed to update status."); }
  };

  if (loading) return <div className="text-center mt-5"><div className="spinner-border text-primary"></div></div>;

  return (
    <div className="container-fluid py-4">
      <h2 className="mb-4 fw-bold text-dark">Pending Leave Requests</h2>
      {requests.length === 0 ? (
        <div className="alert alert-success border-0">🎉 All caught up!</div>
      ) : (
        <div className="card shadow border-0">
          <div className="card-body p-0">
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-leave-request">
  <tr>
    <th 
      style={{ backgroundColor: 'rgb(129, 140, 248)', color: '#f8fafc'}} 
      className=""
    >
      Date
    </th>
    <th style={{ backgroundColor: 'rgb(129, 140, 248)', color: '#f8fafc' }}>
      Employee
    </th>
    <th style={{ backgroundColor: 'rgb(129, 140, 248)', color: '#f8fafc' }}>
      Type
    </th>
    <th style={{ backgroundColor: 'rgb(129, 140, 248)', color: '#f8fafc' }}>
      Reason
    </th>
    <th style={{ backgroundColor: 'rgb(129, 140, 248)', color: '#f8fafc' }}>
      Applied By
    </th> 
    <th 
      style={{ backgroundColor: 'rgb(129, 140, 248)', color: '#f8fafc' }} 
      className="text-center px-4"
    >
      Actions
    </th>
  </tr>
</thead>
                <tbody>
                  {requests.map(req => {
                    const isSelf = req.appliedBy === req.name || !req.appliedBy;
                    let badgeColor, textColor;
                    switch (req.leaveType) {
                      case 'Sick': badgeColor = 'rgba(239, 68, 68, 0.12)'; textColor = '#fb7185'; break;
                      case 'Casual': badgeColor = 'rgba(245, 158, 11, 0.12)'; textColor = '#fbbf24'; break;
                      case 'Vacation': badgeColor = 'rgba(16, 185, 129, 0.12)'; textColor = '#34d399'; break;
                      default: badgeColor = 'rgba(148, 163, 184, 0.12)'; textColor = '#94a3b8';
                    }

                    return (
                      <tr key={req.id}>
                        <td className="px-4 fw-bold text-secondary small">{req.date}</td>
                        <td>
                          <span className="fw-bold">{req.name}</span><br/>
                          <small className="text-muted">{req.employeeId} • {req.department}</small>
                        </td>
                        <td>
                          <span className="badge border-0" style={{ backgroundColor: badgeColor, color: textColor, padding: '6px 12px', borderRadius: '6px', fontSize: '0.75rem' }}>
                            {req.leaveType}
                          </span>
                        </td>
                        <td className="text-truncate" style={{ maxWidth: '200px' }}>{req.reason}</td>
                        <td>
                          <span className="badge border-0" style={{ backgroundColor: isSelf ? 'rgba(129, 140, 248, 0.15)' : 'rgba(20, 184, 166, 0.15)', color: isSelf ? '#5261eb' : '#0d9488', padding: '5px 12px', borderRadius: '6px' }}>
                            {isSelf ? 'Self' : 'Admin'}
                          </span>
                        </td>
                        <td className="text-center px-4">
                          <button className="btn btn-sm btn-success me-2 fw-bold px-3" onClick={() => handleAction(req.id, 'Approve')}>✓ Approve</button>
                          <button className="btn btn-sm btn-outline-danger fw-bold px-3" onClick={() => handleAction(req.id, 'Reject')}>✕ Reject</button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LeaveRequests;