import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataFile = path.join(__dirname, 'data.json');
const port = Number(process.env.PORT || 5000);
const secret = process.env.SESSION_SECRET || 'attendly-development-secret';

const seed = {
  users: [
    { id: 1, name: 'Arjun Mehta', email: 'arjun.mehta@northstar.edu', password: 'attendly123', role: 'admin', initials: 'AM', title: 'College administrator' },
    { id: 2, name: 'Rahul Sharma', email: 'rahul.sharma@northstar.edu', password: 'attendly123', role: 'teacher', initials: 'RS', title: 'Faculty member' },
    { id: 3, name: 'Ananya Patel', email: 'ananya.patel@northstar.edu', password: 'attendly123', role: 'student', initials: 'AP', title: 'Computer Science · Year 2', rollNumber: 'CS2024018', course: 'Computer Science', semester: 'Semester 4', className: 'CS · Year 2' }
  ],
  students: [
    { id: 1, name: 'Aarav Patel', rollNumber: 'CS2024001', email: 'aarav.patel@northstar.edu', course: 'Computer Science', status: 'Active', attendance: 92 },
    { id: 2, name: 'Vivaan Singh', rollNumber: 'CS2024002', email: 'vivaan.singh@northstar.edu', course: 'Computer Science', status: 'Active', attendance: 68 },
    { id: 3, name: 'Diya Iyer', rollNumber: 'IT2024018', email: 'diya.iyer@northstar.edu', course: 'Information Tech', status: 'Active', attendance: 84 },
    { id: 4, name: 'Rohan Gupta', rollNumber: 'DS2024009', email: 'rohan.gupta@northstar.edu', course: 'Data Science', status: 'On leave', attendance: 73 },
    { id: 5, name: 'Ishita Nair', rollNumber: 'CS2024012', email: 'ishita.nair@northstar.edu', course: 'Computer Science', status: 'Active', attendance: 96 },
    { id: 6, name: 'Aditya Rao', rollNumber: 'IT2024021', email: 'aditya.rao@northstar.edu', course: 'Information Tech', status: 'Active', attendance: 78 }
  ],
  teachers: [
    { id: 1, name: 'Rahul Sharma', employeeId: 'FAC-1042', email: 'rahul.sharma@northstar.edu', subjects: 'Data Structures, Algorithms', status: 'Active' },
    { id: 2, name: 'Neha Kapoor', employeeId: 'FAC-1088', email: 'neha.kapoor@northstar.edu', subjects: 'Database Systems', status: 'Active' }
  ],
  classes: [
    { id: 1, name: 'CS · Year 2', course: 'Computer Science', semester: 'Semester 4', studentCount: 42, teacher: 'Rahul Sharma', studentIds: [1, 2, 5] },
    { id: 2, name: 'IT · Year 3', course: 'Information Tech', semester: 'Semester 6', studentCount: 36, teacher: 'Neha Kapoor', studentIds: [3, 6] }
  ],
  subjects: [
    { id: 1, name: 'Data Structures', code: 'CS204', className: 'CS · Year 2', teacher: 'Rahul Sharma' },
    { id: 2, name: 'Database Systems', code: 'IT306', className: 'IT · Year 3', teacher: 'Neha Kapoor' },
    { id: 3, name: 'Algorithms', code: 'CS206', className: 'CS · Year 2', teacher: 'Rahul Sharma' }
  ],
  attendance: [
    { id: 1, date: '2026-10-16', student: 'Ananya Patel', rollNumber: 'CS2024018', className: 'CS · Year 2', subject: 'Data Structures', status: 'Present' },
    { id: 2, date: '2026-10-15', student: 'Ananya Patel', rollNumber: 'CS2024018', className: 'CS · Year 2', subject: 'Algorithms', status: 'Late' },
    { id: 3, date: '2026-10-14', student: 'Ananya Patel', rollNumber: 'CS2024018', className: 'CS · Year 2', subject: 'Database Systems', status: 'Absent' },
    { id: 4, date: '2026-10-16', student: 'Aarav Patel', rollNumber: 'CS2024001', className: 'CS · Year 2', subject: 'Data Structures', status: 'Present' },
    { id: 5, date: '2026-10-16', student: 'Vivaan Singh', rollNumber: 'CS2024002', className: 'CS · Year 2', subject: 'Data Structures', status: 'Absent' }
  ]
};

function loadData() {
  if (!fs.existsSync(dataFile)) {
    fs.writeFileSync(dataFile, JSON.stringify(seed, null, 2));
    return structuredClone(seed);
  }
  return JSON.parse(fs.readFileSync(dataFile, 'utf8'));
}

let db = loadData();
function persist() { fs.writeFileSync(dataFile, JSON.stringify(db, null, 2)); }
function publicUser(user) { const { password, ...safe } = user; return safe; }
function tokenFor(user) {
  const payload = Buffer.from(JSON.stringify({ sub: user.id, role: user.role, exp: Date.now() + 8 * 60 * 60 * 1000 })).toString('base64url');
  const signature = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}
function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const [payload, signature] = header.replace('Bearer ', '').split('.');
  const expected = payload ? crypto.createHmac('sha256', secret).update(payload).digest('base64url') : '';
  if (!payload || !signature || signature.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return res.status(401).json({ message: 'A valid session is required.' });
  try {
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString());
    if (claims.exp < Date.now()) return res.status(401).json({ message: 'Your session has expired.' });
    const user = db.users.find((item) => item.id === claims.sub);
    if (!user) return res.status(401).json({ message: 'User account not found.' });
    req.user = user;
    next();
  } catch { return res.status(401).json({ message: 'Invalid session.' }); }
}
function allow(...roles) {
  return (req, res, next) => roles.includes(req.user.role) ? next() : res.status(403).json({ message: 'You do not have permission to perform this action.' });
}
function list(resource) { return (req, res) => res.json({ data: db[resource] || [] }); }
function create(resource) {
  return (req, res) => {
    const item = { ...req.body, id: Math.max(0, ...(db[resource] || []).map((row) => Number(row.id))) + 1 };
    db[resource].unshift(item); persist(); res.status(201).json({ data: item });
  };
}
function update(resource) {
  return (req, res) => {
    const index = db[resource].findIndex((row) => String(row.id) === String(req.params.id));
    if (index < 0) return res.status(404).json({ message: 'Record not found.' });
    db[resource][index] = { ...db[resource][index], ...req.body, id: db[resource][index].id };
    persist(); return res.json({ data: db[resource][index] });
  };
}
function remove(resource) {
  return (req, res) => {
    const before = db[resource].length;
    db[resource] = db[resource].filter((row) => String(row.id) !== String(req.params.id));
    if (before === db[resource].length) return res.status(404).json({ message: 'Record not found.' });
    persist(); return res.status(204).end();
  };
}

const app = express();
const configuredOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
const localDevelopmentOrigin = /^https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i;
app.use(cors({
  origin(origin, callback) {
    if (!origin || configuredOrigins.includes(origin) || localDevelopmentOrigin.test(origin)) {
      return callback(null, true);
    }
    return callback(new Error(`Frontend origin "${origin}" is not allowed. Add it to CLIENT_ORIGIN in backend/.env.`));
  },
}));
app.use(express.json({ limit: '1mb' }));
app.get('/api/health', (req, res) => res.json({ status: 'ok', service: 'attendly-api' }));
app.post('/api/auth/login', (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const user = db.users.find((item) => item.email.toLowerCase() === email && item.password === password);
  if (!user) return res.status(401).json({ message: 'Incorrect email or password.' });
  return res.json({ token: tokenFor(user), user: publicUser(user) });
});
app.use('/api', authenticate);
app.get('/api/auth/me', (req, res) => res.json({ user: publicUser(req.user) }));
app.put('/api/auth/change-password', (req, res) => {
  if (!req.body.currentPassword || String(req.body.newPassword || '').length < 6 || req.user.password !== req.body.currentPassword) return res.status(400).json({ message: 'Enter the current password and a new password of at least 6 characters.' });
  req.user.password = req.body.newPassword; persist(); return res.json({ message: 'Password updated.' });
});
app.put('/api/students/me', (req, res) => {
  Object.assign(req.user, req.body); persist(); res.json({ user: publicUser(req.user) });
});
for (const resource of ['students', 'teachers', 'classes', 'subjects']) {
  app.get(`/api/${resource}`, list(resource));
  app.post(`/api/${resource}`, allow('admin'), create(resource));
  app.put(`/api/${resource}/:id`, allow('admin'), update(resource));
  app.delete(`/api/${resource}/:id`, allow('admin'), remove(resource));
}
app.get('/api/classes/my', (req, res) => res.json({ data: req.user.role === 'teacher' ? db.classes.filter((item) => item.teacher === req.user.name) : db.classes }));
app.get('/api/classes/:id/students', (req, res) => {
  const selected = db.classes.find((item) => String(item.id) === String(req.params.id));
  if (!selected) return res.status(404).json({ message: 'Class not found.' });
  res.json({ data: db.students.filter((student) => selected.studentIds?.includes(student.id) || student.course === selected.course) });
});
app.put('/api/classes/:id/students', allow('admin'), (req, res) => {
  const selected = db.classes.find((item) => String(item.id) === String(req.params.id));
  if (!selected || !Array.isArray(req.body.studentIds)) return res.status(400).json({ message: 'A class and studentIds array are required.' });
  selected.studentIds = req.body.studentIds.map(Number); selected.studentCount = selected.studentIds.length; persist(); res.json({ data: selected });
});
app.get('/api/attendance/me', (req, res) => res.json({ data: db.attendance.filter((row) => row.student === req.user.name) }));
app.get('/api/attendance', list('attendance'));
app.post('/api/attendance', allow('admin', 'teacher'), (req, res) => {
  const records = Array.isArray(req.body.records) ? req.body.records : [];
  if (!records.length) return res.status(400).json({ message: 'At least one attendance record is required.' });
  const nextId = Math.max(0, ...db.attendance.map((row) => Number(row.id)));
  const added = records.map((record, index) => ({ ...record, id: nextId + index + 1 }));
  db.attendance.unshift(...added); persist(); res.status(201).json({ data: added });
});
app.put('/api/attendance/:id', allow('admin', 'teacher'), update('attendance'));
app.get('/api/reports/attendance', allow('admin', 'teacher'), (req, res) => res.json({ data: db.attendance }));
app.use((req, res) => res.status(404).json({ message: 'Endpoint not found.' }));
app.use((error, req, res, next) => { console.error(error); res.status(500).json({ message: 'Unexpected server error.' }); });
const server = app.listen(port, () => console.log(`Attendly API listening on http://localhost:${port}`));
server.on('error', async (error) => {
  if (error.code === 'EADDRINUSE') {
    try {
      const response = await fetch(`http://localhost:${port}/api/health`);
      if (response.ok) {
        console.error(`Attendly API is already running on port ${port}. Use the existing process instead of starting another copy.`);
        process.exit(0);
      }
    } catch {
      // The port may belong to another application, so retain the actionable error below.
    }
    console.error(`Port ${port} is already in use by another application. Stop that process or set a different PORT in backend/.env.`);
    process.exit(1);
  }
  console.error('Unable to start the Attendly API:', error);
  process.exit(1);
});
