import { useState, useEffect } from 'react';
import { useAuth } from '../App';
import { BookOpen, Calendar, Save, Check, X } from 'lucide-react';
import { format } from 'date-fns';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';

export function TeacherDashboard() {
  const { token } = useAuth();
  const [classes, setClasses] = useState<any[]>([]);
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [selectedClass, setSelectedClass] = useState<string | null>(null);
  const [roster, setRoster] = useState<any[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetchClasses();
  }, []);

  useEffect(() => {
    if (selectedClass && selectedDate) {
      fetchRoster(selectedClass, selectedDate);
    }
  }, [selectedClass, selectedDate]);

  const fetchClasses = async () => {
    const res = await fetch('/api/teacher/classes', {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (res.ok) setClasses(await res.json());
  };

  const fetchRoster = async (subjectId: string, date: string) => {
    const res = await fetch(`/api/teacher/attendance?subjectId=${subjectId}&date=${date}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (res.ok) setRoster(await res.json());
  };

  const setStudentStatus = (studentId: string, status: 'PRESENT' | 'ABSENT') => {
    setRoster(r => r.map(s => s.studentId === studentId ? { ...s, status } : s));
  };

  const markAll = (status: 'PRESENT' | 'ABSENT') => {
    setRoster(r => r.map(s => ({ ...s, status })));
  };

  const saveAttendance = async () => {
    setIsSaving(true);
    const records = roster.filter(s => s.status !== null).map(s => ({ studentId: s.studentId, status: s.status }));
    
    const res = await fetch('/api/teacher/attendance', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ subjectId: selectedClass, date: selectedDate, records })
    });
    setIsSaving(false);
    if (res.ok) {
      alert('Attendance saved successfully!');
    } else {
      alert('Failed to save attendance');
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
            <BookOpen size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Teacher Dashboard</h1>
            <p className="text-slate-500 text-sm">Manage class attendance</p>
          </div>
        </div>
        <div className="flex items-center bg-slate-100 rounded-lg p-1.5 px-3">
          <Calendar size={18} className="text-slate-500 mr-2" />
          <DatePicker
            selected={new Date(selectedDate)}
            onChange={(date: Date | null) => {
              if (date) setSelectedDate(format(date, 'yyyy-MM-dd'));
            }}
            dateFormat="dd/MM/yyyy"
            className="border-none focus:ring-0 text-slate-800 font-medium bg-transparent w-28 p-0"
          />
        </div>
      </header>

      <div className="flex flex-wrap gap-3">
        {classes.map(c => (
          <button
            key={c.id}
            onClick={() => setSelectedClass(c.id)}
            className={`px-5 py-3 rounded-lg border font-medium transition-all ${
              selectedClass === c.id 
                ? 'bg-blue-600 border-blue-600 text-white shadow-md' 
                : 'bg-white border-slate-200 text-slate-700 hover:border-blue-300 hover:bg-blue-50'
            }`}
          >
            {c.name}
          </button>
        ))}
      </div>

      {selectedClass ? (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 sm:p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
             <h2 className="text-lg font-semibold text-slate-900">
               Student Roster
               <span className="ml-2 text-sm font-normal text-slate-500">
                 {format(new Date(selectedDate), 'dd/MM/yyyy')}
               </span>
             </h2>
             <div className="flex items-center gap-2">
               <button onClick={() => markAll('PRESENT')} className="text-sm px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md transition-colors font-medium">
                 Mark All Present
               </button>
               <button onClick={() => markAll('ABSENT')} className="text-sm px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md transition-colors font-medium">
                 Mark All Absent
               </button>
             </div>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-sm text-slate-500">
                  <th className="p-4 font-medium pl-6 uppercase tracking-widest text-[10px]">Student Name</th>
                  <th className="p-4 font-medium w-64 text-center uppercase tracking-widest text-[10px]">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {roster.map(student => (
                  <tr key={student.studentId} className="hover:bg-slate-50 transition-colors">
                    <td className="p-4 pl-6 text-slate-900 font-medium">{student.name}</td>
                    <td className="p-4">
                      <div className="flex justify-center items-center gap-2">
                        <button
                          onClick={() => setStudentStatus(student.studentId, 'PRESENT')}
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold transition-colors border ${
                            student.status === 'PRESENT'
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                              : 'bg-white border-slate-200 text-slate-500 hover:border-emerald-200 hover:bg-emerald-50'
                          }`}
                        >
                          <Check size={16} /> Present
                        </button>
                        <button
                          onClick={() => setStudentStatus(student.studentId, 'ABSENT')}
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold transition-colors border ${
                            student.status === 'ABSENT'
                              ? 'bg-red-50 border-red-200 text-red-700'
                              : 'bg-white border-slate-200 text-slate-500 hover:border-red-200 hover:bg-red-50'
                          }`}
                        >
                          <X size={16} /> Absent
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {roster.length === 0 && (
                  <tr>
                    <td colSpan={2} className="p-8 text-center text-slate-500">
                      No students enrolled in this class.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          
          {roster.length > 0 && (
            <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-end">
              <button
                onClick={saveAttendance}
                disabled={isSaving}
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-lg font-medium transition-colors disabled:opacity-70"
              >
                <Save size={18} />
                {isSaving ? 'Saving...' : 'Save Attendance'}
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center shadow-sm">
          <BookOpen strokeWidth={1} size={48} className="mx-auto text-slate-300 mb-4" />
          <h3 className="text-lg font-medium text-slate-900">No Class Selected</h3>
          <p className="text-slate-500 mt-1">Select a class from above to mark attendance for {format(new Date(selectedDate), 'dd/MM/yyyy')}.</p>
        </div>
      )}
    </div>
  );
}
