import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Trophy, Eye, EyeOff, LogIn, Shield, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { login } from '../services/authService';

export default function Login() {
  const { loginUser } = useAuth();
  const navigate      = useNavigate();
  const location      = useLocation();

  // Which tab is active
  const [tab, setTab]         = useState('admin'); // 'admin' | 'user'
  const [form, setForm]       = useState({ email: '', password: '' });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');

  // When tab switches, clear form and error
  const switchTab = (t) => {
    setTab(t);
    setForm({ email: '', password: '' });
    setError('');
    setShowPass(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.email || !form.password) {
      setError('Email and password are required.');
      return;
    }
    setLoading(true);
    try {
      const data = await login(form.email, form.password);

      // Enforce: admin tab must log in with admin role, user tab with user role
      if (tab === 'admin' && data.user.role !== 'admin') {
        setError('This account does not have administrator access. Please use User Login.');
        setLoading(false);
        return;
      }
      if (tab === 'user' && data.user.role !== 'user') {
        setError('This is an administrator account. Please use Admin Login.');
        setLoading(false);
        return;
      }

      loginUser(data.token, data.user);

      // Redirect: admin → dashboard, user → user-dashboard
      const defaultPath = data.user.role === 'admin' ? '/dashboard' : '/viewer';
      const from = location.state?.from?.pathname || defaultPath;
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  const isAdmin = tab === 'admin';

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">

        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex p-3 bg-blue-600 rounded-2xl mb-4">
            <Trophy className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">Esports Session Tracker</h1>
          <p className="mt-1 text-slate-400 text-sm">Income & Sponsor Management</p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">

          {/* Tab switcher */}
          <div className="grid grid-cols-2 border-b border-slate-100">
            <button
              onClick={() => switchTab('admin')}
              className={`flex items-center justify-center gap-2 py-4 text-sm font-semibold transition-colors ${
                isAdmin
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-50 text-slate-500 hover:text-slate-700'
              }`}
            >
              <Shield className="h-4 w-4" />
              Admin Login
            </button>
            <button
              onClick={() => switchTab('user')}
              className={`flex items-center justify-center gap-2 py-4 text-sm font-semibold transition-colors ${
                !isAdmin
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-50 text-slate-500 hover:text-slate-700'
              }`}
            >
              <User className="h-4 w-4" />
              User Login
            </button>
          </div>

          {/* Form */}
          <div className="p-8">
            {/* Role description */}
            <div className={`flex items-start gap-3 p-3 rounded-lg mb-6 text-xs ${
              isAdmin
                ? 'bg-blue-50 border border-blue-100 text-blue-700'
                : 'bg-indigo-50 border border-indigo-100 text-indigo-700'
            }`}>
              {isAdmin
                ? <Shield className="h-4 w-4 shrink-0 mt-0.5" />
                : <User   className="h-4 w-4 shrink-0 mt-0.5" />
              }
              <div>
                {isAdmin
                  ? <><strong>Administrator</strong> — full access: add, edit, delete sessions, manage sponsors and settings.</>
                  : <><strong>Viewer</strong> — read-only access: view dashboard, session history, sponsors and reports.</>
                }
              </div>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Email address
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder={isAdmin ? 'admin@esports.com' : 'user@esports.com'}
                  autoComplete="email"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className={`w-full flex items-center justify-center gap-2 py-2.5 px-4 text-white font-medium rounded-lg transition-colors text-sm disabled:opacity-60 ${
                  isAdmin
                    ? 'bg-blue-600 hover:bg-blue-700'
                    : 'bg-indigo-600 hover:bg-indigo-700'
                }`}
              >
                {loading
                  ? <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  : <LogIn className="h-4 w-4" />
                }
                {loading ? 'Signing in…' : `Sign in as ${isAdmin ? 'Admin' : 'User'}`}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
