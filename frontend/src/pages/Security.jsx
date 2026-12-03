import React, { useState, useContext, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AppContext } from '../context/AppContext';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  Lock, Eye, EyeOff, Key, CheckCircle2, Circle, AlertTriangle, ShieldCheck 
} from 'lucide-react';

const Security = () => {
  const { backendUrl, driverToken } = useContext(AppContext);
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState({ old: false, new: false, confirm: false });
  
  const [passData, setPassData] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const [strength, setStrength] = useState({ score: 0, label: 'Empty', color: 'bg-slate-200' });

  // Password Analyzer Logic
  useEffect(() => {
    const analyzePassword = (password) => {
      let score = 0;
      if (!password) return { score: 0, label: 'Empty', color: 'bg-slate-200' };
      
      if (password.length >= 8) score++;
      if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
      if (/[0-9]/.test(password)) score++;
      if (/[^A-Za-z0-9]/.test(password)) score++;

      switch (score) {
        case 1: return { score: 25, label: 'Weak', color: 'bg-red-500' };
        case 2: return { score: 50, label: 'Fair', color: 'bg-amber-500' };
        case 3: return { score: 75, label: 'Good', color: 'bg-blue-500' };
        case 4: return { score: 100, label: 'Strong', color: 'bg-emerald-500' };
        default: return { score: 10, label: 'Very Weak', color: 'bg-red-600' };
      }
    };
    setStrength(analyzePassword(passData.newPassword));
  }, [passData.newPassword]);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    
    if (strength.score < 75) {
      return toast.error("Please create a stronger password (at least Good)");
    }
    if (passData.newPassword !== passData.confirmPassword) {
      return toast.error("New passwords do not match!");
    }

    setLoading(true);
    try {
      const { data } = await axios.post(
        `${backendUrl}/driver/change-password`, 
        { oldPassword: passData.oldPassword, newPassword: passData.newPassword },
        { headers: { Authorization: `Bearer ${driverToken}` } }
      );

      if (data.success) {
        toast.success("Security Updated! Logging out...");
        setTimeout(() => {
          localStorage.removeItem("driverToken");
          localStorage.removeItem("sessionId");
          window.location.href = '/driverR';
        }, 2000);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Update failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-20 font-sans">
      {/* Header */}
      <div className="bg-white p-6 pt-12 rounded-b-[3rem] shadow-sm">
        <h1 className="text-2xl font-black text-slate-800 italic uppercase">Security Center</h1>
        <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mt-1">Credential Management</p>
      </div>

      <div className="p-6 max-w-lg mx-auto">
        <motion.div 
          initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
          className="bg-white rounded-[2.5rem] p-8 shadow-xl shadow-slate-200/50 border border-slate-100"
        >
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 bg-slate-900 rounded-xl flex items-center justify-center text-white">
              <Key size={20} />
            </div>
            <h2 className="font-black text-slate-800 uppercase text-sm italic">Update Password</h2>
          </div>

          <form onSubmit={handlePasswordChange} className="space-y-6">
            
            {/* Current Password */}
            <SecurityInput 
              label="Current Password"
              placeholder="Enter your current password"
              type={showPass.old ? "text" : "password"}
              value={passData.oldPassword}
              onChange={(e) => setPassData({...passData, oldPassword: e.target.value})}
              toggleVisible={() => setShowPass({...showPass, old: !showPass.old})}
              isVisible={showPass.old}
            />

            <hr className="border-slate-50" />

            {/* New Password */}
            <div className="space-y-3">
              <SecurityInput 
                label="New Password"
                placeholder="Create a strong password"
                type={showPass.new ? "text" : "password"}
                value={passData.newPassword}
                onChange={(e) => setPassData({...passData, newPassword: e.target.value})}
                toggleVisible={() => setShowPass({...showPass, new: !showPass.new})}
                isVisible={showPass.new}
              />
              
              {/* Strength Meter */}
              <div className="px-1">
                <div className="flex justify-between items-center mb-1.5">
                  <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider">Strength: {strength.label}</span>
                  {strength.score >= 75 && <ShieldCheck size={12} className="text-emerald-500" />}
                </div>
                <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${strength.score}%` }}
                    className={`h-full ${strength.color} transition-all duration-500`}
                  />
                </div>
              </div>

              {/* Requirements Checklist */}
              <div className="grid grid-cols-2 gap-2 mt-2 px-1">
                <Requirement met={passData.newPassword.length >= 8} label="8+ Characters" />
                <Requirement met={/[A-Z]/.test(passData.newPassword) && /[a-z]/.test(passData.newPassword)} label="Mix Case" />
                <Requirement met={/[0-9]/.test(passData.newPassword)} label="Numbers" />
                <Requirement met={/[^A-Za-z0-9]/.test(passData.newPassword)} label="Symbols (@#$)" />
              </div>
            </div>

            {/* Confirm New Password */}
            <div className="space-y-1">
              <SecurityInput 
                label="Confirm New Password"
                placeholder="Repeat new password"
                type={showPass.confirm ? "text" : "password"}
                value={passData.confirmPassword}
                onChange={(e) => setPassData({...passData, confirmPassword: e.target.value})}
                toggleVisible={() => setShowPass({...showPass, confirm: !showPass.confirm})}
                isVisible={showPass.confirm}
              />
              {passData.confirmPassword && (
                <div className="px-1 flex items-center gap-1.5 mt-1.5">
                  {passData.newPassword === passData.confirmPassword ? (
                    <span className="text-[9px] font-bold text-emerald-500 flex items-center gap-1 uppercase italic"><CheckCircle2 size={10} /> Passwords Match</span>
                  ) : (
                    <span className="text-[9px] font-bold text-red-400 flex items-center gap-1 uppercase italic"><AlertTriangle size={10} /> Passwords Do Not Match</span>
                  )}
                </div>
              )}
            </div>

            <button 
              disabled={loading || strength.score < 75 || passData.newPassword !== passData.confirmPassword}
              className="w-full bg-slate-900 text-white py-5 rounded-2xl font-black uppercase text-[10px] tracking-[0.25em] shadow-xl shadow-slate-200 active:scale-95 transition-all disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none mt-4"
            >
              {loading ? "Processing..." : "Secure My Account"}
            </button>
          </form>
        </motion.div>
      </div>
    </div>
  );
};

/* --- Helper Components --- */

const SecurityInput = ({ label, type, value, onChange, toggleVisible, isVisible, placeholder }) => (
  <div className="space-y-1.5">
    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-1">{label}</label>
    <div className="relative group">
      <div className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-200 group-focus-within:text-slate-900 transition-colors">
        <Lock size={16} />
      </div>
      <input 
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required
        className="w-full bg-slate-50/50 border border-slate-100 rounded-2xl py-4 pl-14 pr-12 outline-none focus:bg-white focus:border-slate-900 font-bold text-slate-700 text-sm transition-all placeholder:text-slate-200 placeholder:font-medium"
      />
      <button 
        type="button"
        onClick={toggleVisible}
        className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-300 hover:text-slate-900 transition-colors"
      >
        {isVisible ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  </div>
);

const Requirement = ({ met, label }) => (
  <div className="flex items-center gap-1.5">
    {met ? (
      <CheckCircle2 size={10} className="text-emerald-500" />
    ) : (
      <Circle size={10} className="text-slate-200" />
    )}
    <span className={`text-[8px] font-black uppercase tracking-tighter ${met ? 'text-slate-700' : 'text-slate-300'}`}>
      {label}
    </span>
  </div>
);

export default Security;