import React, { useEffect, useState, useContext } from 'react';
import { AppContext } from '../context/AppContext';
import Map, { Source, Layer } from 'react-map-gl';
import { 
  Flame, Clock, TrendingUp, Map as MapIcon, Loader2, 
  Wallet, Navigation, Calendar, BarChart3, Zap,
  ChevronRight, Activity, Percent, ArrowLeft, History,
  ArrowUpRight, ListChecks
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN;

const DriverStats = () => {
  const navigate = useNavigate();
  const { authAxios } = useContext(AppContext);
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchInsights = async () => {
      try {
        const res = await authAxios.get("/ride/driver-insights");
        if (res.data.success) setInsights(res.data);
      } catch (err) {
        console.error("Insights error", err);
      } finally {
        setLoading(false);
      }
    };
    fetchInsights();
  }, [authAxios]);

  if (loading) return (
    <div className="h-screen bg-white flex flex-col items-center justify-center gap-4">
      <div className="relative">
        <Loader2 className="animate-spin text-indigo-600" size={48} />
        <Zap className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-indigo-500" size={16}/>
      </div>
      <p className="text-[10px] text-slate-400 font-black uppercase tracking-[0.3em]">Building Your Report</p>
    </div>
  );

  const perf = insights?.performance;
  // We limit the history display to the latest entry or current week for the summary
  const history = insights?.history || [];

  return (
    <div className="min-h-screen bg-[#FDFDFD] text-slate-900 pb-32 font-sans overflow-x-hidden">
      
      {/* --- PREMIUM GLOSSY HEADER --- */}
      <header className="sticky top-0 z-20 bg-white/80 backdrop-blur-xl border-b border-slate-100 px-6 py-4">
        <div className="max-w-xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-4">
                <button onClick={() => navigate(-1)} className="p-2.5 bg-white shadow-sm border border-slate-100 rounded-2xl active:scale-90 transition-all">
                    <ArrowLeft size={20} className="text-slate-600" />
                </button>
                <div>
                    <h1 className="text-xl font-black italic tracking-tighter text-slate-800 leading-none uppercase">Analytics</h1>
                    <p className="text-[9px] font-black text-indigo-500 uppercase tracking-widest mt-1">Captain Command</p>
                </div>
            </div>
            <button 
                onClick={() => navigate('/driver-history')} 
                className="p-2.5 bg-slate-900 text-white rounded-2xl shadow-lg active:scale-90 transition-all"
            >
                <History size={18} />
            </button>
        </div>
      </header>

      <div className="max-w-xl mx-auto p-5 space-y-6">

        {/* --- MAIN PROFIT CARD --- */}
        <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-slate-900 border border-slate-800 rounded-[3rem] p-8 shadow-2xl relative overflow-hidden group"
        >
            <div className="relative z-10">
                <div className="flex items-center gap-2 mb-3">
                    <div className="p-2 bg-indigo-500/20 rounded-xl">
                        <Wallet size={14} className="text-indigo-400" />
                    </div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Net Profit (Take Home)</p>
                </div>
                <h1 className="text-6xl font-black tracking-tighter text-white italic">
                    ₹{perf?.netProfit || 0}
                </h1>
                
                <div className="mt-8 flex items-center gap-4">
                    <div className="flex-1 px-5 py-4 bg-white/5 rounded-[1.8rem] border border-white/10 backdrop-blur-md">
                        <p className="text-[8px] text-slate-500 font-black uppercase tracking-widest mb-1">Gross Billing</p>
                        <p className="text-lg font-black text-white italic">₹{perf?.totalEarnings || 0}</p>
                    </div>
                    <div className="flex-1 px-5 py-4 bg-rose-500/10 rounded-[1.8rem] border border-rose-500/20 backdrop-blur-md">
                        <p className="text-[8px] text-rose-400 font-black uppercase tracking-widest mb-1">System Fee</p>
                        <p className="text-lg font-black text-rose-500 italic">-₹{perf?.platformFees || 0}</p>
                    </div>
                </div>
            </div>
            {/* Glossy Overlay */}
            <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-indigo-600/20 blur-[80px] rounded-full" />
        </motion.div>

        {/* --- PERIODIC STATS --- */}
        <section className="grid grid-cols-3 gap-3">
            {[
                { label: 'Today', val: perf?.today?.earnings, icon: BarChart3, color: 'text-indigo-600' },
                { label: 'This Week', val: perf?.week?.earnings, icon: Calendar, color: 'text-blue-600' },
                { label: 'This Month', val: perf?.month?.earnings, icon: TrendingUp, color: 'text-emerald-600' }
            ].map((stat, i) => (
                <div key={i} className="bg-white border border-slate-100 p-5 rounded-[2rem] active:scale-95 transition-all shadow-sm">
                    <stat.icon size={16} className={`${stat.color} mb-4`} />
                    <p className="text-[9px] text-slate-400 font-black uppercase tracking-tighter">{stat.label}</p>
                    <h3 className="text-xl font-black text-slate-800 italic">₹{stat.val || 0}</h3>
                </div>
            ))}
        </section>

        {/* --- NAVIGATION TO HISTORY --- */}
        <button 
            onClick={() => navigate('/driver-history')}
            className="w-full bg-indigo-50 border border-indigo-100 p-6 rounded-[2.5rem] flex items-center justify-between group active:scale-[0.98] transition-all"
        >
            <div className="flex items-center gap-4">
                <div className="p-3 bg-indigo-600 text-white rounded-2xl shadow-indigo-200 shadow-lg">
                    <ListChecks size={20} />
                </div>
                <div className="text-left">
                    <h4 className="font-black text-indigo-900 uppercase text-sm tracking-tight">View Full Ride History</h4>
                    <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest mt-0.5">Detailed Ledger & Receipts</p>
                </div>
            </div>
            <ArrowUpRight size={24} className="text-indigo-600 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
        </button>

        {/* --- PERFORMANCE METRICS --- */}
        <div className="grid grid-cols-2 gap-4">
            <div className="bg-white border border-slate-100 p-6 rounded-[2.5rem] shadow-sm relative overflow-hidden">
                <div className="flex items-center gap-2 mb-4">
                    <Navigation size={14} className="text-blue-500" />
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Efficiency</span>
                </div>
                <h4 className="text-3xl font-black text-slate-800 italic">{perf?.efficiency || 0}</h4>
                <p className="text-[9px] text-slate-400 font-bold uppercase mt-1">Income Per KM</p>
            </div>
            <div className="bg-white border border-slate-100 p-6 rounded-[2.5rem] shadow-sm">
                <div className="flex items-center gap-2 mb-4">
                    <Percent size={14} className="text-amber-500" />
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Commission</span>
                </div>
                <h4 className="text-3xl font-black text-amber-600 italic">{perf?.avgRate || 25}%</h4>
                <p className="text-[9px] text-slate-400 font-bold uppercase mt-1">Platform Cut</p>
            </div>
        </div>

        {/* --- HEATMAP SECTION --- */}
        <section className="space-y-4">
            <div className="flex items-center justify-between px-2">
                <h3 className="text-[11px] font-black uppercase tracking-[0.2em] text-slate-400">Heatmap: High Demand</h3>
                <div className="flex items-center gap-1 bg-white px-3 py-1.5 rounded-full border border-slate-100 shadow-sm">
                    <div className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse" />
                    <span className="text-[9px] font-black uppercase text-slate-800">Live Radar</span>
                </div>
            </div>
            <div className="h-80 w-full rounded-[3rem] overflow-hidden border-4 border-white shadow-2xl relative">
                <Map
                    initialViewState={{
                        longitude: insights?.heatmapData?.features?.[0]?.geometry.coordinates[0] || 77.5946,
                        latitude: insights?.heatmapData?.features?.[0]?.geometry.coordinates[1] || 12.9716,
                        zoom: 12
                    }}
                    mapboxAccessToken={MAPBOX_TOKEN}
                    mapStyle="mapbox://styles/mapbox/dark-v11"
                    style={{ width: "100%", height: "100%" }}
                >
                    {insights?.heatmapData && (
                        <Source type="geojson" data={insights.heatmapData}>
                            <Layer id="heatmap" type="heatmap" paint={{
                                'heatmap-weight': 1, 'heatmap-intensity': 3, 'heatmap-radius': 35,
                                'heatmap-color': [
                                    'interpolate', ['linear'], ['heatmap-density'],
                                    0, 'rgba(0, 0, 0, 0)', 0.2, 'rgba(79, 70, 229, 0.4)', 0.5, '#F59E0B', 1, '#EF4444'
                                ],
                            }} />
                        </Source>
                    )}
                </Map>
            </div>
        </section>

        {/* --- WEEKLY PERFORMANCE (Limited to 1 Week Summary) --- */}
        {history.length > 0 && (
            <section className="space-y-3">
                <div className="flex items-center justify-between px-2">
                    <h3 className="text-[11px] font-black uppercase tracking-[0.2em] text-slate-400">Current Week Performance</h3>
                    <div className="p-1 bg-indigo-50 rounded-lg">
                        <Activity size={12} className="text-indigo-600" />
                    </div>
                </div>
                <div className="bg-white border border-slate-100 rounded-[2.5rem] overflow-hidden shadow-sm">
                    {/* Only mapping the first item to represent the "Current Week" as requested */}
                    {history.slice(0, 1).map((item, index) => (
                        <div 
                            key={index} 
                            onClick={() => navigate('/driver-history')}
                            className="p-6 flex items-center justify-between hover:bg-slate-50 transition-all cursor-pointer"
                        >
                            <div className="flex items-center gap-5">
                                <div className="w-14 h-14 bg-slate-900 rounded-[1.2rem] flex flex-col items-center justify-center text-white">
                                    <span className="text-[8px] font-black uppercase opacity-60">Week</span>
                                    <span className="text-sm font-black italic">{(item.month || "").substring(0, 3)}</span>
                                </div>
                                <div>
                                    <p className="text-2xl font-black text-slate-900 italic">₹{item.earnings.toLocaleString()}</p>
                                    <div className="flex items-center gap-2 mt-0.5">
                                        <div className="w-1 h-1 bg-indigo-500 rounded-full" />
                                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                                            {item.distance} KM Target Met
                                        </p>
                                    </div>
                                </div>
                            </div>
                            <div className="p-3 bg-slate-50 rounded-2xl">
                                <ChevronRight size={18} className="text-slate-400" />
                            </div>
                        </div>
                    ))}
                </div>
            </section>
        )}

        {/* --- PEAK SLOTS --- */}
        <section>
            <div className="bg-gradient-to-br from-indigo-600 to-violet-700 p-10 rounded-[3.5rem] text-white shadow-xl shadow-indigo-100 relative overflow-hidden group">
                <div className="relative z-10 space-y-5">
                    <div className="flex items-center gap-2 bg-white/10 w-fit px-4 py-2 rounded-full backdrop-blur-md border border-white/10">
                        <Flame size={14} className="text-amber-400 fill-amber-400" />
                        <span className="text-[9px] font-black uppercase tracking-widest tracking-[0.2em]">Golden Window</span>
                    </div>
                    <h2 className="text-5xl font-black italic tracking-tighter leading-none">
                        {insights?.peakHour?.hour || "18:00 - 21:00"}
                    </h2>
                    <p className="text-[10px] font-bold text-indigo-100 uppercase tracking-[0.2em] leading-relaxed opacity-80">
                        Peak demand detected. <br/> Surge billing active.
                    </p>
                </div>
                <Clock size={160} className="text-white opacity-5 absolute -right-8 -bottom-8 -rotate-12" />
            </div>
        </section>

      </div>
    </div>
  );
};

export default DriverStats;