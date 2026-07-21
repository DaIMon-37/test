import React, { useState } from 'react';
import { User, Mail, Lock, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import Swal from 'sweetalert2';

const Signup = () => {
  const navigate = useNavigate();
  const { register, login } = useApp();

  const [formData, setFormData] = useState({ fullName: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!formData.fullName || !formData.email || !formData.password) {
      setError('Please fill in all fields');
      return;
    }
    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    setLoading(true);
    const result = await register(formData);
    if (!result.success) {
      setLoading(false);
      setError(result.error || 'Registration failed');
      return;
    }
    // Auto-login after registration
    const loginResult = await login({ email: formData.email, password: formData.password });
    setLoading(false);
    if (loginResult.success) {
      Swal.fire({ icon: 'success', title: 'Welcome!', text: 'Account created successfully.', timer: 1500, showConfirmButton: false });
      navigate('/profile');
    } else {
      Swal.fire({ icon: 'success', title: 'Account Created!', text: 'Please log in.', timer: 1500, showConfirmButton: false });
      navigate('/login');
    }
  };



  return (
    <div className="min-h-screen flex bg-[#0d0d0d]">
      {/* Left Side */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-[#0a1628]">
        <div className="absolute inset-0">
          <img src="https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80" alt="Cinema" className="w-full h-full object-cover opacity-70" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0a1628] via-[#0a1628]/90 to-transparent"></div>
        </div>
        <div className="absolute top-0 left-0 w-full h-1 bg-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.8)]"></div>
        <div className="absolute top-8 left-8 right-8 h-px bg-cyan-400/40"></div>
        <div className="relative z-10 flex flex-col justify-end p-16 pb-24 h-full">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 bg-[#f97316] rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" />
              </svg>
            </div>
            <span className="text-2xl font-bold text-white tracking-wide">COVIEW</span>
          </div>
          <h1 className="text-5xl font-bold text-white mb-4 leading-tight">Experience cinema,<br /><span className="text-[#f97316]">together.</span></h1>
          <p className="text-gray-400 text-lg max-w-md leading-relaxed">Real-time synchronized viewing with spatial audio and interactive 4K streaming.</p>
        </div>
      </div>

      {/* Right Side */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-[#0d0d0d]">
        <div className="w-full max-w-md">
          <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-2xl p-8">
            <div className="mb-8">
              <h2 className="text-3xl font-bold text-white mb-2">Create account</h2>
              <p className="text-gray-400 text-sm">Join the next generation of co-viewing.</p>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm">{error}</div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Full Name</label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-500" />
                  <input type="text" name="fullName" value={formData.fullName} onChange={handleChange}
                    className="w-full pl-12 pr-4 py-3.5 bg-[#0d0d0d] border border-[#2a2a2a] rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-[#f97316] transition-all"
                    placeholder="John Doe" required />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-500" />
                  <input type="email" name="email" value={formData.email} onChange={handleChange}
                    className="w-full pl-12 pr-4 py-3.5 bg-[#0d0d0d] border border-[#2a2a2a] rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-[#f97316] transition-all"
                    placeholder="name@company.com" required />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Password</label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-500" />
                  <input type="password" name="password" value={formData.password} onChange={handleChange}
                    className="w-full pl-12 pr-4 py-3.5 bg-[#0d0d0d] border border-[#2a2a2a] rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-[#f97316] transition-all"
                    placeholder="••••••••" required />
                </div>
              </div>
              <button type="submit" disabled={loading}
                className="w-full py-3.5 bg-[#f97316] hover:bg-[#ea580c] disabled:opacity-60 text-white font-semibold rounded-xl transition-all shadow-lg shadow-[#f97316]/25 flex items-center justify-center gap-2">
                {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Create Free Account'}
              </button>
            </form>



            <p className="mt-6 text-center text-sm text-gray-400">
              Already have an account?{' '}
              <button onClick={() => navigate('/login')} className="text-[#f97316] hover:text-[#ea580c] font-medium transition-colors">Log in</button>
            </p>
          </div>
        </div>
      </div>


    </div>
  );
};

export default Signup;
