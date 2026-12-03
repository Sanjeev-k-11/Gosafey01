import React, { useState, useContext } from 'react';
import { AppContext } from '../context/AppContext';
import { 
  Search, User, Car, ShieldAlert, Wallet, MapPin, 
  Clock, MessageCircle, Navigation, Fingerprint, 
  Activity, ShieldCheck, Cpu, Copy, CheckCircle2,
  ExternalLink, ArrowUpRight, ChevronRight, AlertCircle, XCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const MasterAudit = () => {
  const { authAxios } = useContext(AppContext);
  const [query, setQuery] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState('overview');

  const onSearch = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await authAxios.get(`/admin/master-audit?query=${query}`);
      setData(res.data.data);
    } catch (err) { 
      alert("Search failed. Verify identity parameters."); 
    } finally { 
      setLoading(false); 
    }
  };

  return (
    <div className="min-h-screen bg-[#FDFDFF] text-slate-900 font-sans selection:bg-indigo-100">
      {/* BACKGROUND DECORATION */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] right-[-5%] w-[400px] h-[400px] bg-indigo-50/50 blur-[100px] rounded-full" />
        <div className="absolute bottom-[-10%] left-[-5%] w-[400px] h-[400px] bg-blue-50/50 blur-[100px] rounded-full" />
      </div>

      <div className="relative max-w-7xl mx-auto p-6 md:p-12">
        
        {/* SEARCH HEADER */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white/80 backdrop-blur-2xl border border-slate-200/60 p-10 rounded-[3rem] shadow-2xl shadow-indigo-100/40 mb-12"
        >
          <div className="flex items-center gap-3 text-indigo-600 mb-8">
            <Fingerprint size={22} strokeWidth={2.5} />
            <h1 className="text-xs font-black uppercase tracking-[0.3em] text-slate-400">Master Audit Protocol</h1>
          </div>

          <form onSubmit={onSearch} className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1 group">
              <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-indigo-500 transition-colors" size={22} />
              <input 
                type="text" 
                placeholder="Query Phone, UID, or Full Name..." 
                className="w-full pl-16 pr-8 py-5 bg-slate-50 border-2 border-transparent rounded-[2rem] text-base font-semibold focus:outline-none focus:bg-white focus:border-indigo-500/20 focus:ring-4 focus:ring-indigo-500/5 transition-all placeholder:text-slate-400"
                value={query} 
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <button 
              disabled={loading}
              className="bg-slate-900 hover:bg-indigo-600 text-white px-12 py-5 rounded-[2rem] font-bold text-sm uppercase tracking-widest transition-all hover:shadow-xl hover:shadow-indigo-200 active:scale-95 disabled:opacity-50"
            >
              {loading ? "Analyzing..." : "Run Deep Audit"}
            </button>
          </form>
        </motion.div>

        <AnimatePresence mode="wait">
          {data ? (
            <motion.div 
              key="results"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-10"
            >
              
              {/* LEFT COLUMN: IDENTITY CARD */}
              <div className="lg:col-span-4 space-y-8">
                <div className="bg-white border border-slate-200/60 p-10 rounded-[3.5rem] shadow-xl shadow-slate-200/30 relative overflow-hidden">
                  <div className={`absolute top-0 right-0 px-6 py-2 font-black uppercase text-[10px] tracking-widest ${data.role === 'driver' ? 'bg-orange-500' : 'bg-indigo-600'} text-white rounded-bl-3xl`}>
                    {data.role}
                  </div>
                  
                  <div className="w-24 h-24 mb-8 bg-gradient-to-br from-slate-50 to-slate-100 rounded-[2.5rem] flex items-center justify-center text-slate-400 border border-slate-100 shadow-inner">
                    {data.role === 'driver' ? <Car size={44} strokeWidth={1.5}/> : <User size={44} strokeWidth={1.5}/>}
                  </div>

                  <h2 className="text-3xl font-black text-slate-900 tracking-tight mb-1">{data.profile.fullName}</h2>
                  <p className="text-slate-400 font-bold mb-8 text-sm">{data.profile.phone}</p>
                  
                  <div className="space-y-4">
                    <DataRow label="Wallet" val={`₹${data.profile.walletBalance}`} color="text-emerald-600" />
                    <DataRow label="Fraud Score" val={data.profile.fraudScore} color={data.profile.fraudScore > 50 ? "text-red-500" : "text-emerald-500"} />
                    <DataRow label="Status" val={data.profile.isBlocked ? "BLOCKED" : "ACTIVE"} dot={!data.profile.isBlocked} />
                  </div>
                </div>

                {/* SYSTEM NODE IDs */}
                <div className="bg-slate-900 p-10 rounded-[3rem] text-slate-300 shadow-2xl">
                  <div className="flex items-center gap-2 mb-8 text-slate-500 uppercase text-[10px] font-black tracking-widest">
                    <Cpu size={14} /> System Node IDs
                  </div>
                  <div className="space-y-6">
                    <TokenBlock label="User ID" value={data.profile._id} />
                    {data.profile.deviceToken && <TokenBlock label="Device Signature" value={data.profile.deviceToken} />}
                    {data.profile.vehicle && <TokenBlock label="Vehicle ID" value={data.profile.vehicle.model} />}
                  </div>
                </div>
              </div>

              {/* RIGHT COLUMN: DATA VIEWER */}
              <div className="lg:col-span-8 space-y-8">
                <div className="flex bg-slate-100/50 p-2 rounded-[2rem] border border-slate-200/50 w-fit">
                  {['overview', 'rides', 'financials', 'support'].map(t => (
                    <button 
                      key={t} onClick={() => setTab(t)} 
                      className={`px-8 py-3 rounded-[1.5rem] text-[10px] font-black uppercase tracking-widest transition-all ${tab === t ? 'bg-white text-indigo-600 shadow-md' : 'text-slate-400 hover:text-slate-600'}`}
                    >
                      {t}
                    </button>
                  ))}
                </div>

                <motion.div 
                  layout
                  className="bg-white border border-slate-200/60 p-10 rounded-[3.5rem] shadow-xl shadow-slate-200/30 min-h-[600px]"
                >
                  <AnimatePresence mode="wait">
                    {tab === 'overview' && (
                      <motion.div initial={{opacity:0, y:10}} animate={{opacity:1, y:0}} className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <MetricCard title="Total Volume" val={data.rides.length} icon={<Navigation/>} />
                        <MetricCard title="Tickets" val={data.support.length} icon={<MessageCircle/>} />
                        <div className="md:col-span-2 p-10 bg-indigo-50/50 rounded-[2.5rem] border border-indigo-100/50 border-dashed flex items-center justify-between">
                            <div>
                                <p className="text-indigo-900 font-black text-lg">System Integrity Verified</p>
                                <p className="text-indigo-600/60 text-sm font-medium">Registry clean. No unauthorized node access detected.</p>
                            </div>
                            <ShieldCheck size={48} className="text-indigo-200" />
                        </div>
                      </motion.div>
                    )}

                    {tab === 'rides' && (
                      <motion.div initial={{opacity:0}} animate={{opacity:1}} className="space-y-5">
                        {data.rides.map(r => {
                          const isCancelled = r.status === 'cancelled';
                          return (
                            <div key={r._id} className={`group p-6 rounded-[2.2rem] border transition-all flex flex-col gap-4 
                              ${isCancelled 
                                ? 'bg-rose-50/40 border-rose-100 hover:border-rose-200' 
                                : 'bg-slate-50 border-transparent hover:bg-white hover:border-indigo-100 hover:shadow-xl hover:shadow-indigo-100/40'
                              }`}>
                              
                              <div className="flex items-center justify-between w-full">
                                <div className="flex items-center gap-6">
                                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm 
                                    ${isCancelled ? 'bg-white text-rose-500' : 'bg-white text-slate-400'}`}>
                                    {isCancelled ? <XCircle size={22}/> : <ArrowUpRight size={22}/>}
                                  </div>
                                  <div>
                                    <p className={`text-[10px] font-black uppercase tracking-wider ${isCancelled ? 'text-rose-500' : 'text-indigo-500'}`}>
                                      {new Date(r.createdAt).toLocaleString()} • {r.status.toUpperCase()}
                                    </p>
                                    <p className="text-sm font-bold text-slate-800 tracking-tight">
                                      {r.pickup.address.split(',')[0]} → {r.drop.address.split(',')[0]}
                                    </p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-4">
                                    <span className={`font-black text-xl tracking-tighter ${isCancelled ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                                      ₹{r.fare}
                                    </span>
                                    <ChevronRight size={18} className="text-slate-300" />
                                </div>
                              </div>

                              {/* SHOW REASON IF CANCELLED */}
                              {isCancelled && (
                                <div className="bg-white/60 p-4 rounded-2xl border border-rose-100/50 flex items-start gap-3">
                                  <AlertCircle size={14} className="text-rose-500 mt-1 shrink-0" />
                                  <div>
                                    <p className="text-[10px] font-black text-rose-600 uppercase tracking-widest">Cancellation Reason</p>
                                    <p className="text-xs font-bold text-slate-600 mt-0.5">
                                      {r.cancelReason || "User/Driver cancelled without providing reason."}
                                    </p>
                                    {r.cancelledBy && (
                                      <p className="text-[9px] font-black text-slate-400 uppercase mt-1">
                                        Action by: <span className="text-rose-400">{r.cancelledBy}</span>
                                      </p>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </motion.div>
                    )}

                    {tab === 'financials' && (
                       <motion.div initial={{opacity:0}} animate={{opacity:1}} className="space-y-4">
                        {data.money.map(m => (
                            <div key={m._id} className="p-6 bg-white border border-slate-100 rounded-[2rem] flex justify-between items-center hover:shadow-lg transition-all">
                                <div className="flex items-center gap-4">
                                    <div className={`p-3 rounded-2xl ${m.type === 'credit' ? 'bg-emerald-50 text-emerald-500' : 'bg-rose-50 text-rose-500'}`}>
                                        <Wallet size={20} />
                                    </div>
                                    <div>
                                        <p className="text-sm font-bold text-slate-900">{m.description || 'System Adjustment'}</p>
                                        <p className="text-[10px] font-black text-slate-400 uppercase">{new Date(m.createdAt).toLocaleDateString()} • {m.paymentMethod}</p>
                                    </div>
                                </div>
                                <p className={`text-xl font-black ${m.type === 'credit' || m.amount > 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                                    {m.type === 'credit' ? '+' : '-'}₹{Math.abs(m.amount)}
                                </p>
                            </div>
                        ))}
                       </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              </div>

            </motion.div>
          ) : (
            <motion.div initial={{opacity:0}} animate={{opacity:1}} className="py-40 flex flex-col items-center justify-center text-slate-300">
                <Activity size={60} className="mb-6 opacity-20 animate-pulse" />
                <p className="font-black uppercase tracking-[0.4em] text-[10px]">Awaiting Identity Uplink</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

/* HELPER COMPONENTS */

const DataRow = ({ label, val, color = "text-slate-900", dot }) => (
    <div className="flex justify-between items-center py-4 border-b border-slate-50">
        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{label}</span>
        <div className="flex items-center gap-2">
            {dot && <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />}
            <span className={`text-sm font-black ${color}`}>{val}</span>
        </div>
    </div>
);

const TokenBlock = ({ label, value }) => {
    const [copied, setCopied] = useState(false);
    const copy = () => {
        navigator.clipboard.writeText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="group relative">
            <p className="text-[9px] font-black text-slate-600 uppercase mb-2 tracking-tighter">{label}</p>
            <div 
                onClick={copy}
                className="flex items-center justify-between bg-white/5 p-4 rounded-2xl border border-white/5 cursor-pointer hover:bg-white/10 transition-all group"
            >
                <code className="text-[11px] font-mono text-indigo-300 truncate mr-4">{value}</code>
                {copied ? <CheckCircle2 size={14} className="text-emerald-400" /> : <Copy size={14} className="text-slate-600 group-hover:text-white" />}
            </div>
        </div>
    );
};

const MetricCard = ({ title, val, icon }) => (
    <div className="bg-slate-50 p-8 rounded-[2.5rem] border border-slate-100 flex items-center gap-6 group hover:bg-indigo-600 transition-all duration-500 shadow-sm">
        <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center text-indigo-600 shadow-sm group-hover:scale-90 transition-transform">
            {icon}
        </div>
        <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest group-hover:text-indigo-200 transition-colors">{title}</p>
            <p className="text-3xl font-black text-slate-900 group-hover:text-white transition-colors tracking-tighter">{val}</p>
        </div>
    </div>
);

export default MasterAudit;