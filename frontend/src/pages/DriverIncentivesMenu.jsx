import React, { useContext, useEffect, useState } from "react";
import { AppContext } from "../context/AppContext";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Trophy, Zap, Target, Wallet, Play, CheckCircle2, 
  History, ArrowRight, Loader2, Gift, Sparkles, 
  Clock, Calendar, Lock, ChevronRight
} from "lucide-react";
import toast from "react-hot-toast";

const DriverIncentivesMenu = () => {
  const { authAxios, setDriver } = useContext(AppContext);
  const [incentives, setIncentives] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("active"); // "active" | "history"
  const [actionLoading, setActionLoading] = useState(null);

  const fetchData = async () => {
    try {
      const [incRes, histRes] = await Promise.all([
        authAxios.get("/ride/driver-incentives"),
        authAxios.get("/ride/incentive-history")
      ]);
      if (incRes.data.success) setIncentives(incRes.data.incentives);
      if (histRes?.data?.success) setHistory(histRes.data.history);
    } catch (err) {
      console.error("Fetch Error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

   const handleAction = async (id, actionType) => {
    setActionLoading(id);
    try {
      const endpoint = actionType === 'activate' ? '/ride/activate-incentive' : '/ride/claim-incentive';
      const { data } = await authAxios.post(endpoint, { incentiveId: id });
      
      if (data.success) {
        toast.success(data.message);
        fetchData(); 
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Action failed");
    } finally { 
      setActionLoading(null); 
    }
  };

  if (loading) return (
    <div className="h-screen bg-white flex flex-col items-center justify-center gap-4">
      <Loader2 className="animate-spin text-emerald-600" size={40} />
      <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.3em]">Syncing Rewards...</p>
    </div>
  );

  const totalBonusWon = history.reduce((acc, curr) => acc + curr.amount, 0);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 pb-32 font-sans">
      <div className="max-w-xl mx-auto p-6 space-y-8">
        
        {/* --- HEADER --- */}
        <header className="pt-8 flex justify-between items-center">
          <motion.div initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }}>
            <h1 className="text-4xl font-black italic tracking-tighter uppercase leading-none text-slate-900">
              Bonus <span className="text-emerald-600">Hub</span>
            </h1>
            <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest mt-2 flex items-center gap-2">
               <Sparkles size={12} className="text-amber-500" /> Active Rewards Engine
            </p>
          </motion.div>
          <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center border border-slate-200 shadow-sm">
            <Trophy className="text-amber-500" size={24} />
          </div>
        </header>

        {/* --- TAB SWITCHER --- */}
        <div className="flex bg-slate-200/50 p-1.5 rounded-3xl border border-slate-200 shadow-inner">
           <button 
            onClick={() => setActiveTab("active")}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl text-[10px] font-black uppercase transition-all duration-300 ${activeTab === 'active' ? 'bg-white text-emerald-600 shadow-md' : 'text-slate-500'}`}
           >
             <Zap size={14} fill={activeTab === 'active' ? "currentColor" : "none"} /> Challenges
           </button>
           <button 
            onClick={() => setActiveTab("history")}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl text-[10px] font-black uppercase transition-all duration-300 ${activeTab === 'history' ? 'bg-white text-emerald-600 shadow-md' : 'text-slate-500'}`}
           >
             <History size={14} /> My History
           </button>
        </div>

        {/* --- TAB CONTENT --- */}
        <AnimatePresence mode="wait">
          {activeTab === "active" ? (
            <motion.div 
              key="active" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              {incentives.map((item) => (
                <IncentiveCard 
                    key={item.id} 
                    item={item} 
                    onAction={handleAction} 
                    isLoading={actionLoading === item.id} 
                />
              ))}
              {incentives.length === 0 && <EmptyState message="No live challenges today" />}
            </motion.div>
          ) : (
            <motion.div 
              key="history" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              <div className="bg-emerald-600 text-white p-6 rounded-[2.5rem] mb-6 flex items-center justify-between shadow-xl shadow-emerald-600/20">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-white/20 rounded-xl">
                        <Wallet size={24} />
                    </div>
                    <div>
                        <p className="text-[10px] font-black uppercase opacity-80">Total Bonus Earned</p>
                        <h2 className="text-3xl font-black italic tracking-tighter">₹{totalBonusWon}</h2>
                    </div>
                  </div>
                  <History className="opacity-30" size={40} />
              </div>
              {history.map((h, idx) => (
                <HistoryLog key={h._id} log={h} index={idx} />
              ))}
              {history.length === 0 && <EmptyState message="Your winnings will appear here" />}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

const IncentiveCard = ({ item, onAction, isLoading }) => {
  const isAchieved = item.status === 'achieved';
  const isClaimed = item.status === 'claimed';
  const isActive = item.status === 'active';
  const isNotStarted = item.status === 'not_started';

  const progressPercent = Math.min((item.currentProgress / item.target) * 100, 100);

  return (
    <div className={`relative overflow-hidden bg-white border-2 rounded-[2.5rem] p-7 transition-all duration-500 ${
        isAchieved ? 'border-emerald-500 shadow-lg shadow-emerald-500/10' : 
        isActive ? 'border-amber-400 shadow-md' : 'border-slate-100 shadow-sm'
    }`}>
      {/* Subtle Visual background flare */}
      <div className={`absolute -right-10 -top-10 w-40 h-40 blur-[80px] rounded-full opacity-20 ${isAchieved ? 'bg-emerald-500' : isActive ? 'bg-amber-500' : 'bg-slate-300'}`} />

      <div className="flex justify-between items-start mb-6 relative z-10">
        <div className="flex items-center gap-4">
          <div className={`p-4 rounded-2xl ${isAchieved || isClaimed ? 'bg-emerald-600 text-white shadow-lg' : 'bg-slate-100 text-slate-400 border border-slate-200'}`}>
            {isClaimed ? <CheckCircle2 /> : isAchieved ? <Trophy /> : <Target />}
          </div>
          <div>
            <h3 className="text-xl font-black uppercase italic tracking-tight text-slate-900 leading-none mb-1">{item.title}</h3>
            <div className="flex items-center gap-2">
                <p className="text-emerald-600 font-black text-xs">₹{item.reward} Reward</p>
                <div className="w-1.5 h-1.5 bg-slate-200 rounded-full"></div>
                <p className="text-slate-400 text-[9px] font-black uppercase">{item.target} Ride Target</p>
            </div>
          </div>
        </div>
      </div>

      {!isNotStarted && !isClaimed && (
        <div className="space-y-4 mb-8 relative z-10">
            <div className="flex justify-between items-end">
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Live Progress</span>
                <span className="text-sm font-black italic text-slate-900">{item.currentProgress} <span className="text-slate-300">/ {item.target}</span></span>
            </div>
            <div className="h-3 bg-slate-100 rounded-full overflow-hidden p-0.5 border border-slate-200">
                <motion.div 
                    initial={{ width: 0 }} 
                    animate={{ width: `${progressPercent}%` }}
                    transition={{ duration: 1, ease: "easeOut" }}
                    className={`h-full rounded-full ${isAchieved ? 'bg-emerald-500' : 'bg-amber-500'}`}
                />
            </div>
        </div>
      )}

      <div className="relative z-10">
        {isNotStarted && (
          <button 
            onClick={() => onAction(item.id, 'activate')}
            disabled={isLoading}
            className="w-full bg-slate-900 text-white py-4 rounded-[1.5rem] font-black uppercase text-xs flex items-center justify-center gap-2 hover:bg-emerald-600 transition-all active:scale-95 shadow-lg shadow-slate-200"
          >
            {isLoading ? <Loader2 className="animate-spin" size={16}/> : <><Play size={16} fill="currentColor"/> Activate Challenge</>}
          </button>
        )}

        {isActive && (
          <div className="w-full bg-amber-50 py-4 rounded-[1.5rem] text-center border border-amber-200 flex items-center justify-center gap-3">
             <div className="w-2 h-2 bg-amber-500 rounded-full animate-ping"></div>
             <p className="text-[10px] font-black text-amber-600 uppercase tracking-[0.2em]">Rides are being tracked</p>
          </div>
        )}

        {isAchieved && (
          <button 
            onClick={() => onAction(item.id, 'claim')}
            disabled={isLoading}
            className="w-full bg-emerald-600 text-white py-4 rounded-[1.5rem] font-black uppercase text-xs flex items-center justify-center gap-2 shadow-xl shadow-emerald-200 active:scale-95 transition-all"
          >
            {isLoading ? <Loader2 className="animate-spin" size={16}/> : <><Wallet size={16}/> Add to Wallet</>}
          </button>
        )}

        {isClaimed && (
          <div className="flex items-center justify-center gap-2 py-3 text-emerald-600 bg-emerald-50 rounded-2xl border border-emerald-100">
              <CheckCircle2 size={16} />
              <p className="text-[10px] font-black uppercase tracking-[0.2em]">Bonus Claimed Successfully</p>
          </div>
        )}
      </div>
    </div>
  );
};

const HistoryLog = ({ log, index }) => (
    <motion.div 
      initial={{ opacity: 0, x: -10 }} 
      animate={{ opacity: 1, x: 0 }} 
      transition={{ delay: index * 0.05 }}
      className="bg-white p-5 rounded-[2rem] border border-slate-100 shadow-sm flex items-center justify-between group hover:border-emerald-200 transition-all"
    >
      <div className="flex items-center gap-4">
         <div className="w-10 h-10 bg-slate-50 rounded-full flex items-center justify-center text-slate-400 border border-slate-100 group-hover:text-emerald-600 transition-colors">
            <Calendar size={18} />
         </div>
         <div>
            <h4 className="font-black text-sm uppercase tracking-tight truncate max-w-[150px] text-slate-800">{log.incentive?.title || "Milestone Bonus"}</h4>
            <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">
                {new Date(log.createdAt).toLocaleDateString()} • {new Date(log.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
            </p>
         </div>
      </div>
      <div className="text-right">
         <p className="text-[9px] font-black text-emerald-500/60 uppercase mb-1 italic">Paid</p>
         <p className="text-lg font-black italic text-emerald-600">+₹{log.amount}</p>
      </div>
    </motion.div>
);

const EmptyState = ({ message }) => (
  <div className="text-center py-20 bg-white rounded-[3rem] border-2 border-dashed border-slate-200 flex flex-col items-center">
    <div className="bg-slate-50 p-6 rounded-full mb-4">
        <Gift className="text-slate-300" size={48} />
    </div>
    <p className="text-slate-400 font-black uppercase text-[10px] tracking-widest">{message}</p>
  </div>
);

export default DriverIncentivesMenu;