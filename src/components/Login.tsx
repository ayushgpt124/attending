import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../App';
import { LogIn } from 'lucide-react';

export function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Login failed');
      
      login(data.token, data.user);
      navigate(`/${data.user.role.toLowerCase()}`);
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-20 bg-white dark:bg-slate-800 p-8 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
      <div className="flex flex-col items-center mb-8">
        <div className="p-3 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-lg flex items-center justify-center mb-4">
          <LogIn size={24} />
        </div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Sign in to Attendify</h1>
        <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Enter your credentials to continue</p>
      </div>

      <div className="mb-6 bg-slate-50 dark:bg-slate-900/50 text-slate-600 dark:text-slate-400 text-xs p-4 rounded-lg flex flex-col gap-1 border border-slate-200 dark:border-slate-700 shadow-sm">
        <span className="font-semibold text-slate-800 dark:text-slate-200 mb-1">Demo Accounts:</span>
        <span><strong className="text-slate-700 dark:text-slate-300">Admin:</strong> admin@school.com / password</span>
        <span><strong className="text-slate-700 dark:text-slate-300">Teacher:</strong> teacher@school.com / password</span>
        <span><strong className="text-slate-700 dark:text-slate-300">Student:</strong> student@school.com / password</span>
      </div>

      {error && <div className="mb-4 text-red-600 dark:text-red-400 text-sm bg-red-50 dark:bg-red-900/20 p-3 rounded-lg border border-red-200 dark:border-red-900/50">{error}</div>}

      <form onSubmit={handleLogin} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Email</label>
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none transition-shadow"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Password</label>
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none transition-shadow"
            required
          />
        </div>
        <button
          type="submit"
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 rounded-lg transition-colors mt-2"
        >
          Sign In
        </button>
      </form>
    </div>
  );
}
