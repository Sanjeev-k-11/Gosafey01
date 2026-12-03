import React from "react";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  Scale,
  FileText,
  ShieldAlert,
  ChevronLeft,
  Zap,
  Gavel,
  ShieldCheck,
  AlertCircle,
  Clock,
  ArrowRight
} from "lucide-react";
import { useNavigate } from "react-router-dom";

const TermsAndConditions = () => {
  const navigate = useNavigate();

  const sections = [
    {
      title: "01. Service Protocol",
      icon: <Zap size={22} />,
      color: "text-blue-600",
      bg: "bg-blue-50",
      content: "GoSafe Ride is a pure technology aggregator. We facilitate the neural link between independent Captains and passengers. We do not own vehicles or provide direct transit."
    },
    {
      title: "02. Captain Autonomy",
      icon: <Scale size={22} />,
      color: "text-indigo-600",
      bg: "bg-indigo-50",
      content: "You operate as a sovereign independent contractor. GoSafe Ride provides the interface; you provide the skill, vehicle, and insurance. No employment bond is created."
    },
    {
      title: "03. Growth Phase Sync",
      icon: <Clock size={22} />,
      color: "text-amber-600",
      bg: "bg-amber-50",
      content: "As a 'Growing Phase' platform, system optimizations are frequent. We are not liable for transient GPS drifts or wallet sync latencies during active development."
    },
    {
      title: "04. Liability Shield",
      icon: <ShieldCheck size={22} />,
      color: "text-emerald-600",
      bg: "bg-emerald-50",
      content: "Operational liability sits strictly with the Captain. GoSafe Ride and its owners are held harmless from any on-road incidents, property damage, or third-party disputes."
    },
    {
      title: "05. Fiscal Integrity",
      icon: <FileText size={22} />,
      color: "text-slate-600",
      bg: "bg-slate-100",
      content: "Platform fees are algorithmically calculated. We reserve the right to audit and hold payouts if system manipulation or 'Ghost Rides' are detected via telemetry."
    },
    {
      title: "06. Conduct Directive",
      icon: <ShieldAlert size={22} />,
      color: "text-red-600",
      bg: "bg-red-50",
      content: "Harassment or safety violations trigger immediate terminal deactivation. Manipulation of location data is a breach of federal digital integrity protocols."
    },
    {
      title: "07. Indemnification",
      icon: <AlertCircle size={22} />,
      color: "text-slate-900",
      bg: "bg-slate-200",
      content: "YOU AGREE TO INDEMNIFY AND HOLD GOSAFE RIDE HARMLESS FROM ANY CLAIMS, LOSSES, OR DAMAGES ARISING OUT OF YOUR USE OF THE CAPTAIN CONSOLE OR VEHICULAR OPERATIONS."
    },
    {
      title: "08. Legal Jurisdiction",
      icon: <Gavel size={22} />,
      color: "text-black",
      bg: "bg-gray-200",
      content: "Disputes are settled via private binding arbitration. These protocols are governed by the specific laws of the platform's registration jurisdiction."
    }
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 pb-32 font-sans selection:bg-blue-200 overflow-x-hidden">
      
      {/* GLOSSY BACKGROUND ORBS */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-[-10%] right-[-10%] w-[60%] h-[60%] bg-blue-100/40 blur-[120px] rounded-full" />
        <div className="absolute bottom-[10%] left-[-5%] w-[40%] h-[40%] bg-emerald-100/30 blur-[100px] rounded-full" />
      </div>

      <div className="relative z-10 max-w-5xl mx-auto px-6 pt-16">

        {/* PREMIUM NAV BAR */}
        <nav className="flex items-center justify-between mb-20">
          <motion.button
            whileHover={{ x: -5 }}
            onClick={() => navigate(-1)}
            className="group flex items-center gap-3 text-sm font-black uppercase tracking-widest text-slate-400 hover:text-blue-600 transition-colors"
          >
            <div className="p-3 bg-white rounded-2xl shadow-sm group-hover:shadow-md transition-all">
                <ChevronLeft size={20} />
            </div>
            Back to Console
          </motion.button>
          
          <div className="px-6 py-2 bg-white/60 backdrop-blur-md border border-white rounded-full shadow-sm">
             <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">Protocol v1.0.4-Beta</span>
          </div>
        </nav>

        {/* TITLE SECTION */}
        <header className="mb-20 text-center md:text-left">
            <motion.div 
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                className="inline-flex items-center gap-2 px-4 py-1.5 bg-blue-50 text-blue-600 rounded-full mb-6"
            >
                <ShieldCheck size={14} />
                <span className="text-[10px] font-black uppercase tracking-widest">Legal Architecture</span>
            </motion.div>
            <h1 className="text-6xl md:text-7xl font-black tracking-tighter text-slate-900 leading-[0.9] italic uppercase mb-8">
                CAPTAIN<br/>
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">PROTOCOLS.</span>
            </h1>
            <p className="text-xl text-slate-500 font-medium max-w-2xl leading-relaxed">
                Fundamental guidelines for the <span className="text-slate-900 font-black">GoSafe Ride</span> ecosystem. 
                Read carefully before system synchronization.
            </p>
        </header>

        {/* GLOSSY CARDS GRID */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {sections.map((section, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.05 }}
              className="group relative"
            >
              {/* Card Body */}
              <div className="h-full bg-white/40 backdrop-blur-2xl border border-white/80 p-10 rounded-[3.5rem] shadow-[0_15px_40px_rgba(0,0,0,0.03)] hover:shadow-[0_25px_60px_rgba(0,0,0,0.08)] transition-all duration-500 hover:-translate-y-2">
                
                <div className="flex justify-between items-start mb-8">
                    <div className={`w-14 h-14 rounded-[1.5rem] ${section.bg} ${section.color} flex items-center justify-center shadow-inner transition-transform group-hover:scale-110 duration-500`}>
                        {section.icon}
                    </div>
                    <ArrowRight className="text-slate-200 group-hover:text-blue-500 transition-colors" size={24} />
                </div>

                <h3 className="text-2xl font-black text-slate-900 italic uppercase tracking-tighter mb-4">
                  {section.title}
                </h3>
                
                <p className="text-slate-500 leading-relaxed font-semibold text-sm">
                  {section.content}
                </p>

                {/* Glossy inner glow border */}
                <div className="absolute inset-0 rounded-[3.5rem] border-[1.5px] border-white/50 pointer-events-none" />
              </div>
            </motion.div>
          ))}
        </div>

        {/* FINAL GLOSSY FOOTER */}
        <footer className="mt-32">
            <motion.div 
                initial={{ scale: 0.95, opacity: 0 }}
                whileInView={{ scale: 1, opacity: 1 }}
                viewport={{ once: true }}
                className="relative overflow-hidden bg-slate-900 rounded-[4rem] p-16 text-center shadow-2xl"
            >
                {/* Background Decoration */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/20 blur-[100px] rounded-full" />
                <div className="absolute bottom-0 left-0 w-64 h-64 bg-emerald-500/10 blur-[100px] rounded-full" />

                <div className="relative z-10">
                    <div className="w-20 h-20 bg-emerald-500 text-white rounded-[2rem] flex items-center justify-center mx-auto mb-10 shadow-xl shadow-emerald-500/20 rotate-12">
                        <CheckCircle2 size={40} />
                    </div>
                    <h2 className="text-4xl md:text-5xl font-black italic uppercase tracking-tighter text-white mb-6">
                        Agreement <span className="text-emerald-400 underline decoration-white/20">Authenticated</span>
                    </h2>
                    <p className="text-slate-400 max-w-xl mx-auto mb-12 text-lg font-medium leading-relaxed">
                        Accessing the GoSafe Ride platform indicates your complete digital signature 
                        and legal obligation to these operational protocols.
                    </p>
                    
                    <div className="flex flex-col md:flex-row items-center justify-center gap-4 text-white/40 font-black text-[10px] uppercase tracking-[0.4em]">
                        <span>Last Updated: Jan 06, 2026</span>
                        <span className="hidden md:block opacity-20">•</span>
                        <span>Official Captain Console v1.0</span>
                    </div>
                </div>
            </motion.div>
            
            <div className="text-center mt-12 mb-10">
                <p className="text-[10px] font-black text-slate-300 uppercase tracking-[0.5em]">
                    &copy; 2026 GoSafe Ride Logistics • System Secure
                </p>
            </div>
        </footer>
      </div>
    </div>
  );
};

export default TermsAndConditions;