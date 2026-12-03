import React, { useContext, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Laptop, Globe, ShieldCheck, Bike, Users,
  Cpu, Target, Zap, Mail, ChevronLeft,
  ArrowRight, Info, Award
} from 'lucide-react';
import { AppContext } from '../../context/AppContext';
import { useNavigate } from 'react-router-dom';

const AppDetails = () => {
  const { authAxios } = useContext(AppContext);
  const navigate = useNavigate();
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAppInfo = async () => {
      try {
        // Calling the public info route
        const { data } = await authAxios.get('/user/info');
        if (data.success) {
          setDetails(data.data);
        }
      } catch (err) {
        console.error("Failed to load app intelligence");
      } finally {
        setLoading(false);
      }
    };
    fetchAppInfo();
  }, [authAxios]);

  if (loading) return (
    <div className="h-screen bg-white flex items-center justify-center">
      <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }}>
        <Zap size={40} className="text-amber-500" />
      </motion.div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAFAFB] pb-20 font-sans selection:bg-amber-100 relative overflow-hidden mt-6">

      {/* Dynamic Background Glows */}
      <div className="fixed top-0 left-0 w-full h-full pointer-events-none z-0">
        <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] bg-amber-200/20 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] bg-blue-200/20 blur-[120px] rounded-full" />
      </div>

      <div className="max-w-6xl mx-auto p-6 lg:p-10 space-y-20 relative z-10">

        {/* --- HEADER --- */}
        <header className="flex items-center justify-between">
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => navigate(-1)}
            className="p-4 bg-white rounded-2xl shadow-sm border border-slate-100 text-slate-400 hover:text-slate-900 transition-all"
          >
            <ChevronLeft size={24} />
          </motion.button>

          <div className="flex flex-col items-end">
            <h1 className="text-xl font-black italic text-slate-900 tracking-tighter">GoRide <span className="text-amber-500">Intelligence</span></h1>
            <div className="h-1 w-6 bg-amber-500 rounded-full mt-1" />
          </div>
        </header>

        {/* --- HERO SECTION --- */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            whileInView={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            <span className="px-4 py-2 bg-slate-900 text-amber-400 rounded-full text-[10px] font-black uppercase tracking-[0.3em]">System v{details?.version || '2.0'}</span>
            <h2 className="text-6xl font-black tracking-tighter text-slate-900 leading-[0.9]">
              Moving the world <br />
              <span className="text-amber-500">at edge speed.</span>
            </h2>
            <p className="text-slate-500 text-lg font-medium leading-relaxed">
              {details?.description || "Rapido is a high-performance orchestration engine designed to bridge the gap between human intent and physical destination."}
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            whileInView={{ opacity: 1, scale: 1 }}
            className="relative"
          >
            <div className="bg-white rounded-[3.5rem] p-3 shadow-2xl shadow-slate-200 border border-white">
              <img
                src={details?.overviewImage || "https://images.unsplash.com/photo-1614064641938-3bbee52942c7?q=80&w=2070&auto=format&fit=crop"}
                alt="Core Architecture"
                className="rounded-[3rem] w-full h-[350px] object-cover"
              />
              <div className="absolute -bottom-6 -left-6 bg-slate-900 text-white p-8 rounded-[2.5rem] shadow-2xl">
                <Cpu className="text-amber-500 mb-2" size={32} />
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Architecture</p>
                <p className="text-xl font-bold italic">Neural Routing</p>
              </div>
            </div>
          </motion.div>
        </section>

        {/* --- STATS HIGHLIGHTS --- */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {details?.highlights?.map((h, i) => (
            <StatPill key={i} text={h} index={i} />
          ))}
        </div>

        {/* --- VISION & MISSION --- */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <VisionCard
            title="Our Vision"
            text={details?.vision}
            icon={Target}
            color="amber"
          />
          <VisionCard
            title="Our Mission"
            text={details?.mission}
            icon={Zap}
            color="blue"
          />
        </div>

        {/* --- NETWORKING FEATURES --- */}
        <section className="space-y-10">
          <div className="text-center">
            <h3 className="text-[11px] font-black uppercase tracking-[0.4em] text-slate-400 mb-2">Capabilities</h3>
            <p className="text-3xl font-black tracking-tight">Platform Core Protocols</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {details?.features?.map((f, i) => (
              <FeatureCard key={i} label={f.label} sub={f.subLabel} />
            ))}
          </div>
        </section>

        {/* --- FOUNDERS SECTION --- */}
        <section className="space-y-12">
          <div className="flex items-end justify-between px-4">
            <h3 className="text-2xl font-black tracking-tight">The Visionaries</h3>
            <Award className="text-amber-500" size={32} />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            {details?.founders?.map((founder, i) => (
              <FounderCard key={i} founder={founder} />
            ))}
          </div>
        </section>

        {/* --- CONTACT FOOTER --- */}
        <footer className="bg-white rounded-[3rem] p-10 border border-slate-100 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="flex items-center gap-6">
            <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center border border-slate-100">
              <Mail className="text-amber-500" />
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Support Core</p>
              <p className="text-xl font-bold text-slate-900">{details?.supportEmail || 'support@rapido.com'}</p>
            </div>
            
          </div>
          <button
  onClick={() => window.location.href = `mailto:${details?.supportEmail}`}
  className="bg-slate-900 text-white px-8 py-4 rounded-2xl font-black uppercase text-[10px] tracking-widest flex items-center gap-3"
>
  Contact Center <ArrowRight size={16} className="text-amber-500" />
</button>

        </footer>

      </div>
    </div>
  );
};

// --- SUB COMPONENTS ---

const StatPill = ({ text, index }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    whileInView={{ opacity: 1, y: 0 }}
    transition={{ delay: index * 0.1 }}
    className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex items-center gap-4"
  >
    <div className="w-2 h-2 bg-amber-500 rounded-full animate-pulse" />
    <span className="text-sm font-black text-slate-800 uppercase tracking-tight">{text}</span>
  </motion.div>
);

const VisionCard = ({ title, text, icon: Icon, color }) => (
  <motion.div
    whileHover={{ y: -5 }}
    className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-xl shadow-slate-200/40 relative overflow-hidden"
  >
    <div className={`absolute top-0 right-0 w-32 h-32 bg-${color}-500/5 blur-3xl -mr-10 -mt-10`} />
    <Icon className={`text-${color}-500 mb-6`} size={40} />
    <h3 className="text-2xl font-black text-slate-900 mb-4 tracking-tight italic">{title}</h3>
    <p className="text-slate-500 leading-relaxed font-medium">
      {text || "Defining the future of transportation through data and design."}
    </p>
  </motion.div>
);

const FeatureCard = ({ label, sub }) => (
  <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 hover:border-amber-200 transition-colors group">
    <div className="w-12 h-12 bg-slate-50 rounded-xl flex items-center justify-center text-slate-400 group-hover:bg-amber-500 group-hover:text-slate-900 transition-all mb-6">
      <Globe size={20} />
    </div>
    <p className="text-sm font-black text-slate-900 uppercase tracking-tight mb-1">{label}</p>
    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{sub}</p>
  </div>
);

const FounderCard = ({ founder }) => (
  <div className="group relative">
    <div className="bg-white rounded-[3.5rem] p-6 border border-slate-100 shadow-sm flex flex-col md:flex-row items-center gap-8 transition-all hover:shadow-2xl hover:shadow-slate-200 hover:-translate-y-2">
      <div className="w-40 h-40 shrink-0">
        <img
          src={founder.image || "https://via.placeholder.com/200"}
          className="w-full h-full object-cover rounded-[2.5rem] shadow-lg grayscale group-hover:grayscale-0 transition-all duration-700"
        />
      </div>
      <div className="space-y-3">
        <h4 className="text-2xl font-black text-slate-900 tracking-tight italic">{founder.name}</h4>
        <p className="text-[10px] font-black text-amber-500 uppercase tracking-[0.3em]">{founder.role}</p>
        <p className="text-xs text-slate-400 font-medium leading-relaxed italic line-clamp-3">
          {founder.bio}
        </p>
      </div>
    </div>
  </div>
);

export default AppDetails;