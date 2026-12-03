import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
  HelpCircle, 
  MessageSquareText, 
  ShieldAlert, 
  History, 
  ChevronRight, 
  Search,
  HeadphonesIcon,
  LifeBuoy
} from 'lucide-react';

const HelpAll = () => {
  const navigate = useNavigate();

  const supportActions = [
    {
      title: "Self-Help Center",
      desc: "Browse FAQs and learn how our safety features work",
      icon: <HelpCircle size={24} />,
      route: "/helpcenters",
      color: "bg-blue-50 text-blue-600",
      badge: "Fastest"
    },
    {
      title: "Report an Issue",
      desc: "Found a bug? Problem with your payment or app crash?",
      icon: <MessageSquareText size={24} />,
      route: "/Report",
      color: "bg-amber-50 text-amber-600",
      badge: "Admin Review"
    },
    {
      title: "Trip Complaints",
      desc: "Issues with driver behavior, overcharging, or route",
      icon: <ShieldAlert size={24} />,
      route: "/complaint",
      color: "bg-red-50 text-red-600",
      badge: "High Priority"
    },
    {
      title: "Support History",
      desc: "Track the status of your reported tickets and issues",
      icon: <History size={24} />,
      route: "/support",
      color: "bg-emerald-50 text-emerald-600",
      badge: "Tracking"
    }
  ];

  return (
    <div className="min-h-screen bg-[#FAFAFB] text-slate-900 pb-32 font-sans">
      <div className="max-w-xl mx-auto p-6 space-y-8">
        
        {/* --- HEADER --- */}
        <header className="pt-10 space-y-2">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-slate-900 text-white rounded-xl">
               <LifeBuoy size={20} />
            </div>
            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400">Customer Care</p>
          </div>
          <h1 className="text-4xl font-black italic tracking-tighter uppercase leading-tight">
            How can we <br /> 
            <span className="text-amber-500">Assist You?</span>
          </h1>
        </header>

        {/* --- MAIN CARDS --- */}
        <div className="space-y-4">
          {supportActions.map((item, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              onClick={() => navigate(item.route)}
              className="bg-white p-6 rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.02)] border border-slate-100 flex items-center justify-between cursor-pointer group active:scale-95 transition-all"
            >
              <div className="flex items-center gap-5">
                <div className={`p-4 rounded-[1.5rem] ${item.color} shadow-inner group-hover:scale-110 transition-transform`}>
                   {item.icon}
                </div>
                <div className="space-y-1">
                   <div className="flex items-center gap-2">
                      <h3 className="font-black text-sm uppercase tracking-tight text-slate-800">{item.title}</h3>
                      <span className="text-[8px] font-black uppercase px-2 py-0.5 bg-slate-100 text-slate-400 rounded-full">{item.badge}</span>
                   </div>
                   <p className="text-[10px] text-slate-400 font-bold leading-relaxed max-w-[180px]">{item.desc}</p>
                </div>
              </div>
              <div className="p-2 bg-slate-50 rounded-xl text-slate-300 group-hover:text-amber-500 group-hover:bg-amber-50 transition-all">
                <ChevronRight size={18} />
              </div>
            </motion.div>
          ))}
        </div>

        {/* --- EMERGENCY BANNER --- */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="bg-slate-900 rounded-[3rem] p-8 text-white relative overflow-hidden shadow-2xl"
        >
           <div className="relative z-10 space-y-4">
              <div className="flex items-center gap-2 text-amber-400">
                 <ShieldAlert size={16} />
                 <p className="text-[10px] font-black uppercase tracking-widest">SOS & Safety</p>
              </div>
              <h2 className="text-xl font-black uppercase italic tracking-tight">Need Immediate Help?</h2>
              <p className="text-[10px] text-slate-400 font-bold leading-relaxed max-w-[200px]">
                If you are in an emergency or feel unsafe during a live ride, call our 24/7 dedicated safety line.
              </p>
              <button className="flex items-center gap-3 bg-white text-slate-900 px-6 py-3 rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-xl active:scale-90 transition-all">
                 <HeadphonesIcon size={16} /> Call Agent Now
              </button>
           </div>
           
           {/* Decorative Background Icon */}
           <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
              <LifeBuoy size={180} />
           </div>
        </motion.div>

        {/* --- FOOTER INFO --- */}
        <div className="text-center pt-4">
           <p className="text-[9px] text-slate-300 font-black uppercase tracking-[0.4em]">Help System v2.0.4</p>
        </div>

      </div>
    </div>
  );
};

export default HelpAll;