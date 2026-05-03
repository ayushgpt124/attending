import { useState, useEffect } from 'react';
import { useAuth } from '../App';
import { User as UserIcon, AlertTriangle, CheckCircle2, ChevronDown, ChevronUp } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { format } from 'date-fns';

export function StudentDashboard() {
  const { token, user } = useAuth();
  const [data, setData] = useState<{ overallPercentage: number, subjectBreakdown: any[] } | null>(null);
  const [expandedSubjectId, setExpandedSubjectId] = useState<string | null>(null);

  useEffect(() => {
    const fetchDashboard = async () => {
      const res = await fetch('/api/student/dashboard', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setData(await res.json());
      }
    };
    fetchDashboard();
  }, [token]);

  if (!data) return <div className="p-8 text-center text-neutral-500">Loading dashboard...</div>;

  const chartData = [
    { name: 'Present', value: data.overallPercentage },
    { name: 'Absent', value: 100 - data.overallPercentage }
  ];
  
  const COLORS = ['#3b82f6', '#e5e7eb']; // Blue for present, gray for absent back
  const RED_COLORS = ['#ef4444', '#e5e7eb']; // Red if overall is bad

  const isOverallCritical = data.overallPercentage < 75;

  return (
    <div className="space-y-8">
      <header className="flex items-center gap-3 border-b border-slate-200 pb-4">
        <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
          <UserIcon size={24} />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Student Dashboard</h1>
          <p className="text-slate-500 text-sm">Welcome back, {user?.name}</p>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-white rounded-xl border border-slate-200 shadow-sm p-8 flex flex-col md:flex-row items-center gap-12">
        <div className="w-48 h-48 relative">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius={70}
                outerRadius={85}
                startAngle={90}
                endAngle={-270}
                dataKey="value"
                stroke="none"
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={(isOverallCritical ? RED_COLORS : COLORS)[index % 2]} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className={`text-4xl font-bold tracking-tight ${isOverallCritical ? 'text-red-600' : 'text-slate-900'}`}>
              {data.overallPercentage}%
            </span>
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mt-1">Overall</span>
          </div>
        </div>

        <div className="flex-1 space-y-4">
          <h2 className="text-3xl font-bold text-slate-800">
            {isOverallCritical ? 'Requires Attention' : 'Stay on track, ' + user?.name.split(' ')[0] + '!'}
          </h2>
          <p className="text-slate-600 max-w-md text-base">
            {isOverallCritical 
              ? "Your overall attendance is below the 75% threshold. Please review your subject breakdown below."
              : "Your attendance is currently healthy. Keep up the good work to ensure academic success."}
          </p>
        </div>
      </section>

      {/* Breakdown Section */}
      <div>
        <h4 className="text-sm font-semibold text-slate-500 uppercase tracking-widest mb-4 px-1">Subject Breakdown</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.subjectBreakdown.map(subject => {
            const isWarning = subject.percentage < 75;
            
            return (
              <div 
                key={subject.subjectId}
                onClick={() => setExpandedSubjectId(expandedSubjectId === subject.subjectId ? null : subject.subjectId)}
                className={`relative overflow-hidden rounded-xl border p-5 transition-all duration-300 cursor-pointer ${
                  isWarning 
                    ? 'bg-red-50 border-2 border-red-200 shadow-md hover:bg-red-100/50' 
                    : 'bg-white border-slate-200 shadow-sm hover:border-blue-200 hover:shadow-md'
                }`}
              >

                <div className="flex justify-between items-start mb-4">
                   <div className={`p-2 rounded-lg ${isWarning ? 'bg-red-100 text-red-600' : 'bg-blue-50 text-blue-600'}`}>
                      {isWarning ? <AlertTriangle size={20} /> : <CheckCircle2 size={20} />}
                   </div>
                   <div className="flex items-center gap-2">
                    {isWarning ? (
                      <span className="text-xs font-bold text-red-700 bg-red-100 px-2 py-1 rounded">{subject.percentage}%</span>
                    ) : (
                      <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded">{subject.percentage}%</span>
                    )}
                    {expandedSubjectId === subject.subjectId ? (
                      <ChevronUp size={20} className="text-slate-400" />
                    ) : (
                      <ChevronDown size={20} className="text-slate-400" />
                    )}
                   </div>
                </div>
                
                <h5 className={`font-bold ${isWarning ? 'text-red-900' : 'text-slate-800'}`}>
                  {subject.subjectName}
                </h5>
                <p className={`text-xs mt-1 ${isWarning ? 'text-red-700/70' : 'text-slate-500'}`}>
                  {subject.totalCount === 0 ? "Class to be scheduled" : `Classes: ${subject.presentCount} / ${subject.totalCount}`}
                </p>
                
                <div className={`mt-4 h-1.5 w-full rounded-full overflow-hidden ${isWarning ? 'bg-red-200/50' : 'bg-slate-100'}`}>
                  <div 
                    className={`h-full rounded-full transition-all duration-1000 ease-out ${isWarning ? 'bg-red-500' : 'bg-emerald-500'}`}
                    style={{ width: `${subject.percentage}%` }}
                  />
                </div>

                {expandedSubjectId === subject.subjectId && subject.records && (
                  <div className="mt-5 pt-4 border-t border-slate-200/60" onClick={(e) => e.stopPropagation()}>
                    <h6 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Attendance History</h6>
                    {subject.records.length > 0 ? (
                      <ul className="space-y-2 max-h-40 overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-slate-200">
                        {subject.records.map((r: any, idx: number) => (
                          <li key={idx} className="flex justify-between items-center text-sm py-1 border-b border-slate-50 last:border-0">
                            <span className="text-slate-600 font-medium">
                              {format(new Date(r.date), 'dd/MM/yyyy')}
                            </span>
                            <span className={`text-xs font-bold px-2 py-0.5 rounded ${r.status === 'PRESENT' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                              {r.status}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs text-slate-400 italic">No attendance records yet.</p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
          
          {data.subjectBreakdown.length === 0 && (
            <div className="col-span-full p-8 border rounded-xl text-center bg-white border-slate-200 shadow-sm">
              <p className="text-slate-500">You are not enrolled in any subjects yet.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
