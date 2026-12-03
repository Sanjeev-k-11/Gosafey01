import React, { useState, useContext, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AppContext } from '../context/AppContext';
import toast from 'react-hot-toast';
import { 
  Lock, Eye, EyeOff, User, CheckCircle2, AlertTriangle, 
  ShieldCheck, Info, ShieldAlert, BadgeCheck, Fingerprint, RefreshCcw,
  Zap, Shield
} from 'lucide-react';

const AdminProfile = () => {
  const { adminToken, adminData, getAdminData, authAxios } = useContext(AppContext);
  const [loading, setLoading] = useState(false);
  
  // 'old' ko showPass state se hata diya gaya hai
  const [showPass, setShowPass] = useState({ new: false, confirm: false });
  
  const [formData, setFormData] = useState({
    name: adminData?.name || '',
    oldPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const [strength, setStrength] = useState({ score: 0, label: 'Weak', color: 'bg-slate-200', text: 'text-slate-400' });

  useEffect(() => {
    if (adminData) setFormData(prev => ({ ...prev, name: adminData.name }));
  }, [adminData]);

  // Initial mount par fields ko clear rakhne ke liye
  useEffect(() => {
    setFormData(prev => ({
      ...prev,
      oldPassword: "",
      newPassword: "",
      confirmPassword: ""
    }));
  }, []);

  const requirements = [
    { label: "8+ Characters", met: formData.newPassword.length >= 8 },
    { label: "Uppercase", met: /[A-Z]/.test(formData.newPassword) },
    { label: "Number", met: /[0-9]/.test(formData.newPassword) },
    { label: "Symbol", met: /[^A-Za-z0-9]/.test(formData.newPassword) },
  ];

  useEffect(() => {
    const analyzePassword = (password) => {
      if (!password) return { score: 0, label: 'Empty', color: 'bg-slate-100', text: 'text-slate-300' };
      let metCount = requirements.filter(r => r.met).length;
      const levels = [
        { label: 'Very Weak', color: 'bg-rose-500', text: 'text-rose-500', score: 20 },
        { label: 'Weak', color: 'bg-orange-500', text: 'text-orange-500', score: 40 },
        { label: 'Fair', color: 'bg-amber-500', text: 'text-amber-500', score: 60 },
        { label: 'Good', color: 'bg-blue-600', text: 'text-blue-600', score: 80 },
        { label: 'Strong', color: 'bg-emerald-500', text: 'text-emerald-500', score: 100 }
      ];
      return levels[metCount] || levels[0];
    };
    setStrength(analyzePassword(formData.newPassword));
  }, [formData.newPassword]);

  const passwordsMatch = formData.newPassword && formData.newPassword === formData.confirmPassword;

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (formData.newPassword) {
        if (strength.score < 80) return toast.error("Password security level too low");
        if (!passwordsMatch) return toast.error("Confirmation does not match");
        if (!formData.oldPassword) return toast.error("Verification password required");
    }

    setLoading(true);
    try {
      const { data } = await authAxios.post(`/admin/update-profile`, formData);
      if (data.success) {
        toast.success(data.message);
        await getAdminData();
        setFormData(prev => ({ ...prev, oldPassword: '', newPassword: '', confirmPassword: '' }));
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Internal server error");
    } finally {
      setLoading(false);
    }
  };

  const nameChangeLimit = 2;
  const changesUsed = adminData?.nameChangeCount || 0;
  const isNameDisabled = changesUsed >= nameChangeLimit;

  return (
    <div className="min-h-screen bg-[#F1F5F9] pb-12 font-sans overflow-x-hidden">
      <div className="h-48 md:h-64 bg-slate-900 w-full absolute top-0 left-0 z-0">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-blue-400 via-transparent to-transparent"></div>
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-8 md:pt-16">
        
        {/* Header Section */}
        <div className="flex flex-col md:flex-row items-center md:items-end justify-between gap-6 mb-8">
            <div className="flex flex-col md:flex-row items-center gap-4 md:gap-8 text-center md:text-left">
                <motion.div 
                    initial={{ scale: 0 }} animate={{ scale: 1 }}
                    className="w-24 h-24 md:w-32 md:h-32 bg-white rounded-[2rem] shadow-2xl flex items-center justify-center border-[6px] border-slate-50 text-4xl md:text-5xl font-black text-slate-900"
                >
                    {adminData?.name?.charAt(0) || 'A'}
                </motion.div>
                <div className="md:pb-4">
                    <div className="flex items-center gap-2 justify-center md:justify-start">
                        <h1 className="text-3xl md:text-5xl font-black text-white italic uppercase tracking-tighter">
                            {adminData?.name || 'Admin'}
                        </h1>
                        <BadgeCheck className="text-blue-400" size={28} />
                    </div>
                    <div className="flex items-center gap-3 mt-1 opacity-80 justify-center md:justify-start">
                        <span className="bg-emerald-500 w-2 h-2 rounded-full animate-pulse"></span>
                        <p className="text-blue-100 font-bold text-[10px] md:text-xs uppercase tracking-[0.4em]">System Controller v2.0</p>
                    </div>
                </div>
            </div>
            <motion.button 
                whileHover={{ rotate: 180 }} transition={{ duration: 0.5 }}
                onClick={() => getAdminData()} 
                className="p-4 bg-white/10 text-white rounded-2xl hover:bg-white/20 backdrop-blur-md transition-all hidden md:block"
            >
                <RefreshCcw size={24} />
            </motion.button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-8">
          
          <div className="lg:col-span-4 space-y-6 order-2 lg:order-1">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-[2.5rem] p-6 md:p-8 shadow-xl shadow-slate-200/60 border border-white">
                <div className="flex items-center justify-between mb-8">
                    <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Authority Profile</h3>
                    <Shield size={16} className="text-slate-300" />
                </div>
                <div className="space-y-6">
                    <StatusItem icon={<Fingerprint size={18}/>} label="Auth Method" value="JWT Secure" color="text-slate-500" />
                    <StatusItem icon={<BadgeCheck size={18}/>} label="Access Level" value="Root Admin" color="text-slate-900" />
                    <StatusItem 
                        icon={<Info size={18}/>} 
                        label="Name Edit Log" 
                        value={`${changesUsed}/2 Used`} 
                        color={isNameDisabled ? "text-rose-500" : "text-blue-600"} 
                    />
                </div>
            </motion.div>

            <div className="bg-slate-900 rounded-[2.5rem] p-8 text-white relative overflow-hidden group shadow-2xl">
                <Zap className="absolute -right-8 -bottom-8 text-white/10 group-hover:text-blue-400/20 transition-all duration-700" size={200} />
                <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-4">Security Protocol</h3>
                <p className="text-xs text-slate-300 leading-relaxed font-bold relative z-10 italic">
                    "Critical changes require identity validation. Name changes are hard-locked after two successful modifications."
                </p>
            </div>
          </div>

          <div className="lg:col-span-8 order-1 lg:order-2">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
              className="bg-white rounded-[2.5rem] md:rounded-[3.5rem] p-6 md:p-12 shadow-2xl shadow-slate-300/50 border border-white">
              
              <form onSubmit={handleUpdate} className="space-y-10 md:space-y-14">
                
                <section>
                    <SectionHeader icon={<User size={22}/>} title="Identity Config" />
                    <div className="relative group max-w-lg">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] px-2 mb-3 block">Full Legal Admin Name</label>
                        <input 
                            type="text"
                            value={formData.name}
                            disabled={isNameDisabled}
                            onChange={(e) => setFormData({...formData, name: e.target.value})}
                            className="w-full bg-slate-50 border-2 border-slate-100 rounded-[1.25rem] py-5 px-8 outline-none focus:bg-white focus:border-slate-900 font-black text-slate-700 disabled:bg-slate-100 disabled:text-slate-400 transition-all shadow-inner text-lg"
                        />
                        {isNameDisabled && (
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-2 mt-4 px-2 text-rose-500 font-black text-[10px] uppercase italic">
                                <AlertTriangle size={14} /> Critical: Modification quota exceeded
                            </motion.div>
                        )}
                    </div>
                </section>

                <div className="h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent w-full" />

                <section className="space-y-8 md:space-y-12">
                    <SectionHeader icon={<Lock size={22}/>} title="Security Vault" />
                    
                    <div className="max-w-lg">
                        {/* Yahan toggleVisible nahi bheja gaya hai taaki eye icon na dikhe */}
                        <SecurityInput 
                            label="Current Identity Token (Password)"
                            type="password" 
                            value={formData.oldPassword}
                            onChange={(e) => setFormData({...formData, oldPassword: e.target.value})}
                            placeholder="Enter current password"
                            autoComplete="current-password" 
                        />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 items-start">
                        <div className="space-y-8">
                            <SecurityInput 
                                label="New Secure Key"
                                type={showPass.new ? "text" : "password"}
                                value={formData.newPassword}
                                onChange={(e) => setFormData({...formData, newPassword: e.target.value})}
                                toggleVisible={() => setShowPass({...showPass, new: !showPass.new})}
                                isVisible={showPass.new}
                                autoComplete="new-password"
                            />
                            
                            <div className="px-2">
                                <div className="flex justify-between items-center mb-3">
                                    <span className={`text-[10px] font-black uppercase tracking-wider ${strength.text}`}>Strength: {strength.label}</span>
                                    {strength.score >= 80 && <ShieldCheck size={16} className="text-emerald-500" />}
                                </div>
                                <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden shadow-inner">
                                    <motion.div initial={{ width: 0 }} animate={{ width: `${strength.score}%` }}
                                      className={`h-full ${strength.color} transition-all duration-700`} />
                                </div>
                            </div>
                        </div>

                        <div className="bg-slate-50/80 rounded-[2rem] p-6 md:p-8 border border-slate-100 backdrop-blur-sm">
                            <h4 className="text-[10px] font-black text-slate-400 uppercase mb-5 tracking-[0.25em]">Vault Requirements</h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 gap-4">
                                {requirements.map((req, i) => (
                                    <div key={i} className="flex items-center gap-3">
                                        {req.met ? (
                                            <div className="bg-emerald-100 p-1 rounded-full"><CheckCircle2 size={12} className="text-emerald-600" /></div>
                                        ) : (
                                            <div className="w-5 h-5 rounded-full border-2 border-slate-200" />
                                        )}
                                        <span className={`text-[11px] font-black uppercase tracking-tight ${req.met ? 'text-slate-800' : 'text-slate-300'}`}>{req.label}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="max-w-lg">
                        <SecurityInput 
                            label="Confirm New Identity Key"
                            type={showPass.confirm ? "text" : "password"}
                            value={formData.confirmPassword}
                            onChange={(e) => setFormData({...formData, confirmPassword: e.target.value})}
                            toggleVisible={() => setShowPass({...showPass, confirm: !showPass.confirm})}
                            isVisible={showPass.confirm}
                            autoComplete="new-password"
                        />
                        <AnimatePresence>
                            {formData.confirmPassword && (
                                <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                                    className={`mt-4 px-2 flex items-center gap-2 font-black text-[10px] uppercase italic ${passwordsMatch ? 'text-emerald-500' : 'text-rose-500'}`}>
                                    {passwordsMatch ? <CheckCircle2 size={14}/> : <AlertTriangle size={14}/>}
                                    {passwordsMatch ? "Keys Match Success" : "Key Mismatch Error"}
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </section>

                <button 
                  disabled={loading}
                  className="w-full bg-slate-900 hover:bg-black text-white py-6 md:py-8 rounded-[1.5rem] md:rounded-[2rem] font-black uppercase text-xs md:text-sm tracking-[0.5em] shadow-2xl shadow-slate-300 active:scale-[0.98] transition-all disabled:bg-slate-200 disabled:text-slate-400 flex items-center justify-center gap-3"
                >
                  {loading ? (
                    <RefreshCcw className="animate-spin" size={20} />
                  ) : (
                    "Authorize System Update"
                  )}
                </button>
              </form>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* --- Visual Components --- */

const SectionHeader = ({ icon, title }) => (
    <div className="flex items-center gap-4 mb-10">
        <div className="w-12 h-12 bg-slate-900 rounded-2xl flex items-center justify-center text-white shadow-xl rotate-3">
            {icon}
        </div>
        <h2 className="font-black text-slate-800 uppercase text-xl md:text-2xl italic tracking-tighter">{title}</h2>
    </div>
);

const StatusItem = ({ icon, label, value, color }) => (
    <div className="flex items-center justify-between border-b border-slate-50 pb-5 last:border-0">
        <div className="flex items-center gap-3 text-slate-400">
            <span className="p-2 bg-slate-50 rounded-lg">{icon}</span>
            <span className="text-[11px] font-black uppercase tracking-tight">{label}</span>
        </div>
        <span className={`text-[11px] font-black uppercase italic ${color}`}>{value}</span>
    </div>
);

const SecurityInput = ({ label, type, value, onChange, toggleVisible, isVisible, placeholder, autoComplete }) => (
  <div className="space-y-3">
    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.25em] px-2">{label}</label>
    <div className="relative group">
      <input 
        type={type}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete} 
        placeholder={placeholder || `••••••••`}
        className="w-full bg-slate-50 border-2 border-slate-100 rounded-[1.25rem] py-5 px-8 outline-none focus:bg-white focus:border-slate-900 font-black text-slate-700 text-base transition-all placeholder:text-slate-200 shadow-inner"
      />
      {/* Agar toggleVisible prop nahi bheji gayi toh eye icon nahi dikhega */}
      {toggleVisible && (
        <button 
          type="button"
          onClick={toggleVisible}
          className="absolute right-6 top-1/2 -translate-y-1/2 text-slate-300 hover:text-slate-900 transition-colors p-2"
        >
          {isVisible ? <EyeOff size={22} /> : <Eye size={22} />}
        </button>
      )}
    </div>
  </div>
);

export default AdminProfile;