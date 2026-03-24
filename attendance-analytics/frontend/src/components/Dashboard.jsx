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

    // --- NEW STATES FOR DYNAMIC UPLOAD & PREDICTION ---
    const [uploadStatus, setUploadStatus] = useState('');
    const [predictionResult, setPredictionResult] = useState(null);
    const [predictLoading, setPredictLoading] = useState(false);

    // AI Chat States
    const [aiQuery, setAiQuery] = useState('');
    const [chatHistory, setChatHistory] = useState([
        { role: 'ai', text: 'Hi! I am your HR Analytics AI. Ask me about departments, attendance rates, or absences.' }
    ]);
    const [isAiTyping, setIsAiTyping] = useState(false);

    useEffect(() => {
        fetchDashboardData();
    }, []);

    const fetchDashboardData = () => {
        axios.get('http://localhost:5000/api/dashboard-stats')
            .then(response => {
                setStats(response.data);
                setLoading(false);
            })
            .catch(error => {
                console.error("Error fetching dashboard data:", error);
                setLoading(false);
            });
    };

    // --- NEW HANDLER: FILE UPLOAD (CSV/SQL/JSON) ---
    const handleFileUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const formData = new FormData();
        formData.append('file', file);

        setUploadStatus('Uploading and Retraining AI...');
        try {
            await axios.post('http://localhost:5000/api/upload-dataset', formData);
            setUploadStatus('✅ Success! Model Retrained.');
            fetchDashboardData(); // Refresh charts with new data
        } catch (err) {
            setUploadStatus('❌ Upload failed. Please check file format.');
        }
    };

    // --- NEW HANDLER: MANUAL PREDICTION ---
    const handleManualPredict = async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const empId = formData.get('empId');
        const dept = formData.get('dept');

        setPredictLoading(true);
        try {
            const res = await axios.get(`http://localhost:5000/api/predict?empId=${empId}&dept=${dept}`);
            setPredictionResult(res.data.predictedStatus);
        } catch (err) {
            setPredictionResult("Error fetching prediction");
        } finally {
            setPredictLoading(false);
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

    const handleAskAI = async (e) => {
        e.preventDefault();
        if (!aiQuery.trim()) return;

        const newChat = [...chatHistory, { role: 'user', text: aiQuery }];
        setChatHistory(newChat);
        setAiQuery('');
        setIsAiTyping(true);

        try {
            const response = await axios.post('http://localhost:5000/api/ask-ai', { question: aiQuery });
            setChatHistory([...newChat, { role: 'ai', text: response.data.answer }]);
        } catch (error) {
            setChatHistory([...newChat, { role: 'ai', text: "Sorry, I'm having trouble connecting to the AI service." }]);
        } finally {
            setIsAiTyping(false);
        }
    };

    if (loading) return <div className="text-center mt-5"><div className="spinner-border text-primary"></div></div>;
    if (!stats) return <div className="alert alert-danger">Failed to load analytics data.</div>;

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
                    <p className="text-muted small">Real-time attendance analytics and insights</p>
                </div>
                <div className="d-flex gap-2">
                    <button onClick={exportCSV} className="btn btn-white border shadow-sm px-3">📊 CSV</button>
                    <button onClick={exportPDF} className="btn btn-indigo text-white shadow-sm px-3" style={{backgroundColor: '#6366f1'}}>📄 Report</button>
                </div>
            </div>

            {/* --- NEW SECTION: DATA & PREDICTION CENTER --- */}
            <div className="row g-4 mb-4">
                <div className="col-md-6">
                    <div className="card border-0 shadow-sm p-4 h-100">
                        <h6 className="fw-bold mb-3">📁 Upload Training Dataset</h6>
                        <p className="text-muted small">Select a CSV, SQL, or JSON file to retrain the AI model.</p>
                        <input 
                            type="file" 
                            accept=".csv, .json, .sql" 
                            className="form-control mb-2" 
                            onChange={handleFileUpload}
                        />
                        {uploadStatus && <div className="small fw-bold text-indigo mt-2">{uploadStatus}</div>}
                    </div>
                </div>
                <div className="col-md-6">
                    <div className="card border-0 shadow-sm p-4 h-100">
                        <h6 className="fw-bold mb-3">🔮 Quick Prediction</h6>
                        <form onSubmit={handleManualPredict} className="row g-2">
                            <div className="col-6">
                                <input name="empId" className="form-control form-control-sm" placeholder="Employee ID (e.g. EMP001)" required />
                            </div>
                            <div className="col-6">
                                <input name="dept" className="form-control form-control-sm" placeholder="Department" required />
                            </div>
                            <div className="col-12">
                                <button type="submit" className="btn btn-sm text-white w-100" style={{backgroundColor: '#6366f1'}} disabled={predictLoading}>
                                    {predictLoading ? 'Processing...' : 'Run Forecast'}
                                </button>
                            </div>
                        </form>
                        {predictionResult && (
                            <div className="mt-3 p-2 bg-light rounded text-center small">
                                Prediction: <span className="fw-bold text-indigo">{predictionResult}</span>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Existing Stat Cards */}
            <div className="row g-4 mb-4">
                <StatCard title="Attendance Rate" value={`${stats.summary.rate}%`} colorClass="border-primary" />
                <StatCard title="Total Present" value={stats.summary.present} colorClass="border-success" />
                <StatCard title="Approved Leave" value={stats.summary.leave} colorClass="border-warning" />
                <StatCard title="Unplanned Absent" value={stats.summary.absent} colorClass="border-danger" />
            </div>

            <div className="row mb-4 g-4">
                <div className="col-md-4">
                    <div className="card h-100 bg-white border-0 shadow-sm">
                        <div className="card-header bg-transparent border-0 pt-4 px-4 fw-bold">🧠 AI Smart Insights</div>
                        <div className="card-body px-4">
                            {stats.insights?.map((ins, i) => (
                                <div key={i} className={`p-3 mb-3 rounded-3 small border-start border-3 shadow-sm bg-light`} 
                                     style={{borderLeftColor: ins.type === 'danger' ? '#ef4444' : '#6366f1'}}>
                                    {ins.message}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
                
                <div className="col-md-8">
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
                                <input type="text" className="form-control border-slate-200" placeholder="Ask about trends..." value={aiQuery} onChange={(e) => setAiQuery(e.target.value)} />
                                <button className="btn text-white px-4" type="submit" style={{backgroundColor: '#6366f1'}}>Ask AI</button>
                            </form>
                        </div>
                    </div>
                </div>
            </div>

            {/* Charts Section */}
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
                                        tick={{fill: '#64748b', fontSize: 11}}
                                        label={{ value: 'Timeline (Days)', position: 'insideBottom', offset: -10, fill: '#64748b', fontWeight: 'bold', fontSize: 13 }}
                                    />
                                    <YAxis 
                                        axisLine={{ stroke: '#94a3b8', strokeWidth: 1 }} 
                                        tick={{fill: '#64748b', fontSize: 11}} 
                                        label={{ value: 'Employee Count', angle: -90, position: 'insideLeft', fill: '#64748b', fontWeight: 'bold', fontSize: 13 }}
                                    />
                                    <Tooltip contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)'}} />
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
                                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                                    <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                                    <Tooltip cursor={{fill: '#f8fafc'}} contentStyle={{borderRadius: '8px', border: 'none'}} />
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