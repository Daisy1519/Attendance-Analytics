const fs = require('fs').promises;
const path = require('path');
const AnalyticsService = require('../services/analyticsService');
const AISmartService = require('../services/aiService');

// ==========================================
// ⚙️ CONFIGURATION: CHOOSE YOUR DATABASE
// Change this to 'json', 'csv', or 'sql'
// ==========================================
const DB_TYPE = 'json';

// File Paths
const jsonPath = path.join(__dirname, '../../data/mockData.json');
const csvPath = path.join(__dirname, '../../data/mockData.csv');
const sqlitePath = path.join(__dirname, '../../data/database.sqlite');

// ==========================================
// 🔌 DATABASE ADAPTERS
// ==========================================

// --- JSON Adapter ---
const jsonAdapter = {
  async read() {
    try {
      const data = await fs.readFile(jsonPath, 'utf-8');
      return JSON.parse(data);
    } catch { return []; }
  },
  async write(data) {
    await fs.writeFile(jsonPath, JSON.stringify(data, null, 2));
  }
};

// --- CSV Adapter ---
const csvAdapter = {
  async read() {
    try {
      const fileData = await fs.readFile(csvPath, 'utf-8');
      const lines = fileData.trim().split('\n');
      if (lines.length < 2) return [];

      const headers = lines[0].split(',');
      return lines.slice(1).map(line => {
        const values = line.split(',');
        const obj = {};
        headers.forEach((h, i) => obj[h.trim()] = values[i] ? values[i].trim() : '');
        if (obj.id) obj.id = Number(obj.id);
        return obj;
      });
    } catch { return []; }
  },
  async write(data) {
    if (data.length === 0) return;
    const headers = Object.keys(data[0]);
    const csvRows = [headers.join(',')];
    for (const row of data) {
      csvRows.push(headers.map(h => row[h] || '').join(','));
    }
    await fs.writeFile(csvPath, csvRows.join('\n'), 'utf-8');
  }
};

// --- SQL Adapter (SQLite) ---
let dbInstance = null;
const getSqlDb = async () => {
  if (!dbInstance) {
    const sqlite3 = require('sqlite3').verbose();
    const { open } = require('sqlite');
    dbInstance = await open({ filename: sqlitePath, driver: sqlite3.Database });
    // Auto-create table if it doesn't exist
    await dbInstance.exec(`
      CREATE TABLE IF NOT EXISTS leaves (
        id INTEGER PRIMARY KEY, employeeId TEXT, name TEXT, department TEXT, 
        date TEXT, status TEXT, leaveType TEXT, reason TEXT, appliedBy TEXT
      )
    `);
  }
  return dbInstance;
};

// ==========================================
// 🛡️ UNIFIED DATA ACCESS OBJECT (DAO)
// This abstracts the logic so your routes 
// don't care which database is being used.
// ==========================================
const DAO = {
  async getAllLeaves() {
    if (DB_TYPE === 'json') return await jsonAdapter.read();
    if (DB_TYPE === 'csv') return await csvAdapter.read();
    if (DB_TYPE === 'sql') {
      const db = await getSqlDb();
      return await db.all('SELECT * FROM leaves');
    }
  },

  async insertLeave(record) {
    if (DB_TYPE === 'json') {
      const data = await jsonAdapter.read();
      data.push(record);
      await jsonAdapter.write(data);
    } else if (DB_TYPE === 'csv') {
      const data = await csvAdapter.read();
      data.push(record);
      await csvAdapter.write(data);
    } else if (DB_TYPE === 'sql') {
      const db = await getSqlDb();
      await db.run(
        `INSERT INTO leaves (id, employeeId, name, department, date, status, leaveType, reason, appliedBy) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [record.id, record.employeeId, record.name, record.department, record.date, record.status, record.leaveType, record.reason, record.appliedBy]
      );
    }
  },

  async updateLeaveStatus(id, newStatus) {
    if (DB_TYPE === 'json' || DB_TYPE === 'csv') {
      const adapter = DB_TYPE === 'json' ? jsonAdapter : csvAdapter;
      const data = await adapter.read();
      const index = data.findIndex(r => r.id === id);
      if (index === -1) return false;
      data[index].status = newStatus;
      await adapter.write(data);
      return true;
    } else if (DB_TYPE === 'sql') {
      const db = await getSqlDb();
      const result = await db.run('UPDATE leaves SET status = ? WHERE id = ?', [newStatus, id]);
      return result.changes > 0;
    }
  }
};

// ==========================================
// 🚀 CONTROLLERS (Now perfectly clean)
// ==========================================

const getStats = async (req, res) => {
  try {
    const rawData = await DAO.getAllLeaves();
    const processedData = AnalyticsService.processDashboard(rawData, req.user?.role, req.user?.employeeId);
    res.json({ ...processedData, rawData });
  } catch (error) {
    console.error("Stats Error:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
};

const applyLeave = async (req, res) => {
  try {
    const { employeeId, name, department, date, leaveType, reason, appliedBy } = req.body;

    const newRequest = {
      id: Date.now(), // Works as a unique integer for JSON, CSV, and SQL Primary Key
      employeeId, name, department, date,
      status: "Pending",
      leaveType,
      reason: reason || "No reason",
      appliedBy: appliedBy || req.user?.name || "System"
    };

    await DAO.insertLeave(newRequest);
    res.status(201).json({ message: "Success", data: newRequest });
  } catch (error) {
    console.error("Apply Leave Error:", error);
    res.status(500).json({ error: "Failed to apply leave" });
  }
};

const updateLeaveStatus = async (req, res) => {
  try {
    const { id, newStatus } = req.body;

    const success = await DAO.updateLeaveStatus(Number(id), newStatus);
    if (!success) return res.status(404).json({ error: "Leave request not found" });

    res.json({ message: "Status updated successfully" });
  } catch (error) {
    console.error("Update Status Error:", error);
    res.status(500).json({ error: "Update failed" });
  }
};

const askAI = async (req, res) => {
  try {
    const { question } = req.body;
    const rawData = await DAO.getAllLeaves();
    const stats = AnalyticsService.processDashboard(rawData, req.user?.role, req.user?.employeeId);

    const answer = await AISmartService.generateResponse(question, rawData, stats.summary);
    res.json({ answer });
  } catch (error) {
    console.error("AI Error:", error);
    res.status(500).json({ error: "AI Processing Error" });
  }
};

module.exports = { getStats, applyLeave, updateLeaveStatus, askAI };