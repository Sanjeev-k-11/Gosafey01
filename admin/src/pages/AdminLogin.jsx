import React, { useState, useContext } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { AppContext } from '../context/AppContext'; 
import { Mail, Lock, Eye, EyeOff, ShieldCheck, ArrowRight, AlertCircle, Fingerprint, Activity } from 'lucide-react';
import { generateToken } from '../firebase'; 

// --- UI Components ---

const AdminInput = ({ label, type, name, value, onChange, icon: Icon, toggleIcon, onToggle }) => (
  <div className="mb-6 relative group">
    <label className="block text-[10px] font-black text-amber-500 uppercase tracking-[0.2em] mb-2 ml-1 group-focus-within:text-blue-400 transition-all">
      {label}
    </label>
    <div className="relative flex items-center bg-white/5 border border-white/10 rounded-2xl overflow-hidden transition-all duration-500 focus-within:border-blue-500/50 focus-within:bg-black/40 shadow-inner">
      <div className="pl-5 text-slate-500 group-focus-within:text-blue-500 transition-colors">
        <Icon size={18} />
      </div>
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        required
        placeholder={`Enter ${label.toLowerCase()}`}
        className="w-full py-5 px-4 bg-transparent text-slate-200 placeholder-slate-700 focus:outline-none font-bold text-sm tracking-wide"
      />
      {toggleIcon && (
        <button type="button" onClick={onToggle} className="pr-5 text-slate-600 hover:text-white transition-colors">
          {toggleIcon}
        </button>
      )}
    </div>
  </div>
);

const AdminButton = ({ children, loading }) => (
  <motion.button
    disabled={loading}
    whileHover={!loading ? { scale: 1.01, translateY: -2 } : {}}
    whileTap={!loading ? { scale: 0.98 } : {}}
    className={`
      w-full py-5 rounded-2xl font-black uppercase flex items-center justify-center gap-3 text-xs tracking-[0.2em]
      transition-all duration-500 relative overflow-hidden group mt-4
      ${loading 
        ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700' 
        : 'bg-white text-black hover:shadow-[0_0_30px_rgba(255,255,255,0.2)] shadow-xl'}
    `}
  >
    {loading ? (
       <div className="flex items-center gap-3">
         <div className="w-4 h-4 border-2 border-slate-600 border-t-white rounded-full animate-spin"></div>
         <span className="animate-pulse">Authenticating...</span>
       </div>
    ) : children}
  </motion.button>
);

// --- Main Component ---

const AdminLogin = () => {
  const { 
    backendUrl, 
    setAdmin, 
    saveAdminToken, 
    saveStaffToken, 
    setStaffData 
  } = useContext(AppContext);
  const navigate = useNavigate();

  const [formData, setFormData] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const fetchDeviceToken = async () => {
    try {
      if (window.AndroidInterface && typeof window.AndroidInterface.getAndroidFCMToken === 'function') {
        const nativeToken = window.AndroidInterface.getAndroidFCMToken();
        if (nativeToken) return nativeToken;
      }
      return await generateToken();
    } catch (err) {
      console.error("FCM Error:", err);
      return null;
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const fcmToken = await fetchDeviceToken();
      const payload = { ...formData, deviceToken: fcmToken };

      // --- STEP 1: ATTEMPT ADMIN LOGIN ---
      try {
        const adminRes = await axios.post(`${backendUrl}/admin/admin-login`, payload);
        if (adminRes.data.success) {
          if (window.AndroidInterface?.onLoginSuccess) {
            window.AndroidInterface.onLoginSuccess(adminRes.data.token);
          }
          saveAdminToken(adminRes.data.token);
          if (setAdmin) setAdmin(adminRes.data.user);
          return navigate('/dashboard');
        }
      } catch (adminErr) {
        // Agar admin nahi hai, toh automatic staff login try karega
        console.log("Not an Admin, checking Staff registry...");
      }

      // --- STEP 2: ATTEMPT STAFF LOGIN ---
      const staffRes = await axios.post(`${backendUrl}/staffro/staff/login`, payload);
      if (staffRes.data.success) {
        if (window.AndroidInterface?.onLoginSuccess) {
          window.AndroidInterface.onLoginSuccess(staffRes.data.token);
        }
        saveStaffToken(staffRes.data.token);
        if (setStaffData) setStaffData(staffRes.data.staff);
        return navigate('/staff/dashboard');
      }

    } catch (err) {
      setError(err.response?.data?.message || "Invalid credentials. Identity mismatch.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#050505] relative overflow-hidden font-sans">
      
      {/* Background Animated Tech Grid */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#121212_1px,transparent_1px),linear-gradient(to_bottom,#121212_1px,transparent_1px)] bg-[size:3rem_3rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] pointer-events-none opacity-50"></div>
      
      {/* Dynamic Ambient Glows */}
      <div className="absolute top-1/4 -left-20 w-96 h-96 bg-blue-600/10 rounded-full blur-[120px] pointer-events-none animate-pulse"></div>
      <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-amber-600/10 rounded-full blur-[120px] pointer-events-none animate-pulse delay-700"></div>

      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-[420px] relative z-10 p-4"
      >
        <div className="bg-[#0A0A0A]/80 backdrop-blur-3xl border border-white/10 p-8 sm:p-12 rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.5)] relative overflow-hidden">
          
          {/* Glass Top Accent */}
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-blue-500/50 to-transparent"></div>

          <div className="text-center mb-12">
            <motion.div 
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="mx-auto w-20 h-20 bg-gradient-to-br from-slate-900 to-black border border-white/10 rounded-3xl flex items-center justify-center mb-6 shadow-2xl relative group"
            >
              <Fingerprint className="text-blue-500 w-10 h-10 group-hover:text-amber-500 transition-colors duration-700" strokeWidth={1.5} />
              <div className="absolute inset-0 bg-blue-500/20 blur-xl rounded-full scale-0 group-hover:scale-100 transition-transform"></div>
            </motion.div>
            <h1 className="text-4xl font-black text-white tracking-tighter uppercase italic leading-none">
              System <span className="text-blue-500">Access</span>
            </h1>
            <p className="text-slate-500 text-[10px] font-black uppercase tracking-[0.4em] mt-4 opacity-70">
              Identity Verification Required
            </p>
          </div>

          <AnimatePresence mode='wait'>
            {error && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="mb-8 bg-red-500/5 border border-red-500/20 rounded-2xl p-4 flex items-center gap-4 text-red-400 text-xs font-bold shadow-lg"
              >
                <AlertCircle size={20} className="shrink-0" />
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleLogin}>
            <AdminInput
              label="Access Identifier"
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              icon={Mail}
            />

            <AdminInput
              label="Security Key"
              type={showPassword ? "text" : "password"}
              name="password"
              value={formData.password}
              onChange={handleChange}
              icon={Lock}
              toggleIcon={showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              onToggle={() => setShowPassword(!showPassword)}
            />

            <div className="mt-10">
              <AdminButton loading={loading}>
                Establish Connection <ArrowRight size={20} strokeWidth={2.5} />
              </AdminButton>
            </div>
          </form>

          <div className="mt-12 flex items-center justify-center gap-3 opacity-20">
            <Activity size={14} className="text-blue-500 animate-pulse" />
            <p className="text-[8px] text-slate-400 font-black uppercase tracking-[0.5em]">
              Secured Node Interaction
            </p>
          </div>
        </div>

        <div className="text-center mt-8 opacity-40">
          <p className="text-[9px] text-slate-600 font-bold uppercase tracking-widest">
            Restricted System • AUTHORIZED PERSONNEL ONLY
          </p>
        </div>
      </motion.div>
    </div>
  );
};

export default AdminLogin;