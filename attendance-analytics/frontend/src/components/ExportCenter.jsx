import { useState, useEffect } from 'react';
import axios from 'axios';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const ExportCenter = () => {
  const [rawData, setRawData] = useState([]);
  const [loading, setLoading] = useState(true);

  // User Interactive Filter States
  const [deptFilter, setDeptFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [exportFormat, setExportFormat] = useState('pdf');

  useEffect(() => {
    axios.get('http://localhost:5000/api/dashboard-stats')
      .then(response => {
        setRawData(response.data.rawData);
        setLoading(false);
      })
      .catch(error => {
        console.error("Error fetching data:", error);
        setLoading(false);
      });
  }, []);

  // Dynamically filter data based on user selections
  const filteredData = rawData.filter(record => {
    const matchDept = deptFilter === 'All' || record.department === deptFilter;
    const matchStatus = statusFilter === 'All' || record.status === statusFilter;
    return matchDept && matchStatus;
  });

  // Extract unique departments for the dropdown
  const uniqueDepartments = ['All', ...new Set(rawData.map(item => item.department))];

  const handleExport = () => {
    if (filteredData.length === 0) return alert("No data to export!");

    if (exportFormat === 'csv') {
      const headers = ["ID,Employee Name,Department,Date,Status,Leave Type"];
      const rows = filteredData.map(r => `${r.employeeId},${r.name},${r.department},${r.date},${r.status},${r.leaveType || 'N/A'}`);
      const blob = new Blob([headers.concat(rows).join('\n')], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `HR_Report_${deptFilter}_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
    } else {
      const doc = new jsPDF();
      doc.text(`HR Attendance Report - ${deptFilter} Department`, 14, 15);
      doc.setFontSize(10);
      doc.setTextColor(100);
      doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 22);
      
      const tableData = filteredData.map(r => [r.employeeId, r.name, r.department, r.date, r.status, r.leaveType || '-']);
      
      autoTable(doc, { 
        head: [['Emp ID', 'Name', 'Department', 'Date', 'Status', 'Leave Details']], 
        body: tableData, 
        startY: 28,
        theme: 'grid',
        headStyles: { fillColor: [33, 37, 41] } // Dark header to match our UI
      });
      
      doc.save(`HR_Report_${deptFilter}.pdf`);
    }
  };

  if (loading) return <div className="text-center mt-5"><div className="spinner-border text-primary"></div></div>;

  return (
    <div className="container-fluid py-4">
      <h2 className="mb-4 fw-bold text-dark">Data Export Center</h2>
      
      <div className="row g-4">
        {/* LEFT COLUMN: Report Builder Controls */}
        <div className="col-lg-7">
          <div className="card shadow border-0 h-100">
            <div className="card-header bg-dark text-white border-0 pt-3 pb-3">
              <h5 className="mb-0">⚙️ Report Configuration</h5>
            </div>
            <div className="card-body bg-light">
              
              <div className="mb-4">
                <label className="fw-bold mb-2">Filter by Department</label>
                <select 
                  className="form-select shadow-sm" 
                  value={deptFilter} 
                  onChange={(e) => setDeptFilter(e.target.value)}
                >
                  {uniqueDepartments.map(dept => (
                    <option key={dept} value={dept}>{dept}</option>
                  ))}
                </select>
              </div>

              <div className="mb-4">
                <label className="fw-bold mb-2">Filter by Status</label>
                <select 
                  className="form-select shadow-sm" 
                  value={statusFilter} 
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="All">All Statuses</option>
                  <option value="Present">Present Only</option>
                  <option value="Leave">On Leave Only</option>
                  <option value="Absent">Unplanned Absences Only</option>
                </select>
              </div>

              <div className="mb-4">
                <label className="fw-bold mb-2">Select Export Format</label>
                <div className="d-flex gap-3">
                  <div className="form-check border p-3 rounded bg-white flex-fill shadow-sm cursor-pointer" onClick={() => setExportFormat('pdf')}>
                    <input className="form-check-input" type="radio" name="exportFormat" checked={exportFormat === 'pdf'} readOnly />
                    <label className="form-check-label fw-bold ms-2">📄 PDF Document</label>
                    <small className="d-block text-muted ms-4">Best for printing & sharing</small>
                  </div>
                  <div className="form-check border p-3 rounded bg-white flex-fill shadow-sm cursor-pointer" onClick={() => setExportFormat('csv')}>
                    <input className="form-check-input" type="radio" name="exportFormat" checked={exportFormat === 'csv'} readOnly />
                    <label className="form-check-label fw-bold ms-2">📊 CSV Spreadsheet</label>
                    <small className="d-block text-muted ms-4">Best for Excel & data analysis</small>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Live Preview & Action */}
        <div className="col-lg-5">
          <div className="card shadow border-0 h-100 border-top border-success border-4">
             <div className="card-header bg-white border-0 pt-4 pb-0">
              <h5 className="mb-0 fw-bold">Live Preview</h5>
            </div>
            <div className="card-body d-flex flex-column justify-content-center text-center">
              
              <div className="mb-4">
                <h1 className={`display-1 fw-bold ${filteredData.length === 0 ? 'text-danger' : 'text-success'}`}>
                  {filteredData.length}
                </h1>
                <p className="text-muted fs-5">Records match your criteria</p>
              </div>

              {filteredData.length === 0 ? (
                <div className="alert alert-warning border-0 shadow-sm">
                  ⚠️ No data matches these filters. Please adjust your criteria.
                </div>
              ) : (
                <button 
                  className={`btn btn-lg ${exportFormat === 'pdf' ? 'btn-danger' : 'btn-success'} shadow fw-bold w-100 py-3`}
                  onClick={handleExport}
                >
                  {exportFormat === 'pdf' ? '📥 Download PDF Report' : '📥 Download CSV Report'}
                </button>
              )}

            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExportCenter;