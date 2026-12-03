import React, { useState, useEffect, useContext } from 'react';
import { AppContext } from '../context/AppContext';
import { motion } from 'framer-motion';
import { 
  TrendingUp, Calendar, Navigation, Wallet, 
  ArrowUpRight, IndianRupee, Globe, Activity,
  ChevronLeft
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const AdminAnalytics = () => {
  const { authAxios } = useContext(AppContext);
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const { data } = await authAxios.get('/ride/admin/dashboard-stats');
        if (data?.success) setStats(data);
      } catch (err) {
        console.error("Analytics fetch error:", err);
      }
    };
    fetchAnalytics();
  }, [authAxios]);

  const lifetimeGross = stats?.lifetime?.totalEarnings || 0;
  const fees = stats?.lifetime?.totalCommission || Math.round(lifetimeGross * 0.25);
  const netProfit = Math.max(0, lifetimeGross - fees);
  const dailyYield = stats?.today?.totalEarnings || 0;
  const weeklyYield = stats?.weekly?.totalEarnings || 0;
  const monthlyYield = stats?.monthly?.totalEarnings || 0;

  return (
    <div className="min-h-screen bg-white text-slate-900 p-6 md:p-12 font-sans">
      <div className="max-w-6xl mx-auto">
        
        {/* NAV & BACK */}
        <button onClick={() => navigate(-1)} className="mb-10 flex items-center gap-2 text-[10px] font-black uppercase text-slate-400 hover:text-indigo-600 transition-colors">
            <ChevronLeft size={16}/> Back to Fleet
        </button>

        {/* HERO: PROFIT CARD */}
        <div className="bg-white border border-slate-100 rounded-[3.5rem] p-12 shadow-2xl shadow-indigo-100/50 mb-10 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-12 opacity-5 text-indigo-600 group-hover:scale-110 transition-transform duration-700">
             <IndianRupee size={180} />
          </div>
          
          <div className="flex items-center gap-2 text-slate-400 mb-6">
            <Globe size={16} className="text-indigo-600" />
            <span className="text-[10px] font-black uppercase tracking-[0.3em]">Corporate Net Profit (75%)</span>
          </div>
          
          <h2 className="text-8xl font-black italic tracking-tighter mb-10 text-slate-900">
            <span className="text-indigo-100 not-italic mr-2">₹</span>{netProfit.toLocaleString()}
          </h2>

          <div className="flex flex-wrap gap-4">
            <div className="px-6 py-3 bg-emerald-50 border border-emerald-100 rounded-2xl flex items-center gap-3">
               <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
               <span className="text-[10px] font-black text-emerald-600 uppercase">Gross Revenue: ₹{lifetimeGross}</span>
            </div>
            <div className="px-6 py-3 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-3">
               <div className="w-2 h-2 rounded-full bg-red-500"></div>
               <span className="text-[10px] font-black text-red-600 uppercase">Platform Fees: -₹{fees}</span>
            </div>
          </div>
        </div>

        {/* FINANCIAL GRID */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <FinStatCard label="Daily Yield" val={dailyYield.toLocaleString()} icon={<Activity />} color="text-indigo-600" bg="bg-indigo-50" />
          <FinStatCard label="Weekly Projection" val={weeklyYield.toLocaleString()} icon={<Calendar />} color="text-emerald-600" bg="bg-emerald-50" />
          <FinStatCard label="Monthly Growth" val={monthlyYield.toLocaleString()} icon={<TrendingUp />} color="text-orange-600" bg="bg-orange-50" />
        </div>

        {/* ANALYSIS SECTION */}
        <div className="mb-12">
          <h3 className="text-xs font-black uppercase tracking-[0.3em] text-slate-400 px-4 mb-8">Performance History</h3>
          <div className="space-y-4">
            <HistoryRow month="December" amount="2,021" distance="15265.7" color="bg-indigo-600" />
            <HistoryRow month="November" amount="75" distance="1081.6" color="bg-slate-300" />
          </div>
        </div>

        {/* ANALYTICS SECTION */}
        <div className="bg-white border border-slate-100 rounded-[3rem] p-12 shadow-sm">
          <div className="flex items-center gap-3 mb-10 border-b border-slate-50 pb-8">
             <div className="w-12 h-12 bg-slate-900 text-white rounded-2xl flex items-center justify-center">
                <TrendingUp size={22}/>
             </div>
             <div>
                <h3 className="text-sm font-black uppercase tracking-[0.1em]">Metric Analysis</h3>
                <p className="text-[10px] text-slate-400 font-bold uppercase">Average Efficiency: 0.2 ₹/KM</p>
             </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-16">
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Distance (This Month)</p>
              <p className="text-5xl font-black italic tracking-tighter">0 <span className="text-sm text-slate-200 uppercase font-black not-italic ml-1">km</span></p>
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">System Average</p>
              <p className="text-5xl font-black italic tracking-tighter">482 <span className="text-sm text-slate-200 uppercase font-black not-italic ml-1">km</span></p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

const FinStatCard = ({ label, val, icon, color, bg }) => (
    <div className="bg-white border border-slate-100 p-10 rounded-[3rem] shadow-sm hover:shadow-xl transition-all group">
        <div className={`w-12 h-12 rounded-2xl ${bg} ${color} flex items-center justify-center mb-8 transition-transform group-hover:scale-110`}>{icon}</div>
        <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-1">{label}</p>
        <p className="text-4xl font-black italic tracking-tighter text-slate-900">₹{val}</p>
    </div>
);

const HistoryRow = ({ month, amount, distance, color }) => (
    <div className="bg-white border border-slate-100 p-8 rounded-[2.5rem] flex flex-col md:flex-row md:items-center justify-between gap-6 hover:shadow-lg transition-all">
        <div className="flex items-center gap-6">
            <div className={`w-16 h-16 ${color} text-white rounded-3xl flex items-center justify-center text-xs font-black uppercase shadow-lg shadow-indigo-100`}>
                {month.slice(0, 3)}
            </div>
            <div>
                <p className="text-2xl font-black italic tracking-tighter text-slate-900">₹{amount}</p>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1 flex items-center gap-2">
                    <Navigation size={12} className="text-indigo-600" /> {distance} KM Driven
                </p>
            </div>
        </div>
        <div className="flex items-center gap-6">
            <div className="hidden md:block w-40 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500" style={{ width: '75%' }}></div>
            </div>
            <div className="flex items-center gap-2 text-emerald-500">
                <ArrowUpRight size={18}/>
                <span className="text-sm font-black italic">75%</span>
            </div>
        </div>
    </div>
);

export default AdminAnalytics;