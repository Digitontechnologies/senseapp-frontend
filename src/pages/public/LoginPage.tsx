import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Lock, Mail, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../api/client';

export function LoginPage() {
  const { login } = useAuth();
  const { showError } = useToast();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(email, password);
      if (user.role === 'ADMIN') navigate('/admin');
      else if (user.role === 'TELECALLER') navigate('/telecaller');
      else navigate('/trainer');
    } catch (err) {
      showError(getErrorMessage(err, 'Invalid login credentials'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative bg-[#0c1322] flex flex-col justify-center items-center p-4 overflow-hidden">
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -bottom-36 -left-28 w-[32rem] h-[32rem] rounded-full bg-cyan-500/25 blur-[140px]" />
        <div className="absolute -top-36 -right-24 w-[32rem] h-[32rem] rounded-full bg-purple-600/28 blur-[140px]" />
      </div>

      <div className="relative z-10 w-full max-w-md dark-glass-card rounded-2xl p-8">
        <div className="mb-7">
          <img
            src="/senseapp-logo-white.png"
            alt="Senseapp Technology Pvt. Ltd."
            className="h-7 w-auto object-contain mb-4"
          />
          <h1 className="text-2xl font-bold text-white">Staff Portal Login</h1>
          <p className="text-sm text-slate-400 mt-1">Sign in to Admin, Telecaller, or Trainer dashboard</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@senseapp.in"
                className="w-full rounded-lg border border-white/15 bg-slate-900/70 text-white placeholder-slate-500 pl-10 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#2dd49f]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-white/15 bg-slate-900/70 text-white placeholder-slate-500 pl-10 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#2dd49f]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-cyan-500 to-purple-500 hover:from-cyan-400 hover:to-purple-400 disabled:opacity-60 text-white font-semibold py-2.5 rounded-lg text-sm transition-all flex items-center justify-center gap-2 shadow-[0_6px_24px_rgba(34,211,238,0.28)]"
          >
            {loading ? 'Signing in...' : 'Sign In'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-white/10 text-center">
          <Link to="/" className="text-xs font-medium text-slate-400 hover:text-[#2dd49f] transition-colors">
            ← Back to Public Internship Page
          </Link>
        </div>
      </div>
    </div>
  );
}
