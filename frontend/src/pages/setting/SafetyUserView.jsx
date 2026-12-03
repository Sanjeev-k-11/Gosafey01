import React, { useContext, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ShieldCheck, Lock, Zap, ArrowRight, 
  ShieldAlert, Clock, CheckCircle2, RefreshCcw 
} from 'lucide-react';
import { AppContext } from '../../context/AppContext';
import { useNavigate } from "react-router-dom";

const SafetyUserView = () => {
  const { authAxios } = useContext(AppContext);
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchAppInfo = async () => {
      try {
        const { data } = await authAxios.get('/user/info');
        if (data.success) {
          setDetails(data.data);
        }
      } catch (err) {
        console.error("Failed to load security protocols");
      } finally {
        setLoading(false);
      }
    };
    fetchAppInfo();
  }, [authAxios]);

  if (loading) return (
    <div className="h-screen flex flex-col items-center justify-center bg-white">
      <motion.div 
        animate={{ rotate: 360 }} 
        transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
      >
        <RefreshCcw size={40} className="text-amber-500" />
      </motion.div>
      <p className="mt-4 text-[10px] font-black uppercase tracking-[0.3em] text-slate-400">Syncing Safety Vault...</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-white pb-24 font-sans selection:bg-amber-100">
      
      <div className="max-w-7xl mx-auto px-6 md:px-10 pt-12 space-y-24">
        
        {/* 1. HERO SECTION (High-Contrast Premium Look) */}
        <section className="relative group overflow-hidden">
          <div className="absolute inset-0 bg-slate-900 rounded-[3.5rem] md:rounded-[5rem]" />
          <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/10 blur-[130px] rounded-full -mr-32 -mt-32" />
          
          <div className="relative z-10 p-10 md:p-24 flex flex-col lg:flex-row gap-16 items-center">
            <div className="flex-1 space-y-10 text-center lg:text-left">
              <motion.div 
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="inline-flex items-center gap-3 px-6 py-2 bg-white/5 border border-white/10 rounded-full"
              >
                <ShieldCheck size={16} className="text-amber-500" />
                <span className="text-[10px] font-black uppercase tracking-[0.5em] text-amber-500">
                  Encrypted Trust System
                </span>
              </motion.div>

              <h2 className="text-5xl md:text-8xl font-black italic tracking-tighter text-white leading-[0.8]">
                Safety is our <br />
                <span className="text-amber-500">Core Logic.</span>
              </h2>

              <p className="text-slate-400 text-lg md:text-2xl font-medium leading-relaxed max-w-2xl mx-auto lg:mx-0">
                {details?.safetyAndPrivacy || "Our platform uses military-grade encryption and real-time monitoring to ensure your journey is protected at every turn."}
              </p>

              <div className="flex items-center justify-center lg:justify-start gap-5 text-slate-500 border-t border-white/5 pt-8">
                <Clock size={18} />
                <span className="text-[11px] font-black uppercase tracking-[0.3em]">
                    Last Protocol Audit: {details?.policyLastUpdated ? new Date(details.policyLastUpdated).toLocaleDateString() : 'Active 24/7'}
                </span>
              </div>
            </div>

            <motion.div 
              initial={{ opacity: 0, scale: 0.8, rotate: -10 }}
              whileInView={{ opacity: 1, scale: 1, rotate: 0 }}
              className="hidden lg:flex w-72 h-72 rounded-[5rem] bg-gradient-to-br from-amber-400 to-amber-600 items-center justify-center shadow-[0_0_80px_rgba(245,158,11,0.2)]"
            >
              <Lock size={100} className="text-slate-950" />
            </motion.div>
          </div>
        </section>

        {/* 2. ATTRACTIVE PROTOCOLS GRID */}
        <section className="space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 px-4">
            <div className="space-y-3">
                <h3 className="text-xs font-black uppercase tracking-[0.4em] text-amber-600 italic">Live Systems Running</h3>
                <p className="text-5xl font-black tracking-tight text-slate-900">Security Layers</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <AnimatePresence>
              {details?.safetyPrivacyProtocols?.map((protocol, i) => (
                <motion.div 
                  key={i}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  whileHover={{ y: -12, scale: 1.02 }}
                  className="relative group bg-white p-10 rounded-[3.5rem] border border-slate-100/80 shadow-[0_20px_50px_rgba(0,0,0,0.03)] hover:shadow-[0_40px_80px_rgba(0,0,0,0.08)] transition-all duration-500 overflow-hidden"
                >
                  {/* Subtle hover background glow */}
                  <div className="absolute inset-0 bg-gradient-to-br from-amber-50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                  
                  <div className="relative z-10">
                    <div className="w-16 h-16 bg-slate-50 rounded-[1.8rem] flex items-center justify-center mb-10 group-hover:bg-slate-900 group-hover:rotate-[360deg] transition-all duration-700 shadow-inner">
                      <CheckCircle2 size={26} className="text-slate-300 group-hover:text-amber-500 transition-colors" />
                    </div>
                    
                    <div className="space-y-4">
                        <span className="text-[9px] font-black uppercase tracking-[0.3em] text-amber-600 opacity-0 group-hover:opacity-100 transition-all transform translate-y-2 group-hover:translate-y-0">
                            Active Security
                        </span>
                        <h4 className="text-[15px] font-black text-slate-800 uppercase tracking-tight italic leading-snug">
                          "{protocol}"
                        </h4>
                    </div>
                    
                    {/* Bottom Progress Bar Decoration */}
                    <div className="mt-10 h-[3px] w-8 bg-slate-100 rounded-full group-hover:w-full group-hover:bg-amber-500 transition-all duration-700" />
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </section>

        {/* 3. SOS FOOTER ACTION */}
        <section className="bg-amber-500 rounded-[4rem] p-10 md:p-16 flex flex-col md:flex-row items-center justify-between gap-10 shadow-[0_30px_100px_rgba(245,158,11,0.25)] border border-amber-400/20">
          <div className="flex flex-col md:flex-row items-center gap-8">
            <div className="w-20 h-20 bg-slate-900 rounded-[2rem] flex items-center justify-center text-amber-500 shadow-2xl">
                <ShieldAlert size={36} />
            </div>
            <div className="text-center md:text-left">
                <h3 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tighter italic">Emergency Assistance</h3>
                <p className="text-slate-800 font-bold text-sm uppercase tracking-[0.2em] mt-1 opacity-80">Our specialized SOS hub is available 24/7</p>
            </div>
          </div>
          
          <motion.button 
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => navigate("/setting5/safety")} 
            className="w-full md:w-auto bg-slate-900 text-white px-12 py-6 rounded-[2rem] font-black uppercase text-xs tracking-[0.3em] flex items-center justify-center gap-5 hover:bg-slate-800 transition-all shadow-2xl"
          >
            Launch Safety Hub <ArrowRight size={20} className="text-amber-500" /> 
          </motion.button>
        </section>

      </div>
    </div>
  );
};

export default SafetyUserView;