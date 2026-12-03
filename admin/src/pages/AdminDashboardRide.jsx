import React, { useState, useEffect, useContext } from 'react';
import { motion } from 'framer-motion';
import { AppContext } from '../context/AppContext';
import { 
  Wallet, Car, MapPin, TrendingUp, Clock, Calendar, 
  PieChart, Sun, Moon, Zap, BarChart3, ArrowUpRight 
} from 'lucide-react';
import toast from 'react-hot-toast';

const AdminDashboardRide = () => {
  const { authAxios } = useContext(AppContext);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await authAxios.get('/ride/admin/dashboard-stats');
        setData(res.data.data);
      } catch (e) {
        toast.error("Failed to load dashboard metrics");
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="font-black text-slate-400 text-xs uppercase tracking-widest">Compiling Analytics...</p>
      </div>
    </div>
  );

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
  };

  const cardVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: { y: 0, opacity: 1 }
  };

  const StatCard = ({ icon: Icon, label, value, subValue, color, bgColor }) => (
    <motion.div 
      variants={cardVariants}
      className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-all flex flex-col justify-between"
    >
      <div>
        <div className={`w-14 h-14 rounded-2xl ${bgColor} flex items-center justify-center mb-6`}>
          <Icon size={28} className={color} />
        </div>
        <p className="text-[11px] font-black text-slate-400 uppercase tracking-[0.15em] mb-2">{label}</p>
        <h3 className="text-4xl font-black text-slate-900 tracking-tighter">{value}</h3>
      </div>
      {subValue && (
        <div className="mt-6 pt-4 border-t border-slate-50 flex items-center justify-between">
          <p className="text-[11px] font-bold text-slate-400">{subValue}</p>
          <ArrowUpRight size={14} className="text-slate-300" />
        </div>
      )}
    </motion.div>
  );

  return (
    <motion.div 
      initial="hidden"
      animate="visible"
      variants={containerVariants}
      className="p-8 bg-[#F8FAFC] min-h-screen space-y-12 max-w-[1600px] mx-auto"
    >
      {/* SECTION 1: LIFETIME STATS (Matches your image) */}
      {!data ? (
        <div className="p-12 text-center text-slate-400 font-bold">Unable to load ride statistics.</div>
      ) : (
      <>
      <section>
        <div className="flex items-center justify-between mb-8 px-2">
           <h2 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.3em]">Lifetime Overview</h2>
           <div className="h-[1px] flex-1 bg-slate-100 ml-6"></div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-8">
          <StatCard 
            icon={Wallet} label="Lifetime Earnings" 
            value={`₹${data.lifetime.totalEarnings.toLocaleString()}`} 
            color="text-emerald-600" bgColor="bg-emerald-50"
            subValue="+12.5% from last month"
          />
          <StatCard 
            icon={Car} label="Total Rides" 
            value={data.lifetime.totalRides} 
            color="text-indigo-600" bgColor="bg-indigo-50"
            subValue="Completed successfully"
          />
          <StatCard 
            icon={MapPin} label="Total Distance" 
            value={`${data.lifetime.totalDistance.toFixed(1)} KM`} 
            color="text-amber-600" bgColor="bg-amber-50"
            subValue="Across all territories"
          />
          <StatCard 
            icon={TrendingUp} label="Avg Fare/Ride" 
            value={`₹${Math.round(data.lifetime.avgFare)}`} 
            color="text-rose-600" bgColor="bg-rose-50"
            subValue="Based on current market"
          />
        </div>
      </section>

      {/* SECTION 2: REVENUE & ANALYTICS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <motion.div variants={cardVariants} className="lg:col-span-2 bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm">
          <div className="flex justify-between items-center mb-10">
            <div>
              <h2 className="text-lg font-black text-slate-800">Revenue Timeline</h2>
              <p className="text-xs font-bold text-slate-400">Earnings breakdown across time periods</p>
            </div>
            <BarChart3 className="text-emerald-500" size={24}/>
          </div>
          
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
            {[
              { label: 'Today', val: data.earnings.today, c: 'text-emerald-600' },
              { label: 'Weekly', val: data.earnings.week, c: 'text-slate-800' },
              { label: 'Monthly', val: data.earnings.month, c: 'text-slate-800' },
              { label: 'Yearly', val: data.earnings.year, c: 'text-indigo-600' }
            ].map((item, i) => (
              <div key={i} className="p-6 bg-slate-50 rounded-3xl transition-transform hover:scale-105 cursor-default">
                <p className="text-[10px] font-black text-slate-400 uppercase mb-2">{item.label}</p>
                <p className={`text-2xl font-black ${item.c}`}>₹{item.val.toLocaleString()}</p>
              </div>
            ))}
          </div>
        </motion.div>

        {/* SECTION 3: DAY/NIGHT SPLIT */}
        <motion.div variants={cardVariants} className="bg-slate-900 p-10 rounded-[3rem] text-white flex flex-col justify-between overflow-hidden relative">
           <div className="relative z-10">
             <h2 className="text-xs font-black uppercase tracking-widest opacity-60 mb-8">Ride Environment</h2>
             <div className="space-y-6">
                <div className="flex items-center justify-between">
                   <div className="flex items-center gap-4">
                      <div className="p-3 bg-white/10 rounded-xl"><Sun size={20} className="text-amber-400"/></div>
                      <span className="font-bold text-sm">Day Time</span>
                   </div>
                   <span className="text-xl font-black">{data.dayNight.find(d => d._id === 'Day')?.count || 0}</span>
                </div>
                <div className="flex items-center justify-between">
                   <div className="flex items-center gap-4">
                      <div className="p-3 bg-white/10 rounded-xl"><Moon size={20} className="text-indigo-400"/></div>
                      <span className="font-bold text-sm">Night Shift</span>
                   </div>
                   <span className="text-xl font-black">{data.dayNight.find(d => d._id === 'Night')?.count || 0}</span>
                </div>
             </div>
           </div>
           {/* Abstract background shape */}
           <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-emerald-500/10 blur-3xl rounded-full"></div>
        </motion.div>
      </div>

      {/* SECTION 4: PEAK INSIGHTS */}
      <section>
        <div className="flex items-center justify-between mb-8 px-2">
           <h2 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.3em]">Performance Insights</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="bg-indigo-600 p-8 rounded-[2.5rem] text-white shadow-xl shadow-indigo-100">
            <Clock size={28} className="mb-6 opacity-40" />
            <p className="text-[10px] font-black uppercase tracking-widest opacity-70 mb-1">Peak Hour</p>
            <h3 className="text-3xl font-black">{data.peakHour}</h3>
          </div>
          
          <div className="bg-emerald-600 p-8 rounded-[2.5rem] text-white shadow-xl shadow-emerald-100">
            <Calendar size={28} className="mb-6 opacity-40" />
            <p className="text-[10px] font-black uppercase tracking-widest opacity-70 mb-1">Top Performing Day</p>
            <h3 className="text-3xl font-black">{data.bestDay}</h3>
          </div>

          <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100">
            <Zap size={28} className="mb-6 text-amber-500" />
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Top Vehicle</p>
            <h3 className="text-3xl font-black uppercase text-slate-900">{data.topVehicle}</h3>
          </div>

          <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100">
            <PieChart size={28} className="mb-6 text-rose-500" />
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Ride Status</p>
            <div className="flex items-end gap-6">
              <div>
                <p className="text-2xl font-black text-emerald-500">{data.status.find(s => s._id === 'completed')?.count || 0}</p>
                <p className="text-[9px] font-black text-slate-400 uppercase">Success</p>
              </div>
              <div className="h-8 w-[1px] bg-slate-100 mb-1"></div>
              <div>
                <p className="text-2xl font-black text-rose-500">{data.status.find(s => s._id === 'cancelled')?.count || 0}</p>
                <p className="text-[9px] font-black text-slate-400 uppercase">Failed</p>
              </div>
            </div>
          </div>
        </div>
      </section>
      </>
      )}
    </motion.div>
  );
};

export default AdminDashboardRide;