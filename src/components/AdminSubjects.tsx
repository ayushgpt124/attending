import { useState, useEffect } from 'react';
import { BookOpen, Plus, Trash2, UserPlus, Users as UsersIcon } from 'lucide-react';

export function AdminSubjects({ token, users }: { token: string, users: any[] }) {
  const [subjects, setSubjects] = useState<any[]>([]);
  const [newSubjectName, setNewSubjectName] = useState('');
  
  const [selectedSubject, setSelectedSubject] = useState<any>(null);
  const [assignStudentId, setAssignStudentId] = useState('');
  const [assignTeacherId, setAssignTeacherId] = useState('');

  const fetchSubjects = async () => {
    const res = await fetch('/api/admin/subjects', {
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await res.json();
    if (res.ok) setSubjects(data);
  };

  useEffect(() => {
    fetchSubjects();
  }, [token]);

  const handleCreateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubjectName.trim()) return;
    const res = await fetch('/api/admin/subjects', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}` 
      },
      body: JSON.stringify({ name: newSubjectName })
    });
    if (res.ok) {
      setNewSubjectName('');
      fetchSubjects();
    } else {
      alert('Failed to create subject');
    }
  };

  const handleAssignStudent = async () => {
    if (!selectedSubject || !assignStudentId) return;
    const res = await fetch(`/api/admin/subjects/${selectedSubject.id}/assign-student`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}` 
      },
      body: JSON.stringify({ studentId: assignStudentId })
    });
    if (res.ok) {
      setAssignStudentId('');
      fetchSubjects();
    }
  };

  const handleUnassignStudent = async (subjectId: string, studentId: string) => {
    const res = await fetch(`/api/admin/subjects/${subjectId}/unassign-student/${studentId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
    if (res.ok) fetchSubjects();
  };

  const handleAssignTeacher = async () => {
    if (!selectedSubject || !assignTeacherId) return;
    const res = await fetch(`/api/admin/subjects/${selectedSubject.id}/assign-teacher`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}` 
      },
      body: JSON.stringify({ teacherId: assignTeacherId })
    });
    if (res.ok) {
      setAssignTeacherId('');
      fetchSubjects();
    }
  };

  const handleUnassignTeacher = async (subjectId: string, teacherId: string) => {
    const res = await fetch(`/api/admin/subjects/${subjectId}/unassign-teacher/${teacherId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
    if (res.ok) fetchSubjects();
  };

  // Only consider students NOT already in the subject
  const getAvailableStudents = (subject: any) => {
    return users.filter(u => u.role === 'STUDENT' && !subject.students.find((s: any) => s.id === u.id));
  };
  
  const getAvailableTeachers = (subject: any) => {
    return users.filter(u => u.role === 'TEACHER' && !subject.teachers.find((t: any) => t.id === u.id));
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      {/* Left Column: Create & List Subjects */}
      <div className="lg:col-span-1 space-y-6">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <h2 className="text-lg font-semibold flex items-center gap-2 mb-4 text-slate-900">
            <Plus size={20} className="text-blue-600" />
            Create Subject
          </h2>
          <form onSubmit={handleCreateSubject} className="flex gap-2">
            <input
              type="text"
              value={newSubjectName}
              onChange={e => setNewSubjectName(e.target.value)}
              placeholder="e.g. Math 101"
              className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 focus:ring-2 focus:ring-blue-500 rounded-lg text-slate-900"
              required
            />
            <button
              type="submit"
              className="px-4 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
            >
              Add
            </button>
          </form>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center gap-2">
            <BookOpen size={20} className="text-slate-500" />
            <h2 className="text-lg font-semibold text-slate-900">Subjects</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {subjects.length === 0 ? (
              <p className="p-6 text-center text-slate-500">No subjects found.</p>
            ) : null}
            {subjects.map(subject => (
              <div 
                key={subject.id}
                onClick={() => setSelectedSubject(subject.id === selectedSubject?.id ? null : subject)}
                className={`p-4 cursor-pointer hover:bg-slate-50 transition-colors ${selectedSubject?.id === subject.id ? 'bg-blue-50/50' : ''}`}
              >
                <div className="flex justify-between items-center">
                  <h3 className="font-semibold text-slate-900">{subject.name}</h3>
                  <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
                    {subject.students.length} students
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Column: Manage Selected Subject */}
      <div className="lg:col-span-2">
        {selectedSubject ? (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-8">
            <div>
              <h2 className="text-xl font-bold text-slate-900 mb-1">{subjects.find(s => s.id === selectedSubject.id)?.name}</h2>
              <p className="text-slate-500 text-sm">Manage enrolled students and teachers for this subject</p>
            </div>

            <div className="grid md:grid-cols-2 gap-8">
              
              {/* Assign Students */}
              <div className="space-y-4">
                <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                  <UsersIcon size={18} className="text-emerald-600" />
                  Students
                </h3>
                
                <div className="flex gap-2">
                  <select
                    value={assignStudentId}
                    onChange={e => setAssignStudentId(e.target.value)}
                    className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 focus:ring-2 focus:ring-emerald-500 rounded-lg text-slate-900"
                  >
                    <option value="">Select a student...</option>
                    {getAvailableStudents(subjects.find(s => s.id === selectedSubject.id)).map((u: any) => (
                      <option key={u.id} value={u.id}>{u.name} {u.className ? `(${u.className})` : ''}</option>
                    ))}
                  </select>
                  <button
                    onClick={handleAssignStudent}
                    disabled={!assignStudentId}
                    className="px-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-medium rounded-lg transition-colors flex items-center justify-center"
                  >
                    <UserPlus size={18} />
                  </button>
                </div>

                <ul className="divide-y divide-slate-100 border border-slate-100 rounded-lg max-h-64 overflow-y-auto">
                  {subjects.find(s => s.id === selectedSubject.id)?.students.map((s: any) => (
                    <li key={s.id} className="p-3 text-sm flex justify-between items-center group">
                      <div>
                        <span className="font-medium text-slate-800">{s.name}</span>
                        {s.className && <span className="ml-2 text-xs text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">{s.className}</span>}
                      </div>
                      <button 
                        onClick={() => handleUnassignStudent(selectedSubject.id, s.id)}
                        className="text-slate-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity"
                        title="Remove student"
                      >
                        <Trash2 size={16} />
                      </button>
                    </li>
                  ))}
                  {subjects.find(s => s.id === selectedSubject.id)?.students.length === 0 && (
                    <li className="p-3 text-sm text-slate-500 text-center">No students enrolled</li>
                  )}
                </ul>
              </div>

              {/* Assign Teachers */}
              <div className="space-y-4">
                <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                  <BookOpen size={18} className="text-blue-600" />
                  Teachers
                </h3>
                
                <div className="flex gap-2">
                  <select
                    value={assignTeacherId}
                    onChange={e => setAssignTeacherId(e.target.value)}
                    className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 focus:ring-2 focus:ring-blue-500 rounded-lg text-slate-900"
                  >
                    <option value="">Select a teacher...</option>
                    {getAvailableTeachers(subjects.find(s => s.id === selectedSubject.id)).map((u: any) => (
                      <option key={u.id} value={u.id}>{u.name}</option>
                    ))}
                  </select>
                  <button
                    onClick={handleAssignTeacher}
                    disabled={!assignTeacherId}
                    className="px-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium rounded-lg transition-colors flex items-center justify-center"
                  >
                    <UserPlus size={18} />
                  </button>
                </div>

                <ul className="divide-y divide-slate-100 border border-slate-100 rounded-lg max-h-64 overflow-y-auto">
                  {subjects.find(s => s.id === selectedSubject.id)?.teachers.map((t: any) => (
                    <li key={t.id} className="p-3 text-sm flex justify-between items-center group">
                      <span className="font-medium text-slate-800">{t.name}</span>
                      <button 
                        onClick={() => handleUnassignTeacher(selectedSubject.id, t.id)}
                        className="text-slate-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity"
                        title="Remove teacher"
                      >
                        <Trash2 size={16} />
                      </button>
                    </li>
                  ))}
                  {subjects.find(s => s.id === selectedSubject.id)?.teachers.length === 0 && (
                    <li className="p-3 text-sm text-slate-500 text-center">No teachers assigned</li>
                  )}
                </ul>
              </div>
              
            </div>
            
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-12 text-center h-full flex flex-col items-center justify-center text-slate-500">
            <BookOpen size={48} className="text-slate-200 mb-4" />
            <h3 className="text-lg font-medium text-slate-900">No Subject Selected</h3>
            <p>Select a subject from the list to manage its enrollments.</p>
          </div>
        )}
      </div>

    </div>
  );
}
