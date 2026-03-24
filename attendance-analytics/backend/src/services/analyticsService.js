const ss = require('simple-statistics');

class AnalyticsService {
  static processDashboard(data, role, empId) {
    // RBAC Filtering
    const filtered = role === 'Admin' ? data : data.filter(d => d.employeeId === empId);
    
    // 1. Summary Stats
    const summary = {
      total: filtered.length,
      present: filtered.filter(d => d.status === 'Present').length,
      leave: filtered.filter(d => d.status === 'Leave').length,
      absent: filtered.filter(d => d.status === 'Absent').length,
      rate: filtered.length ? ((filtered.filter(d => d.status === 'Present').length / filtered.length) * 100).toFixed(1) : 0
    };

    // 2. Trend Analysis (Fixed to include 'present')
    const trends = filtered.reduce((acc, curr) => {
      if (!acc[curr.date]) acc[curr.date] = { date: curr.date, present: 0, leave: 0, absent: 0 };
      if (curr.status === 'Present') acc[curr.date].present++;
      if (curr.status === 'Leave') acc[curr.date].leave++;
      if (curr.status === 'Absent') acc[curr.date].absent++;
      return acc;
    }, {});

    // 3. AI Anomaly Detection
    const insights = [];
    const leaveValues = Object.values(trends).map(t => t.leave + t.absent);
    if (leaveValues.length > 5) {
      const mean = ss.mean(leaveValues);
      const sd = ss.standardDeviation(leaveValues);
      Object.keys(trends).forEach(date => {
        if ((trends[date].leave + trends[date].absent) > mean + (1.5 * sd)) {
          insights.push({ type: 'danger', message: `AI Alert: Unusual spike in absenteeism on ${date}` });
        }
      });
    }

    // ... (previous summary and trends logic) ...

    // 5. Department Analysis (New)
    const deptData = filtered.reduce((acc, curr) => {
        if (!acc[curr.department]) {
            acc[curr.department] = { name: curr.department, present: 0, absent: 0, leave: 0 };
        }
        const status = curr.status.toLowerCase();
        if (acc[curr.department][status] !== undefined) {
            acc[curr.department][status]++;
        }
        return acc;
    }, {});

    // 4. Pending Requests for Admin
    const pendingRequests = filtered.filter(r => r.status === 'Pending');

    return { 
      summary, 
      dailyTrends: Object.values(trends).sort((a,b) => new Date(a.date) - new Date(b.date)), 
      insights, 
      pendingRequests,
      departmentStats: Object.values(deptData)
    };
  }
}

module.exports = AnalyticsService;