import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Mail, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../api/client';

export function LoginPage() {
  const { login } = useAuth();
  const { showError } = useToast();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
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
    <div className="min-h-screen relative bg-[#14181C] text-slate-100 flex flex-col justify-center items-center p-4 overflow-hidden">
      {/* Subtle Ambient Orbs (Obsidian + Electric Lime-Volt) */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-40 -right-28 w-[34rem] h-[34rem] rounded-full bg-[#C6F432]/10 blur-[140px]" />
        <div className="absolute -bottom-40 -left-32 w-[34rem] h-[34rem] rounded-full bg-sky-500/10 blur-[140px]" />
      </div>

      {/* Modern Obsidian Glass Card */}
      <div
        style={{ '--beam-rgb': '198, 244, 50' } as React.CSSProperties}
        className="relative z-10 w-full max-w-md overflow-hidden rounded-[24px] bg-[#1B2026]/90 backdrop-blur-2xl border border-white/[0.1] shadow-[0_24px_64px_rgba(0,0,0,0.65)] p-7 sm:p-8"
      >
        {/* Flowing Full-Perimeter Lime-Volt Border Light */}
        <div
          aria-hidden="true"
          className="kpi-border-beam pointer-events-none absolute inset-0 rounded-[24px] p-[1.5px] overflow-hidden z-[1]"
          style={{
            WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
            WebkitMaskComposite: 'xor',
            maskComposite: 'exclude',
          }}
        >
          <div className="kpi-border-beam-spinner" />
        </div>

        <div className="mb-6 text-center">
          <img
            src="/senseapp-logo-white.png"
            alt="Senseapp Technology Pvt. Ltd."
            className="h-6 sm:h-7 w-auto object-contain mx-auto mb-3"
          />
          <h1 className="text-xl font-bold text-white tracking-tight">Admin &amp; Staff Login</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@senseapp.in"
                className="w-full rounded-xl border border-white/[0.1] bg-[#0F1318]/85 text-white placeholder-slate-500 pl-10 pr-3.5 py-2.5 text-sm focus:outline-none focus:border-[#C6F432]/60 focus:ring-2 focus:ring-[#C6F432]/15 transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-white/[0.1] bg-[#0F1318]/85 text-white placeholder-slate-500 pl-10 pr-10 py-2.5 text-sm focus:outline-none focus:border-[#C6F432]/60 focus:ring-2 focus:ring-[#C6F432]/15 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                title={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 bg-[#C6F432] hover:bg-[#d4ff4d] disabled:opacity-60 text-[#14181C] font-bold py-3 rounded-xl text-sm transition-all flex items-center justify-center gap-2 shadow-[0_8px_28px_rgba(198,244,50,0.28)] cursor-pointer"
          >
            <span>{loading ? 'Signing in...' : 'Sign In'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
