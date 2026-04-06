import { useState, useEffect } from 'react';
import axios from 'axios';
import {
    LineChart, Line, BarChart, Bar, XAxis, YAxis,
    CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const Dashboard = ({ user }) => {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);

    // AI & ML Feature States
    const [uploadStatus, setUploadStatus] = useState('');
    const [riskData, setRiskData] = useState(null);
    const [leaveRec, setLeaveRec] = useState(null);

    // AI Chat States
    const [aiQuery, setAiQuery] = useState('');
    const [chatHistory, setChatHistory] = useState([
        { role: 'ai', text: 'Hi! Ask me anything about our workforce. My answers are generated based on the uploaded data model.' }
    ]);

    // CRITICAL FIX: Explicitly pass the token to prevent 401 Unauthorized errors
    const authConfig = { headers: { Authorization: `Bearer ${user.token}` } };

    useEffect(() => {
        fetchDashboardData();
    }, []);

    const fetchDashboardData = () => {
        axios.get('http://localhost:5000/api/dashboard-stats', authConfig)
            .then(response => {
                setStats(response.data);
                setLoading(false);
            })
            .catch(error => {
                console.error("Error fetching dashboard data:", error);
                setLoading(false);
            });
    };

    // --- AI FEATURE: UNIVERSAL DATA UPLOAD ---
    const handleFileUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const formData = new FormData();
        formData.append('file', file);

        setUploadStatus('Uploading & Retraining Python AI...');
        try {
            const res = await axios.post('http://localhost:5000/api/upload-dataset', formData, {
                headers: {
                    'Authorization': `Bearer ${user.token}`,
                    'Content-Type': 'multipart/form-data'
                }
            });
            setUploadStatus('✅ ' + res.data.message);
            fetchDashboardData();
        } catch (err) {
            setUploadStatus('❌ Upload failed. Please check file format.');
        }
    };

    // --- AI FEATURE: BURNOUT RISK SCANNER ---
    const checkBurnoutRisk = async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        try {
            const res = await axios.get(`http://localhost:5000/api/ml/risk?empId=${fd.get('empId')}&dept=${fd.get('dept')}`, authConfig);
            setRiskData(res.data);
        } catch (err) {
            setRiskData({ riskLevel: "Error running risk model" });
        }
    };

    // --- AI FEATURE: SMART LEAVE APPROVAL ---
    const getLeaveRecommendation = async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        try {
            const res = await axios.get(`http://localhost:5000/api/ml/leave_approval?empId=${fd.get('empId')}&dept=${fd.get('dept')}&date=${fd.get('date')}`, authConfig);
            setLeaveRec(res.data);
        } catch (err) {
            setLeaveRec({ recommendation: "Error", reason: "AI Engine unavailable" });
        }
    };

    // --- AI FEATURE: DATA GROUNDED CHAT ---
    const handleAskAI = async (e) => {
        e.preventDefault();
        if (!aiQuery.trim()) return;

        const newChat = [...chatHistory, { role: 'user', text: aiQuery }];
        setChatHistory(newChat);
        setAiQuery('');

        try {
            const response = await axios.post('http://localhost:5000/api/ask-ai', { question: aiQuery }, authConfig);
            setChatHistory([...newChat, { role: 'ai', text: response.data.answer }]);
        } catch (error) {
            setChatHistory([...newChat, { role: 'ai', text: "Sorry, I'm having trouble connecting to the AI service." }]);
        }
    };

    const exportCSV = () => {
        if (!stats) return;
        const headers = ["ID,Employee,Department,Date,Status,Leave Type"];
        const rows = stats.rawData.map(r => `${r.employeeId},${r.name},${r.department},${r.date},${r.status},${r.leaveType || 'N/A'}`);
        const blob = new Blob([headers.concat(rows).join('\n')], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'HR_Attendance_Report.csv';
        a.click();
    };

    const exportPDF = () => {
        if (!stats) return;
        const doc = new jsPDF();
        doc.text("HR Attendance & Leave Report", 14, 15);
        const tableData = stats.rawData.map(r => [r.employeeId, r.name, r.department, r.date, r.status]);
        autoTable(doc, {
            head: [['Emp ID', 'Name', 'Department', 'Date', 'Status']],
            body: tableData,
            startY: 20
        });
        doc.save('HR_Attendance_Report.pdf');
    };

    if (loading) return <div className="text-center mt-5"><div className="spinner-border text-primary"></div></div>;
    if (!stats) return <div className="alert alert-danger m-4">Failed to load analytics data.</div>;

    const StatCard = ({ title, value, colorClass }) => (
        <div className="col-md-3">
            <div className={`card h-100 border-0 border-start border-4 shadow-sm p-3 ${colorClass}`}>
                <div className="small fw-bold text-uppercase text-muted mb-1">{title}</div>
                <div className="h3 fw-bold mb-0">{value}</div>
            </div>
        </div>
    );

    return (
        <div className="container-fluid py-4 px-4">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h3 className="fw-bold text-slate-800 mb-0">
                        {user.role === 'Admin' ? "Organization Overview" : "My Performance"}
                    </h3>
                    <p className="text-muted small">Powered by Python Machine Learning</p>
                </div>
                <div className="d-flex gap-2">
                    <button onClick={exportCSV} className="btn btn-white border shadow-sm px-3">📊 CSV</button>
                    <button onClick={exportPDF} className="btn btn-indigo text-white shadow-sm px-3" style={{ backgroundColor: '#6366f1' }}>📄 Report</button>
                </div>
            </div>

            {/* --- NEW SECTION: AI CONTROL CENTER --- */}
            <div className="row g-4 mb-4">
                <div className="col-md-4">
                    <div className="card border-0 shadow-sm p-4 h-100">
                        <h6 className="fw-bold mb-3 text-indigo">📁 1. Train AI Engine</h6>
                        <p className="text-muted small mb-2">Select a CSV, SQL, or JSON file to retrain the AI model.</p>
                        <input type="file" accept=".csv, .json, .sql, .xlsx" className="form-control mb-2" onChange={handleFileUpload} />
                        {uploadStatus && <div className="small fw-bold text-success mt-2">{uploadStatus}</div>}
                    </div>
                </div>
                <div className="col-md-4">
                    <div className="card border-0 shadow-sm p-4 h-100" style={{ backgroundColor: '#fff5f5' }}>
                        <h6 className="fw-bold text-danger mb-3">🚨 2. Burnout & Flight Risk Scan</h6>
                        <form onSubmit={checkBurnoutRisk} className="d-flex gap-2 mb-2">
                            <input name="empId" placeholder="EMP ID" className="form-control form-control-sm" required />
                            <input name="dept" placeholder="Dept" className="form-control form-control-sm" required />
                            <button className="btn btn-sm btn-danger px-3">Scan</button>
                        </form>
                        {riskData && (
                            <div className="alert alert-danger py-2 m-0 mt-2 small fw-bold">
                                Risk Level: {riskData.riskLevel}
                            </div>
                        )}
                    </div>
                </div>
                <div className="col-md-4">
                    <div className="card border-0 shadow-sm p-4 h-100" style={{ backgroundColor: '#f0fdf4' }}>
                        <h6 className="fw-bold text-success mb-3">📅 3. Smart Leave Approval</h6>
                        <form onSubmit={getLeaveRecommendation} className="row g-2 mb-2">
                            <div className="col-4"><input name="empId" placeholder="EMP ID" className="form-control form-control-sm" required /></div>
                            <div className="col-4"><input name="dept" placeholder="Dept" className="form-control form-control-sm" required /></div>
                            <div className="col-4"><input type="date" name="date" className="form-control form-control-sm" required /></div>
                            <div className="col-12"><button className="btn btn-sm btn-success w-100">Evaluate Request</button></div>
                        </form>
                        {leaveRec && (
                            <div className={`alert py-2 m-0 mt-2 small fw-bold ${leaveRec.recommendation === 'Approve' ? 'alert-success' : 'alert-warning'}`}>
                                AI Decision: {leaveRec.recommendation} ({leaveRec.reason})
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Existing Stat Cards */}
            {/* Existing Stat Cards - FIXED WITH OPTIONAL CHAINING */}
            <div className="row g-4 mb-4">
                <StatCard title="Attendance Rate" value={`${stats?.summary?.rate || 0}%`} colorClass="border-primary" />
                <StatCard title="Total Present" value={stats?.summary?.present || 0} colorClass="border-success" />
                <StatCard title="Approved Leave" value={stats?.summary?.leave || 0} colorClass="border-warning" />
                <StatCard title="Unplanned Absent" value={stats?.summary?.absent || 0} colorClass="border-danger" />
            </div>

            {/* Data-Grounded Chat Agent */}
            <div className="row mb-4 g-4">
                <div className="col-md-12">
                    <div className="card border-0 shadow-sm h-100 overflow-hidden">
                        <div className="card-header bg-white py-3 border-bottom d-flex align-items-center">
                            <span className="me-2 text-indigo">🤖</span>
                            <span className="fw-bold">Interactive HR Assistant</span>
                        </div>
                        <div className="card-body bg-slate-50 p-0 chat-container" style={{ height: '220px', overflowY: 'auto', backgroundColor: '#fcfcfc' }}>
                            {chatHistory.map((msg, i) => (
                                <div key={i} className={`p-3 m-3 rounded-4 ${msg.role === 'user' ? 'bg-indigo text-white ms-auto shadow-sm' : 'bg-white border shadow-sm'}`}
                                    style={{ width: 'fit-content', maxWidth: '75%', backgroundColor: msg.role === 'user' ? '#6366f1' : '#fff' }}>
                                    <span dangerouslySetInnerHTML={{ __html: msg.text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') }} />
                                </div>
                            ))}
                        </div>
                        <div className="card-footer bg-white border-0 p-3">
                            <form onSubmit={handleAskAI} className="input-group">
                                <input type="text" className="form-control border-slate-200" placeholder="Ask about trends, leave approvals, or strategies..." value={aiQuery} onChange={(e) => setAiQuery(e.target.value)} />
                                <button className="btn text-white px-4" type="submit" style={{ backgroundColor: '#6366f1' }}>Ask AI</button>
                            </form>
                        </div>
                    </div>
                </div>
            </div>

            {/* ORIGINAL CHARTS RESTORED EXACTLY AS THEY WERE */}
            <div className="row g-4 mt-2">
                <div className="col-12">
                    <div className="card shadow-sm border-0 p-4">
                        <div className="d-flex justify-content-between align-items-center mb-4">
                            <div>
                                <h5 className="fw-bold text-slate-800 mb-1">Workforce Activity Trends</h5>
                                <p className="text-muted small mb-0">Daily visualization of presence and leave patterns</p>
                            </div>
                            <div className="d-flex gap-3 small fw-semibold">
                                <span style={{ color: '#6366f1' }}>● Present</span>
                                <span style={{ color: '#f59e0b' }}>-- Leave</span>
                            </div>
                        </div>

                        <div style={{ width: '100%', height: '400px' }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={stats.dailyTrends} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={true} stroke="#f1f5f9" />
                                    <XAxis
                                        dataKey="date"
                                        axisLine={{ stroke: '#94a3b8', strokeWidth: 1 }}
                                        tick={{ fill: '#64748b', fontSize: 11 }}
                                        label={{ value: 'Timeline (Days)', position: 'insideBottom', offset: -10, fill: '#64748b', fontWeight: 'bold', fontSize: 13 }}
                                    />
                                    <YAxis
                                        axisLine={{ stroke: '#94a3b8', strokeWidth: 1 }}
                                        tick={{ fill: '#64748b', fontSize: 11 }}
                                        label={{ value: 'Employee Count', angle: -90, position: 'insideLeft', fill: '#64748b', fontWeight: 'bold', fontSize: 13 }}
                                    />
                                    <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }} />
                                    <Line type="linear" dataKey="present" stroke="#6366f1" strokeWidth={3} dot={{ r: 5, fill: '#6366f1', strokeWidth: 2, stroke: '#fff' }} />
                                    <Line type="linear" dataKey="leave" stroke="#f59e0b" strokeWidth={2} strokeDasharray="5 5" dot={{ r: 3, fill: '#f59e0b' }} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </div>
            </div>

            <div className="row g-4 mt-2 mb-5">
                <div className="col-12">
                    <div className="card shadow-sm border-0 p-4">
                        <h5 className="fw-bold text-slate-800 mb-4">Departmental Performance Analysis</h5>
                        <div style={{ width: '100%', height: '350px' }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={stats.departmentStats} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                                    <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                                    <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '8px', border: 'none' }} />
                                    <Bar dataKey="present" fill="#6366f1" radius={[6, 6, 0, 0]} barSize={40} />
                                    <Bar dataKey="absent" fill="#fca5a5" radius={[6, 6, 0, 0]} barSize={40} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;