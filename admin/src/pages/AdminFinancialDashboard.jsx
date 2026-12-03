import React, { useState, useEffect, useContext, useMemo } from 'react';
import { AppContext } from '../context/AppContext';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell  
} from 'recharts';
import { 
  TrendingUp, Wallet, ArrowDownRight, Activity, 
  PieChart, Loader2, RefreshCcw, ShieldCheck, 
  Zap, ArrowRight, DollarSign, Globe ,Clock 
} from 'lucide-react';

const AdminFinancialDashboard = () => {
  const { authAxios } = useContext(AppContext);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await authAxios.get('/admin/financial-summaryss');
      setData(res.data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const refundChartData = useMemo(() => 
    data?.summary?.refunds.map(r => ({ name: r._id, value: r.count })) || []
  , [data]);

  if (loading) return (
    <div className="h-screen flex items-center justify-center bg-[#0F172A]">
       <div className="relative">
         <div className="w-20 h-20 border-2 border-amber-500/20 rounded-full border-t-amber-500 animate-spin" />
         <Zap className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-amber-500 animate-pulse" size={24} />
       </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0F172A] text-slate-200 p-4 md:p-8 pb-32 relative overflow-hidden font-sans">
      
      {/* --- MESH BACKGROUND ORBS --- */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-amber-500/10 blur-[120px] rounded-full animate-pulse" />
        <div className="absolute bottom-[10%] right-[-10%] w-[600px] h-[600px] bg-indigo-500/10 blur-[150px] rounded-full" />
      </div>

      <div className="max-w-7xl mx-auto space-y-10 relative z-10">
        
        {/* HEADER */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
            <h1 className="text-4xl font-black text-white tracking-tighter">Finance <span className="text-amber-500">Pulse.</span></h1>
            <p className="text-slate-500 font-bold text-[10px] uppercase tracking-[0.4em] mt-2 flex items-center gap-2">
              <ShieldCheck size={14} className="text-emerald-500" /> Operational Intelligence Level 4
            </p>
          </motion.div>
          <motion.button 
            whileTap={{ scale: 0.9 }}
            onClick={fetchData} 
            className="group flex items-center gap-3 bg-white/5 backdrop-blur-xl border border-white/10 p-4 rounded-2xl hover:bg-white/10 transition-all"
          >
            <RefreshCcw size={18} className="text-amber-500 group-hover:rotate-180 transition-transform duration-700" />
            <span className="text-[10px] font-black uppercase tracking-widest">Sync Ledger</span>
          </motion.button>
        </div>

        {/* TOP STATS - GLOSSY CARDS */}
        {!data ? (
          <div className="p-12 text-center text-slate-400 font-bold">Unable to load financial summary.</div>
        ) : (
        <>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard 
            title="Lifetime Inflow" value={`₹${data.summary.totalInflow.toLocaleString()}`} 
            icon={Wallet} color="text-amber-500" glow="bg-amber-500/20" trend="+12.5%"
          />
          <StatCard 
            title="Total Deposits" value={data.summary.totalTransactions} 
            icon={Activity} color="text-blue-400" glow="bg-blue-400/20" trend="Live"
          />
          <StatCard 
            title="Pending Payouts" value={data.summary.refunds.find(r=>r._id==='pending')?.count || 0} 
            icon={Clock} color="text-rose-400" glow="bg-rose-400/20" trend="Action Required"
          />
          <StatCard 
            title="Settled Funds" value={`₹${data.summary.refunds.find(r=>r._id==='processed')?.totalAmount || 0}`} 
            icon={Zap} color="text-emerald-400" glow="bg-emerald-400/20" trend="Stable"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* MAIN CHART CARD */}
          <motion.div 
            initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}
            className="lg:col-span-2 bg-white/[0.03] backdrop-blur-3xl border border-white/10 rounded-[3rem] p-8 md:p-10 shadow-2xl relative overflow-hidden group"
          >
            <div className="flex justify-between items-center mb-10">
                <div>
                    <h3 className="text-xl font-black text-white">Cashflow Velocity</h3>
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1">365 Day Trajectory</p>
                </div>
                <div className="flex gap-2">
                    <div className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
                    <span className="text-[9px] font-black text-amber-500 uppercase tracking-widest">Real-time Feed</span>
                </div>
            </div>

            <div className="h-[400px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.chart}>
                  <defs>
                    <linearGradient id="glow" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="5 5" vertical={false} stroke="#ffffff05" />
                  <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fontSize: 9, fontWeight: 800, fill: '#64748b'}} dy={15} />
                  <YAxis axisLine={false} tickLine={false} tick={{fontSize: 9, fontWeight: 800, fill: '#64748b'}} />
                  <Tooltip 
                    contentStyle={{backgroundColor: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px', backdropFilter: 'blur(10px)'}} 
                    itemStyle={{color: '#f59e0b', fontSize: '12px', fontWeight: 'bold'}}
                  />
                  <Area type="monotone" dataKey="amount" stroke="#f59e0b" strokeWidth={4} fill="url(#glow)" dot={{ r: 4, fill: '#f59e0b', strokeWidth: 2, stroke: '#0F172A' }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            {/* Glass Shine Effect */}
            <div className="absolute top-0 -left-full w-1/2 h-full bg-gradient-to-r from-transparent via-white/5 to-transparent skew-x-[-25deg] group-hover:left-[150%] transition-all duration-1000" />
          </motion.div>

          {/* RIGHT SIDE: HEALTH & BAR CHART */}
          <motion.div 
            initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}
            className="space-y-8"
          >
            <div className="bg-white/[0.03] backdrop-blur-3xl border border-white/10 rounded-[3rem] p-8 shadow-2xl">
                <h3 className="text-sm font-black text-white uppercase tracking-widest mb-8 flex items-center gap-3">
                    <PieChart size={16} className="text-blue-400" /> Payout Distribution
                </h3>
                <div className="h-[220px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={refundChartData}>
                            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 8, fontWeight: 900, fill: '#94a3b8'}} />
                            <Tooltip cursor={{fill: 'rgba(255,255,255,0.05)'}} contentStyle={{display: 'none'}} />
                            <Bar dataKey="value" radius={[8, 8, 8, 8]} barSize={30}>
                                {refundChartData.map((entry, index) => (
                                    <Cell key={index} fill={entry.name === 'processed' ? '#10b981' : entry.name === 'rejected' ? '#f43f5e' : '#f59e0b'} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* SYSTEM INTEGRITY CARD */}
            <div className="bg-gradient-to-br from-indigo-600 to-violet-700 rounded-[2.5rem] p-8 text-white relative overflow-hidden group">
                <div className="relative z-10">
                    <h4 className="text-[10px] font-black uppercase tracking-[0.3em] opacity-60 mb-2">Liquidity Score</h4>
                    <p className="text-4xl font-black">98.2<span className="text-xl opacity-40">%</span></p>
                    <div className="mt-6 flex items-center justify-between">
                        <span className="text-[9px] font-black uppercase tracking-widest px-3 py-1 bg-white/20 rounded-full">Automated Audit</span>
                        <ArrowRight size={16} className="group-hover:translate-x-2 transition-transform" />
                    </div>
                </div>
                <Globe className="absolute right-[-20px] bottom-[-20px] opacity-10" size={150} />
            </div>
          </motion.div>
        </div>
        </>
        )}

      </div>
    </div>
  );
};

const StatCard = ({ title, value, icon: Icon, color, glow, trend }) => (
  <motion.div 
    whileHover={{ y: -8, scale: 1.02 }}
    className="bg-white/[0.03] backdrop-blur-3xl border border-white/10 p-8 rounded-[2.5rem] shadow-2xl relative overflow-hidden group"
  >
    <div className={`w-14 h-14 ${glow} rounded-2xl flex items-center justify-center mb-6 border border-white/10 group-hover:scale-110 transition-transform`}>
      <Icon size={24} className={color} />
    </div>
    <div className="space-y-1">
      <p className="text-[9px] font-black text-slate-500 uppercase tracking-[0.3em]">{title}</p>
      <h3 className="text-3xl font-black text-white tracking-tighter">{value}</h3>
    </div>
    <div className="mt-4 flex items-center gap-2">
        <span className={`text-[9px] font-black px-2 py-0.5 rounded-md ${color === 'text-rose-400' ? 'bg-rose-400/10 text-rose-400' : 'bg-emerald-400/10 text-emerald-400'}`}>
            {trend}
        </span>
    </div>
    {/* Shine Reflection */}
    <div className="absolute top-0 -left-full w-full h-full bg-gradient-to-r from-transparent via-white/[0.03] to-transparent skew-x-[-30deg] group-hover:left-[100%] transition-all duration-700" />
  </motion.div>
);

export default AdminFinancialDashboard;