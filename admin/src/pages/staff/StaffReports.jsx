import React, { useState, useEffect, useContext } from 'react';
import { AppContext } from '../../context/AppContext';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, LineChart, Line, AreaChart, Area 
} from 'recharts';
import { 
  Download, Users, DollarSign, CheckCircle, TrendingUp, BarChart as BarIcon, Shield, Activity
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-toastify';

const StaffReports = () => {
  const { authAxios } = useContext(AppContext);
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({ month: new Date().getMonth() + 1, year: new Date().getFullYear() });

  const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

  useEffect(() => {
    fetchReportData();
  }, [activeTab, filter]);

  const fetchReportData = async () => {
    try {
      setLoading(true);
      // 1. Humesha general stats fetch karein (Top cards ke liye)
      const genRes = await authAxios.get('/staffro/reports/general');
      setStats(genRes.data.data);

      // 2. Tab ke basis per data fetch karein
      let endpoint = '';
      if (activeTab === 'overview') endpoint = '/staffro/deptstats'; // Already existing route
      else if (activeTab === 'attendance') endpoint = `/staffro/reports/attendance?month=${filter.month}&year=${filter.year}`;
      else if (activeTab === 'payroll') endpoint = `/staffro/reports/payroll?month=${filter.month}&year=${filter.year}`;
      else if (activeTab === 'performance') endpoint = `/staffro/deptstats`; // Performance ke liye dept stats use karein
      
      if (endpoint) {
        const res = await authAxios.get(endpoint);
        // Data format normalization
        const formattedData = res.data.data.map(item => ({
          ...item,
          // Overview/Performance ke liye _id department name hota hai
          name: item._id || 'Unknown',
          // Payroll ke liye 'amount', Attendance ke liye 'count', Overview ke liye 'totalStaff'
          value: item.amount || item.count || item.totalStaff || item.avgPerformance || 0
        }));
        setChartData(formattedData);
      } else {
        setChartData([]); // Security tab logic placeholder
      }

    } catch (err) {
      console.error(err);
      toast.error("Analytics synchronization failed");
    } finally {
      setLoading(false);
    }
  };

  // Helper function to get correct data key for charts
  const getDataKey = () => {
    if (activeTab === 'payroll') return 'amount';
    if (activeTab === 'attendance') return 'count';
    if (activeTab === 'performance') return 'avgPerformance';
    return 'totalStaff';
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] pt-32 pb-10 px-4 md:px-10 font-sans">
      <div className="max-w-[1600px] mx-auto">
        
        {/* HEADER SECTION */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-12 gap-6">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-1 bg-blue-600 rounded-full"></div>
              <p className="text-[10px] font-black uppercase tracking-[0.4em] text-slate-400">Enterprise Intelligence</p>
            </div>
            <h1 className="text-5xl md:text-7xl font-black text-slate-900 tracking-tighter uppercase italic">
              Reports & <span className="text-blue-600">Analytics</span>
            </h1>
          </div>

          {/* FILTERS */}
          <div className="flex gap-3 bg-white p-2 rounded-[2rem] shadow-xl shadow-slate-200/50 border border-white">
             <select 
               className="bg-slate-50 border-none rounded-2xl px-4 py-3 text-xs font-bold outline-none cursor-pointer"
               onChange={(e) => setFilter({...filter, month: e.target.value})}
               value={filter.month}
             >
                {Array.from({length: 12}, (_, i) => (
                  <option key={i+1} value={i+1}>{new Date(0, i).toLocaleString('en', {month: 'long'})}</option>
                ))}
             </select>
             <button className="bg-slate-900 text-white px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 hover:bg-blue-600 transition-all">
                <Download size={14}/> Export
             </button>
          </div>
        </div>

        {/* TOP STATS CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
           <ReportCard label="Total Personnel" value={stats?.totalStaff || 0} icon={<Users size={20}/>} color="blue" />
           <ReportCard label="Active Nodes" value={stats?.activeStaff || 0} icon={<CheckCircle size={20}/>} color="emerald" />
           <ReportCard label="Total Payout" value={`₹${(stats?.totalPayout || 0).toLocaleString()}`} icon={<DollarSign size={20}/>} color="amber" />
           <ReportCard label="Avg Efficiency" value={`${(stats?.avgPerformance || 0).toFixed(1)}/5`} icon={<TrendingUp size={20}/>} color="purple" />
        </div>

        {/* TABS SELECTOR */}
        <div className="flex flex-wrap gap-4 mb-10 bg-white/50 p-2 rounded-[2.5rem] w-fit border border-white">
          {['overview', 'attendance', 'payroll', 'performance', 'security'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-8 py-4 rounded-[1.8rem] text-[10px] font-black uppercase tracking-[0.2em] transition-all duration-300 ${
                activeTab === tab ? 'bg-blue-600 text-white shadow-lg shadow-blue-200 scale-105' : 'text-slate-400 hover:bg-white hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* MAIN ANALYTICS VIEW */}
        <AnimatePresence mode="wait">
          {loading ? (
            <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="h-96 flex flex-col items-center justify-center bg-white rounded-[4rem] border border-white">
               <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4"></div>
               <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Processing Big Data...</p>
            </motion.div>
          ) : (
            <motion.div 
              initial={{ opacity: 0, y: 20 }} 
              animate={{ opacity: 1, y: 0 }} 
              className="grid grid-cols-1 lg:grid-cols-3 gap-8"
            >
               {/* MAIN CHART */}
               <div className="lg:col-span-2 bg-white p-10 rounded-[3.5rem] border border-white shadow-sm relative overflow-hidden">
                  <div className="flex justify-between items-center mb-10">
                     <div>
                        <h3 className="text-xl font-black uppercase tracking-tighter italic">{activeTab} Analysis</h3>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Departmental Metric Distribution</p>
                     </div>
                     <div className="p-3 bg-slate-50 rounded-2xl text-blue-600"><BarIcon size={20}/></div>
                  </div>

                  <div className="h-[400px] w-full">
                    {chartData.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                          <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 900, fill: '#94a3b8'}} />
                          <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 900, fill: '#94a3b8'}} />
                          <Tooltip 
                            cursor={{fill: '#f8fafc'}}
                            contentStyle={{borderRadius: '20px', border: 'none', boxShadow: '0 10px 15px rgba(0,0,0,0.05)', fontWeight: 'bold'}}
                          />
                          <Bar dataKey={getDataKey()} fill="#2563eb" radius={[12, 12, 0, 0]} barSize={45} />
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full flex flex-col items-center justify-center opacity-30">
                         <Activity size={48} className="mb-4" />
                         <p className="text-sm font-black uppercase tracking-widest">No Data in this Range</p>
                      </div>
                    )}
                  </div>
               </div>

               {/* PIE CHART / SIDE INFO */}
               <div className="bg-white p-10 rounded-[3.5rem] border border-white shadow-sm flex flex-col">
                  <h3 className="text-xl font-black uppercase tracking-tighter italic mb-10">Percentage Share</h3>
                  <div className="h-[250px] w-full mb-8">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={chartData}
                          innerRadius={60}
                          outerRadius={85}
                          paddingAngle={8}
                          dataKey={getDataKey()}
                        >
                          {chartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} stroke="none" />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  
                  <div className="space-y-3 overflow-y-auto max-h-[250px] pr-2 custom-scrollbar">
                     {chartData.map((d, i) => (
                       <div key={i} className="flex justify-between items-center p-4 bg-slate-50 rounded-2xl border border-transparent hover:border-blue-100 transition-all">
                          <div className="flex items-center gap-3">
                            <div className="w-2.5 h-2.5 rounded-full" style={{backgroundColor: COLORS[i % COLORS.length]}}></div>
                            <span className="text-[10px] font-black uppercase text-slate-500">{d.name}</span>
                          </div>
                          <span className="text-xs font-black text-slate-900">
                             {activeTab === 'payroll' ? `₹${d.amount?.toLocaleString()}` : d.value}
                          </span>
                       </div>
                     ))}
                  </div>
               </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

const ReportCard = ({ label, value, icon, color }) => {
  const colorMap = {
    blue: 'text-blue-600 bg-blue-50',
    emerald: 'text-emerald-600 bg-emerald-50',
    amber: 'text-amber-500 bg-amber-50',
    purple: 'text-purple-600 bg-purple-50'
  };

  return (
    <motion.div whileHover={{ y: -5 }} className="bg-white p-8 rounded-[3rem] border border-white shadow-sm">
       <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-6 ${colorMap[color]}`}>
          {icon}
       </div>
       <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{label}</p>
       <h2 className="text-3xl font-black text-slate-900 tracking-tighter">{value}</h2>
    </motion.div>
  );
};

export default StaffReports;