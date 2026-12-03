import React, { useState, useEffect, useContext } from "react";
import { AppContext } from "../context/AppContext";
import { motion, AnimatePresence } from "framer-motion";
import { 
  ArrowLeft, Calendar, MapPin, CheckCircle2, XCircle, 
  Car, Package, ChevronRight, Search, Filter, 
  IndianRupee, Clock, Zap, TrendingUp, Wallet
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

const DriverHistory = () => {
  const navigate = useNavigate();
  const { authAxios, isAuthLoading } = useContext(AppContext);
  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        setLoading(true);
        const res = await authAxios.get("/ride/driver-history");
        if (res.data.success) {
          setRides(res.data.history || []);
        }
      } catch (err) {
        toast.error("Failed to sync records");
      } finally {
        setLoading(false);
      }
    };
    if (!isAuthLoading) fetchHistory();
  }, [authAxios, isAuthLoading]);

  // FIX: Total money calculation (Only count 'completed' rides)
  const totalNetEarnings = rides
    .filter(ride => ride.status === 'completed')
    .reduce((acc, curr) => acc + (curr.driverEarnings || 0), 0);

  const filteredRides = rides.filter(r => {
    if (filter === "all") return true;
    return r.status === filter;
  });

  const getStatusStyle = (status) => {
    switch (status) {
      case 'completed': return "bg-white text-emerald-600 border-emerald-100 shadow-emerald-100/50";
      case 'cancelled': return "bg-white text-rose-500 border-rose-100 shadow-rose-100/50";
      default: return "bg-white text-amber-500 border-amber-100 shadow-amber-100/50";
    }
  };

  if (loading) return (
    <div className="h-screen bg-slate-950 flex flex-col items-center justify-center gap-4">
      <motion.div 
        animate={{ rotate: 360 }} 
        transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
        className="w-12 h-12 border-2 border-indigo-500/20 border-t-indigo-500 rounded-full"
      />
      <p className="text-[10px] text-slate-500 font-black uppercase tracking-[0.4em]">Decrypting Ledger</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 pb-20 font-sans overflow-x-hidden relative">
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-indigo-600/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-blue-600/10 blur-[120px] rounded-full" />
      </div>

      <div className="relative z-10 max-w-2xl mx-auto px-6 pt-10 space-y-8">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-5">
            <button onClick={() => navigate(-1)} className="p-4 bg-white/5 backdrop-blur-2xl border border-white/10 rounded-[1.5rem] shadow-2xl active:scale-90 transition-all">
              <ArrowLeft size={20} />
            </button>
            <div>
              <h1 className="text-3xl font-black italic tracking-tighter uppercase leading-none">Journal</h1>
              <p className="text-[9px] font-black text-indigo-400 uppercase tracking-[0.3em] mt-1">Ride History Database</p>
            </div>
          </div>
          <div className="p-4 bg-indigo-500 rounded-3xl shadow-lg shadow-indigo-500/20">
            <Clock size={20} className="text-white" />
          </div>
        </header>

        {/* --- STATS OVERVIEW --- */}
        <div className="bg-white/5 backdrop-blur-3xl border border-white/10 rounded-[3rem] p-8 shadow-2xl flex items-center justify-between">
            <div className="space-y-1">
                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Lifetime Runs</p>
                <h2 className="text-4xl font-black italic text-white leading-none">{rides.length}</h2>
            </div>
            <div className="h-12 w-[1px] bg-white/10" />
            <div className="text-right space-y-1">
                <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest">Total Net Profit</p>
                <h2 className="text-4xl font-black italic text-emerald-400 leading-none">
                    ₹{totalNetEarnings.toLocaleString()}
                </h2>
            </div>
        </div>

        <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2">
            {['all', 'completed', 'cancelled'].map((f) => (
                <button 
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`px-6 py-3 rounded-full text-[10px] font-black uppercase tracking-widest border transition-all ${filter === f ? 'bg-white text-slate-900 border-white shadow-lg' : 'bg-white/5 text-slate-400 border-white/10'}`}
                >
                    {f}
                </button>
            ))}
        </div>

        <div className="space-y-5 pb-10">
          <AnimatePresence mode="popLayout">
            {filteredRides.map((ride, idx) => {
              // Logic for individual card amount
              const displayAmount = ride.status === 'completed' 
                ? (ride.driverEarnings || (ride.fare - (ride.adminCommissionEarned || 0))) 
                : 0;

              return (
                <motion.div 
                  key={ride._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="group bg-white/5 backdrop-blur-2xl border border-white/10 p-6 rounded-[2.8rem] hover:bg-white/[0.08] transition-all relative overflow-hidden shadow-xl"
                >
                  <div className="absolute top-6 right-6">
                      <div className={`px-4 py-1.5 rounded-full text-[8px] font-black uppercase tracking-widest border-2 shadow-sm ${getStatusStyle(ride.status)}`}>
                          {ride.status}
                      </div>
                  </div>

                  <div className="flex items-start gap-5">
                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 shadow-2xl ${ride.status === 'completed' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>
                      {ride.isParcel ? <Package size={24} /> : <Car size={24} />}
                    </div>
                    
                    <div className="flex-1 overflow-hidden space-y-4">
                      <div className="space-y-1">
                          <p className="text-[10px] font-black text-slate-500 uppercase tracking-tighter">
                              {new Date(ride.createdAt).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
                          </p>
                          <h3 className={`text-2xl font-black italic tracking-tighter leading-none ${ride.status === 'completed' ? 'text-white' : 'text-slate-500'}`}>
                            ₹{displayAmount}
                          </h3>
                      </div>

                      <div className="space-y-3 relative">
                          <div className="flex items-center gap-3">
                              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
                              <p className="text-[11px] font-bold text-slate-300 truncate tracking-tight">{ride.pickup?.address?.split(',')[0]}</p>
                          </div>
                          <div className="flex items-center gap-3">
                              <div className="w-1.5 h-1.5 rounded-full bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.5)]" />
                              <p className="text-[11px] font-bold text-slate-300 truncate tracking-tight">{ride.drop?.address?.split(',')[0]}</p>
                          </div>
                      </div>

                      <div className="pt-4 border-t border-white/5 flex items-center gap-6">
                          <div className="flex items-center gap-1.5">
                              <Zap size={10} className="text-indigo-400" />
                              <p className="text-[9px] font-black text-slate-500 uppercase">Gross: ₹{ride.fare}</p>
                          </div>
                          {ride.status === 'completed' && (
                            <div className="flex items-center gap-1.5">
                                <TrendingUp size={10} className="text-rose-400" />
                                <p className="text-[9px] font-black text-slate-500 uppercase">Fee: ₹{ride.adminCommissionEarned || 0}</p>
                            </div>
                          )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>

          {filteredRides.length === 0 && (
            <div className="py-20 text-center space-y-4 bg-white/5 rounded-[3rem] border border-dashed border-white/10">
                <Search size={40} className="mx-auto text-slate-700" />
                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">No matching records found</p>
            </div>
          )}
        </div>
      </div>

      <footer className="fixed bottom-8 left-1/2 -translate-x-1/2 w-fit px-8 py-4 bg-white/10 backdrop-blur-3xl border border-white/20 rounded-full shadow-2xl z-20">
         <p className="text-[8px] font-black text-indigo-400 uppercase tracking-[0.5em] text-center">Encrypted Ledger Session</p>
      </footer>
    </div>
  );
};

export default DriverHistory;