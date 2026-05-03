import express from 'express';
import { createServer as createViteServer } from 'vite';
import jwt from 'jsonwebtoken';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;
app.use(express.json());

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key-for-mvp';

// --- IN-MEMORY DATABASE MOCK (Simulates Prisma) ---
const db = {
  users: [
    { id: '1', email: 'admin@school.com', password: 'password', name: 'Admin User', role: 'ADMIN' },
    { id: '2', email: 'teacher@school.com', password: 'password', name: 'Mr. Teacher', role: 'TEACHER' },
    { id: '3', email: 'student@school.com', password: 'password', name: 'Student Timmy', role: 'STUDENT' },
  ],
  subjects: [
    { id: '1', name: 'Math 101' },
    { id: '2', name: 'Science 101' },
    { id: '3', name: 'History 101' },
  ],
  enrollments: [
    { id: '1', studentId: '3', subjectId: '1' },
    { id: '2', studentId: '3', subjectId: '2' },
    { id: '3', studentId: '3', subjectId: '3' },
  ],
  timetables: [
    { id: '1', teacherId: '2', subjectId: '1' },
    { id: '2', teacherId: '2', subjectId: '2' },
    { id: '3', teacherId: '2', subjectId: '3' },
  ],
  attendances: [] as any[],
};

// --- MIDDLEWARES ---
const requireAuth = (req: any, res: any, next: any) => {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ error: 'No token provided' });
  const token = header.split(' ')[1];
  try {
    const payload = jwt.verify(token, JWT_SECRET) as any;
    req.user = payload;
    next();
  } catch (err) {
    res.status(401).json({ error: 'Invalid token' });
  }
};

const requireRole = (role: string) => {
  return (req: any, res: any, next: any) => {
    if (req.user?.role !== role) return res.status(403).json({ error: 'Insufficient permissions' });
    next();
  };
};

// --- AUTH API ---
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  const user = db.users.find(u => u.email === email && u.password === password);
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });
  const token = jwt.sign({ id: user.id, email: user.email, role: user.role, name: user.name }, JWT_SECRET, { expiresIn: '1d' });
  res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});

// --- ADMIN API ---
app.get('/api/admin/subjects', requireAuth, requireRole('ADMIN'), (req: any, res: any) => {
  const subjectsWithDetails = db.subjects.map(s => {
    const students = db.enrollments.filter(e => e.subjectId === s.id).map(e => {
      const u = db.users.find(u => u.id === e.studentId);
      return u ? { id: u.id, name: u.name, className: (u as any).className } : null;
    }).filter(Boolean);
    const teachers = db.timetables.filter(t => t.subjectId === s.id).map(t => {
      const u = db.users.find(u => u.id === t.teacherId);
      return u ? { id: u.id, name: u.name } : null;
    }).filter(Boolean);
    return { ...s, students, teachers };
  });
  res.json(subjectsWithDetails);
});

app.post('/api/admin/subjects', requireAuth, requireRole('ADMIN'), (req: any, res: any) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'Subject name is required' });
  const newSubject = { id: Date.now().toString(), name };
  db.subjects.push(newSubject);
  res.json(newSubject);
});

app.post('/api/admin/subjects/:id/assign-student', requireAuth, requireRole('ADMIN'), (req: any, res: any) => {
  const { studentId } = req.body;
  const subjectId = req.params.id;
  if (!studentId) return res.status(400).json({ error: 'Student ID is required' });
  
  if (!db.enrollments.find(e => e.subjectId === subjectId && e.studentId === studentId)) {
    db.enrollments.push({ id: Math.random().toString(), subjectId, studentId });
  }
  res.json({ success: true });
});

app.delete('/api/admin/subjects/:id/unassign-student/:studentId', requireAuth, requireRole('ADMIN'), (req: any, res: any) => {
  const { studentId } = req.params;
  const subjectId = req.params.id;
  
  db.enrollments = db.enrollments.filter(e => !(e.subjectId === subjectId && e.studentId === studentId));
  res.json({ success: true });
});

app.post('/api/admin/subjects/:id/assign-teacher', requireAuth, requireRole('ADMIN'), (req: any, res: any) => {
  const { teacherId } = req.body;
  const subjectId = req.params.id;
  if (!teacherId) return res.status(400).json({ error: 'Teacher ID is required' });
  
  if (!db.timetables.find(e => e.subjectId === subjectId && e.teacherId === teacherId)) {
    db.timetables.push({ id: Math.random().toString(), subjectId, teacherId });
  }
  res.json({ success: true });
});

app.delete('/api/admin/subjects/:id/unassign-teacher/:teacherId', requireAuth, requireRole('ADMIN'), (req: any, res: any) => {
  const { teacherId } = req.params;
  const subjectId = req.params.id;
  
  db.timetables = db.timetables.filter(e => !(e.subjectId === subjectId && e.teacherId === teacherId));
  res.json({ success: true });
});

app.post('/api/admin/users', requireAuth, requireRole('ADMIN'), (req: any, res: any) => {
  const { name, email, password, role, className } = req.body;
  if (db.users.find(u => u.email === email)) return res.status(400).json({ error: 'Email exists' });
  const newUser = { id: Date.now().toString(), name, email, password, role, className: role === 'STUDENT' ? className : undefined };
  db.users.push(newUser);
  res.json(newUser);
});

app.post('/api/admin/users/bulk', requireAuth, requireRole('ADMIN'), (req: any, res: any) => {
  const { users } = req.body;
  if (!Array.isArray(users)) return res.status(400).json({ error: 'Invalid payload' });

  const addedUsers = [];
  const errors = [];

  for (const user of users) {
    const { name, email, password, role, className } = user;
    if (!name || !email || !password || !role) {
      errors.push(`Missing fields for user: ${email || name || 'Unknown'}`);
      continue;
    }
    if (db.users.find(u => u.email === email)) {
      errors.push(`Email already exists: ${email}`);
      continue;
    }
    const newUser = { id: Math.random().toString(), name, email, password, role: role.toUpperCase(), className: role.toUpperCase() === 'STUDENT' ? className : undefined };
    db.users.push(newUser);
    addedUsers.push(newUser);
  }

  res.json({ success: true, added: addedUsers.length, errors });
});

app.get('/api/admin/users', requireAuth, requireRole('ADMIN'), (req: any, res: any) => {
  res.json(db.users.map(u => ({ id: u.id, name: u.name, email: u.email, role: u.role, className: (u as any).className })));
});

// --- TEACHER API ---
app.get('/api/teacher/classes', requireAuth, requireRole('TEACHER'), (req, res) => {
  const teacherId = req.user.id;
  const teacherTimetables = db.timetables.filter(t => t.teacherId === teacherId);
  const subjects = teacherTimetables.map(t => db.subjects.find(s => s.id === t.subjectId));
  res.json(subjects.filter(Boolean));
});

app.get('/api/teacher/attendance', requireAuth, requireRole('TEACHER'), (req: any, res: any) => {
  const { subjectId, date } = req.query; // date should be YYYY-MM-DD
  if (!subjectId || !date) return res.status(400).json({ error: 'subjectId and date are required' });
  
  // Find all students enrolled in this subject
  const enrolledStudentIds = db.enrollments.filter(e => e.subjectId === subjectId).map(e => e.studentId);
  const students = db.users.filter(u => enrolledStudentIds.includes(u.id));
  
  // Find existing attendance for this date + subject
  const attendances = db.attendances.filter(a => a.subjectId === subjectId && a.date === date);
  
  const roster = students.map(student => {
    const record = attendances.find(a => a.studentId === student.id);
    return {
      studentId: student.id,
      name: student.name,
      status: record?.status || null // null means not marked yet
    };
  });
  
  res.json(roster);
});

app.post('/api/teacher/attendance', requireAuth, requireRole('TEACHER'), (req: any, res: any) => {
  const { subjectId, date, records } = req.body; // records: { studentId: string, status: 'PRESENT' | 'ABSENT' }[]
  if (!subjectId || !date || !Array.isArray(records)) return res.status(400).json({ error: 'Invalid payload' });
  
  records.forEach(r => {
    const existingIdx = db.attendances.findIndex(a => a.subjectId === subjectId && a.date === date && a.studentId === r.studentId);
    if (existingIdx !== -1) {
      db.attendances[existingIdx].status = r.status;
    } else {
      db.attendances.push({
        id: Math.random().toString(),
        date,
        subjectId,
        studentId: r.studentId,
        status: r.status
      });
    }
  });
  
  res.json({ success: true });
});

// --- STUDENT API ---
app.get('/api/student/dashboard', requireAuth, requireRole('STUDENT'), (req: any, res: any) => {
  const studentId = req.user.id;
  const myEnrollments = db.enrollments.filter(e => e.studentId === studentId);
  const mySubjects = myEnrollments.map(e => db.subjects.find(s => s.id === e.subjectId)).filter(Boolean) as any[];
  
  const myAttendances = db.attendances.filter(a => a.studentId === studentId);
  
  let totalPresent = 0;
  let totalClasses = myAttendances.length;
  
  const subjectBreakdown = mySubjects.map(subject => {
    const subjectAttendances = myAttendances.filter(a => a.subjectId === subject.id);
    const presentCount = subjectAttendances.filter(a => a.status === 'PRESENT').length;
    const total = subjectAttendances.length;
    const percentage = total > 0 ? Math.round((presentCount / total) * 100) : 100; // default 100 if no classes
    
    totalPresent += presentCount;
    return {
      subjectId: subject.id,
      subjectName: subject.name,
      presentCount,
      totalCount: total,
      percentage,
      records: subjectAttendances.map(a => ({ date: a.date, status: a.status })).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    };
  });
  
  const overallPercentage = totalClasses > 0 ? Math.round((totalPresent / totalClasses) * 100) : 100;
  
  res.json({
    overallPercentage,
    subjectBreakdown
  });
});

// --- VITE MIDDLEWARED AND SERVER EXPORT ---
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
