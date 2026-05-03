import { useState, useEffect } from 'react';
import { useAuth } from '../App';
import { Shield, Plus, Users as UsersIcon, Upload, BookOpen } from 'lucide-react';
import * as XLSX from 'xlsx';
import { AdminSubjects } from './AdminSubjects';

export function AdminDashboard() {
  const { token } = useAuth();
  const [activeTab, setActiveTab] = useState<'users' | 'subjects'>('users');
  const [users, setUsers] = useState<any[]>([]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('password');
  const [role, setRole] = useState('TEACHER');
  const [classNameInput, setClassNameInput] = useState('');
  const [filterRole, setFilterRole] = useState('ALL');
  const [filterClassName, setFilterClassName] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  const fetchUsers = async () => {
    const res = await fetch('/api/admin/users', {
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await res.json();
    if (res.ok) setUsers(data);
  };

  useEffect(() => {
    fetchUsers();
  }, [token]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/users', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}` 
      },
      body: JSON.stringify({ name, email, password, role, className: classNameInput })
    });
    if (res.ok) {
      setName('');
      setEmail('');
      setClassNameInput('');
      fetchUsers();
    } else {
      const data = await res.json();
      alert(data.error || 'Failed to create user');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data, { type: 'array' });
      const worksheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[worksheetName];
      const jsonData = XLSX.utils.sheet_to_json(worksheet);

      const usersToUpload = jsonData.map((row: any) => ({
         name: row['Full Name'] ?? row['name'] ?? row['Name'],
         email: row['Email'] ?? row['email'],
         role: row['Role'] ?? row['role'],
         password: row['Password'] ?? row['password'],
         className: row['Class Name'] ?? row['ClassName'] ?? row['class'] ?? row['className']
      }));

      const res = await fetch('/api/admin/users/bulk', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ users: usersToUpload })
      });

      const responseData = await res.json();
      if (res.ok) {
        let msg = `Successfully uploaded ${responseData.added} users.`;
        if (responseData.errors && responseData.errors.length > 0) {
           msg += `\n\nErrors:\n${responseData.errors.join('\n')}`;
        }
        alert(msg);
        fetchUsers();
      } else {
        alert(responseData.error || 'Failed to bulk upload users');
      }
    } catch (err: any) {
      alert(`Error reading file: ${err.message}`);
    } finally {
      setIsUploading(false);
      e.target.value = ''; // Reset input
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between border-b border-slate-200 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
            <Shield size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
            <p className="text-slate-500 text-sm">Manage system settings</p>
          </div>
        </div>
        <div className="flex bg-slate-100 p-1 rounded-lg">
          <button
            onClick={() => setActiveTab('users')}
            className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${activeTab === 'users' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500 hover:text-slate-700'}`}
          >
            Users
          </button>
          <button
            onClick={() => setActiveTab('subjects')}
            className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${activeTab === 'subjects' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500 hover:text-slate-700'}`}
          >
            Subjects
          </button>
        </div>
      </header>

      {activeTab === 'users' ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-1">
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
              <h2 className="text-lg font-semibold flex items-center gap-2 mb-4 text-slate-900">
                <Plus size={20} className="text-blue-600" />
                Create New User
              </h2>
              <form onSubmit={handleCreateUser} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 focus:ring-2 focus:ring-blue-500 rounded-lg text-slate-900 transition-shadow"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 focus:ring-2 focus:ring-blue-500 rounded-lg text-slate-900 transition-shadow"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Role</label>
                  <select
                    value={role}
                    onChange={e => setRole(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 focus:ring-2 focus:ring-blue-500 rounded-lg text-slate-900 transition-shadow"
                  >
                    <option value="TEACHER">Teacher</option>
                    <option value="STUDENT">Student</option>
                    <option value="ADMIN">Admin</option>
                  </select>
                </div>
                {role === 'STUDENT' && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Class Name</label>
                    <input
                      type="text"
                      value={classNameInput}
                      onChange={e => setClassNameInput(e.target.value)}
                      placeholder="e.g. Math 101"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 focus:ring-2 focus:ring-blue-500 rounded-lg text-slate-900 transition-shadow"
                    />
                    <p className="text-xs text-slate-500 mt-1">Class to enroll the student into</p>
                  </div>
                )}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
                  <input
                    type="text"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-100 text-slate-500"
                  />
                  <p className="text-xs text-slate-500 mt-1">Default password provided</p>
                </div>
                <button
                  type="submit"
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 rounded-lg transition-colors"
                >
                  Register User
                </button>
              </form>
            </div>

            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm mt-6">
              <h2 className="text-lg font-semibold flex items-center gap-2 mb-4 text-slate-900">
                <Upload size={20} className="text-blue-600" />
                Bulk Upload
              </h2>
              <p className="text-sm text-slate-500 mb-4">
                Upload an Excel sheet (.xlsx, .csv) with the following columns: <strong className="text-slate-700">Full Name, Email, Role, Password, Class Name</strong>.
              </p>
              <div className="flex items-center justify-center w-full">
                <label htmlFor="dropzone-file" className="flex flex-col items-center justify-center w-full h-32 border-2 border-slate-300 border-dashed rounded-lg cursor-pointer bg-slate-50 hover:bg-slate-100 transition-colors">
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                        <Upload className="w-8 h-8 mb-3 text-slate-400" />
                        <p className="mb-2 text-sm text-slate-500"><span className="font-semibold">{isUploading ? 'Uploading...' : 'Click to upload'}</span></p>
                        <p className="text-xs text-slate-500">.XLSX or .CSV</p>
                    </div>
                    <input id="dropzone-file" type="file" className="hidden" accept=".xlsx, .xls, .csv" onChange={handleFileUpload} disabled={isUploading} />
                </label>
              </div>
            </div>
          </div>

          <div className="md:col-span-2">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 sm:p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <UsersIcon size={20} className="text-slate-500" />
                  <h2 className="text-lg font-semibold text-slate-900">User Directory</h2>
                </div>
                <div className="flex items-center gap-3">
                  <select
                    value={filterRole}
                    onChange={e => setFilterRole(e.target.value)}
                    className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="ALL">All Users</option>
                    <option value="ADMIN">Admins</option>
                    <option value="TEACHER">Teachers</option>
                    <option value="STUDENT">Students</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Filter by Class Name"
                    value={filterClassName}
                    onChange={e => setFilterClassName(e.target.value)}
                    className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-700 outline-none focus:ring-2 focus:ring-blue-500 placeholder-slate-400"
                  />
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-sm text-slate-500">
                      <th className="p-4 font-medium uppercase tracking-widest text-[10px]">Name</th>
                      <th className="p-4 font-medium uppercase tracking-widest text-[10px]">Email</th>
                      <th className="p-4 font-medium uppercase tracking-widest text-[10px]">Role</th>
                      <th className="p-4 font-medium uppercase tracking-widest text-[10px]">Class</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {users
                      .filter(u => filterRole === 'ALL' || u.role === filterRole)
                      .filter(u => {
                        if (!filterClassName) return true;
                        return u.className && u.className.toLowerCase().includes(filterClassName.toLowerCase());
                      })
                      .map(u => (
                      <tr key={u.id} className="hover:bg-slate-50 transition-colors">
                        <td className="p-4 text-slate-900 font-medium">{u.name}</td>
                        <td className="p-4 text-slate-500 text-sm">{u.email}</td>
                        <td className="p-4">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded text-xs font-bold
                            ${u.role === 'ADMIN' ? 'bg-slate-100 text-slate-800' :
                              u.role === 'TEACHER' ? 'bg-blue-50 text-blue-700' :
                                'bg-emerald-50 text-emerald-700'
                            }`}>
                            {u.role}
                          </span>
                        </td>
                        <td className="p-4 text-slate-600 text-sm">{u.className || '-'}</td>
                      </tr>
                    ))}
                    {users.length === 0 && (
                      <tr>
                        <td colSpan={4} className="p-4 text-center text-slate-500 py-8">No users found</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <AdminSubjects token={token} users={users} />
      )}
    </div>
  );
}
