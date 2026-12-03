import React, { useContext, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ShieldCheck, Zap, Plus, Trash2, 
  Save, Loader2, Lock, Terminal,
  RefreshCcw, AlertCircle, Info
} from 'lucide-react';
import { AppContext } from '../context/AppContext';
import toast from 'react-hot-toast';

const PrivacyApp = () => {
  const { authAxios } = useContext(AppContext);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
   // 1. STATE MANAGEMENT
  const [formData, setFormData] = useState({
    safetyAndPrivacy: "",
    safetyPrivacyProtocols: [""], // Dynamic array of strings
    policyLastUpdated: new Date()
  });

  // 2. INITIAL FETCH
  useEffect(() => {
    const fetchPrivacyData = async () => {
      try {
        const { data } = await authAxios.get('/admin/info');
        if (data.success && data.data) {
          setFormData({
            safetyAndPrivacy: data.data.safetyAndPrivacy || "",
            safetyPrivacyProtocols: data.data.safetyPrivacyProtocols || [""],
            policyLastUpdated: data.data.policyLastUpdated || new Date()
          });
        }
      } catch (err) {
        toast.error("Failed to sync security database");
      } finally {
        setFetching(false);
      }
    };
    fetchPrivacyData();
  }, [authAxios]);

  // --- DYNAMIC LIST HANDLERS ---
  const handleProtocolChange = (index, value) => {
    const updated = [...formData.safetyPrivacyProtocols];
    updated[index] = value;
    setFormData({ ...formData, safetyPrivacyProtocols: updated });
  };

  const addProtocol = () => {
    setFormData({ ...formData, safetyPrivacyProtocols: [...formData.safetyPrivacyProtocols, ""] });
  };

  const removeProtocol = (index) => {
    const updated = formData.safetyPrivacyProtocols.filter((_, i) => i !== index);
    setFormData({ ...formData, safetyPrivacyProtocols: updated.length ? updated : [""] });
  };

  // --- SAVE HANDLER ---
 const handleDeploy = async () => {
    setLoading(true);
    
    // Send as plain object, not FormData
    const payload = {
      safetyAndPrivacy: formData.safetyAndPrivacy,
      safetyPrivacyProtocols: formData.safetyPrivacyProtocols 
    };

    try {
      // Axios will automatically set Content-Type to application/json
      const res = await authAxios.post('/admin/Privicyedit', payload); 
      if (res.data.success) {
        toast.success("Security Protocols Deployed Successfully!");
        setFormData(prev => ({...prev, policyLastUpdated: new Date()}));
      }
    } catch (err) {
      toast.error("Deployment Failed: " + (err.response?.data?.message || "Server Error"));
    } finally {
      setLoading(false);
    }
};

  if (fetching) return (
    <div className="h-screen bg-white flex flex-col items-center justify-center">
      <Loader2 className="animate-spin text-indigo-600 mb-4" size={40} />
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em] italic animate-pulse">Initializing Safety Logic...</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAFAFB] pb-20 font-sans selection:bg-indigo-100">
      
      {/* HEADER SECTION */}
      <div className="bg-slate-900 text-white pt-20 pb-36 px-6 lg:px-12 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/10 blur-[120px] rounded-full -mr-20 -mt-20" />
        
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-10 relative z-10">
          <div className="space-y-4">
            <div className="flex items-center gap-3 text-indigo-400">
              <Terminal size={18} />
              <span className="text-[11px] font-black uppercase tracking-[0.5em]">Trust Infrastructure</span>
            </div>
            <h1 className="text-6xl font-black tracking-tighter italic">Safety & <span className="text-indigo-500">Privacy</span></h1>
            <p className="text-slate-400 font-bold text-xs uppercase tracking-widest">
               Last Protocol Update: {new Date(formData.policyLastUpdated).toLocaleString()}
            </p>
          </div>

          <motion.button 
            whileTap={{ scale: 0.96 }}
            onClick={handleDeploy}
            disabled={loading}
            className="group bg-indigo-600 hover:bg-white text-white hover:text-indigo-900 px-10 py-5 rounded-[2.5rem] font-black uppercase text-xs flex items-center gap-4 transition-all shadow-2xl shadow-indigo-500/30"
          >
            {loading ? <RefreshCcw className="animate-spin" /> : <Save size={22} />} 
            Deploy Security Update
          </motion.button>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 lg:px-12 -mt-24 grid grid-cols-1 gap-10 relative z-20">
        
        {/* NARRATIVE CONTROL */}
        <section className="bg-white rounded-[4rem] p-10 lg:p-16 shadow-xl shadow-slate-200/50 border border-slate-100 space-y-10">
          <div className="flex items-center gap-4 border-b border-slate-50 pb-8">
            <div className="p-4 bg-indigo-50 rounded-3xl text-indigo-600">
              <Lock size={28} />
            </div>
            <div>
              <h2 className="text-sm font-black uppercase tracking-[0.3em] text-slate-900">Core Safety Narrative</h2>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">This text builds user trust in the hero section</p>
            </div>
          </div>

          <textarea 
            placeholder="Describe your commitment to user safety and data encryption..."
            className="w-full p-10 bg-slate-50 rounded-[3rem] outline-none font-medium text-slate-600 min-h-[220px] border-2 border-transparent focus:border-indigo-100 transition-all text-lg leading-relaxed italic"
            value={formData.safetyAndPrivacy}
            onChange={e => setFormData({...formData, safetyAndPrivacy: e.target.value})}
          />
        </section>

        {/* PROTOCOLS CONTROL */}
        <section className="bg-white rounded-[4rem] p-10 lg:p-16 shadow-xl shadow-slate-200/50 border border-slate-100 space-y-12">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <div className="p-4 bg-amber-50 rounded-3xl text-amber-500">
                <Zap size={28} />
              </div>
              <h2 className="text-sm font-black uppercase tracking-[0.3em] text-slate-900">Live Safety Protocols</h2>
            </div>
            <button 
              onClick={addProtocol}
              className="flex items-center gap-2 px-6 py-3 bg-slate-900 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-indigo-600 transition-all"
            >
              <Plus size={16} /> Add Protocol
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <AnimatePresence mode="popLayout">
              {formData.safetyPrivacyProtocols.map((p, i) => (
                <motion.div 
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  key={i} 
                  className="relative group bg-slate-50 p-6 rounded-[2.5rem] border border-slate-100 hover:border-indigo-200 transition-all"
                >
                  <button 
                    onClick={() => removeProtocol(i)}
                    className="absolute -top-2 -right-2 p-3 bg-red-500 text-white rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                  >
                    <Trash2 size={16}/>
                  </button>
                  
                  <div className="flex items-center gap-4">
                    <span className="text-[10px] font-black text-slate-300">0{i+1}</span>
                    <input 
                      placeholder="e.g., 24/7 SOS Emergency Button"  
                      className="w-full bg-transparent font-black text-xs uppercase tracking-tight outline-none placeholder:text-slate-300" 
                      value={p} 
                      onChange={e => handleProtocolChange(i, e.target.value)} 
                    />
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </section>

        {/* GUIDANCE FOOTER */}
        <div className="flex items-center justify-center gap-6 text-slate-400">
           <Info size={16} />
           <p className="text-[10px] font-black uppercase tracking-[0.2em]">Deployment updates the global neural trust architecture across all users.</p>
        </div>

      </div>
    </div>
  );
};

export default PrivacyApp;