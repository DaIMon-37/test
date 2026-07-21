import React, { useState } from 'react';
import { Mail, Lock, ArrowRight, Loader2 } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import Swal from 'sweetalert2';

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useApp();
  const from = location.state?.from || '/create';

  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showForgot, setShowForgot] = useState(false);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!formData.email || !formData.password) {
      setError('Please fill in all fields');
      return;
    }
    setLoading(true);
    const result = await login({ email: formData.email, password: formData.password });
    setLoading(false);
    if (result.success) {
      navigate(from, { replace: true });
    } else {
      setError(result.error || 'Login failed. Please check your credentials.');
    }
  };



  return (
    <div className="min-h-screen flex bg-[#0a0a0f]">
      {/* Left Side */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
        <div className="absolute inset-0">
          <img src="https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80" alt="Cinema" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-[#1a1f3a]/90 mix-blend-multiply"></div>
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-900/70 via-[#0a0a0f]/80 to-[#0a0a0f]/95"></div>
        </div>
        <div className="relative z-10 flex flex-col justify-center items-start p-16 h-full">
          <div className="flex items-center gap-3 mb-12">
            <div className="w-12 h-12 bg-white/10 backdrop-blur-md rounded-full flex items-center justify-center border border-white/20">
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
            </div>
            <span className="text-xl font-bold text-white tracking-wide">CoView</span>
          </div>
          <h1 className="text-5xl font-bold text-white mb-6 leading-tight">Watch together,<br />anywhere.</h1>
          <p className="text-gray-300 text-lg max-w-md leading-relaxed">Experience the ultimate virtual cinema with friends. Sync playback, chat, and share reactions in real-time.</p>
        </div>
      </div>

      {/* Right Side */}
      <div className="w-full lg:w-1/2 flex flex-col items-center justify-center p-8 relative bg-[#0a0a0f]">
        <div className="w-full max-w-md bg-[#13131f] border border-[#2a2a3a] rounded-2xl p-8 shadow-2xl">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-white mb-2">Welcome Back</h2>
            <p className="text-gray-400 text-sm">Sign in to your account to continue</p>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm">{error}</div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Email address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-500" />
                <input type="email" name="email" value={formData.email} onChange={handleChange}
                  className="w-full pl-11 pr-4 py-3 bg-[#0a0a0f] border border-[#2a2a3a] rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-[#6366f1] transition-all text-sm"
                  placeholder="name@example.com" required />
              </div>
            </div>
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-sm font-medium text-gray-300">Password</label>
                <button type="button" onClick={() => setShowForgot(true)} className="text-xs text-[#6366f1] hover:text-[#4f46e5] transition-colors">Forgot password?</button>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-500" />
                <input type="password" name="password" value={formData.password} onChange={handleChange}
                  className="w-full pl-11 pr-4 py-3 bg-[#0a0a0f] border border-[#2a2a3a] rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-[#6366f1] transition-all text-sm"
                  placeholder="••••••••" required />
              </div>
            </div>
            <button type="submit" disabled={loading}
              className="w-full py-3 bg-[#6366f1] hover:bg-[#4f46e5] disabled:opacity-60 text-white font-semibold rounded-lg transition-all flex items-center justify-center gap-2 mt-2 shadow-lg shadow-[#6366f1]/25">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <><span>Sign In</span><ArrowRight className="h-4 w-4" /></>}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-gray-400">
              Don't have an account?{' '}
              <button onClick={() => navigate('/signup')} className="text-[#6366f1] hover:text-[#4f46e5] font-medium transition-colors">Create an account</button>
            </p>
            <div className="flex items-center justify-center gap-2 my-3">
              <div className="h-px w-12 bg-[#2a2a3a]"></div>
              <span className="text-xs text-gray-500 font-medium">OR</span>
              <div className="h-px w-12 bg-[#2a2a3a]"></div>
            </div>
            <button onClick={() => navigate('/guest')} className="text-sm text-[#6366f1] hover:text-[#4f46e5] font-medium transition-colors">Continue as a Guest</button>
          </div>
        </div>

        <div className="absolute bottom-8 flex gap-6 text-xs text-gray-500">
          <button onClick={() => Swal.fire({ title: 'Privacy Policy', text: 'We respect your privacy.' })} className="hover:text-gray-300 transition-colors">Privacy Policy</button>
          <button onClick={() => Swal.fire({ title: 'Terms of Service', text: 'Standard terms apply.' })} className="hover:text-gray-300 transition-colors">Terms of Service</button>
          <button onClick={() => Swal.fire({ title: 'Help Center', text: 'Contact support@coview.app' })} className="hover:text-gray-300 transition-colors">Help Center</button>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {showForgot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm" onClick={() => setShowForgot(false)}>
          <div className="w-full max-w-md bg-[#0d0e24] border border-[#252648] rounded-2xl p-6" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-white mb-4">Reset Password</h3>
            <p className="text-sm text-gray-400 mb-4">Enter your email to receive a reset link.</p>
            <input type="email" placeholder="your@email.com" className="w-full px-4 py-3 bg-[#0a0b1e] border border-[#252648] rounded-lg text-white mb-4 focus:outline-none focus:border-indigo-500" />
            <button onClick={() => { Swal.fire({ icon: 'success', title: 'Link Sent!', timer: 1500, showConfirmButton: false }); setShowForgot(false); }}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg">Send Reset Link</button>
          </div>
        </div>
      )}


    </div>
  );
};

export default Login;
