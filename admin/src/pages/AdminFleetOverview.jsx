import React, { useState, useEffect, useContext } from 'react';
import { AppContext } from '../context/AppContext';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Users, Truck, IndianRupee, MapPin, Loader2, Navigation, 
  ChevronDown, Calendar, Clock, Phone, Search,
  ChevronLeft, ChevronRight, LayoutDashboard, TrendingUp, 
  Zap, BarChart3, Activity
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

const AdminFleetOverview = () => {
  const { authAxios } = useContext(AppContext);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({ stats: null, manifests: [] });
  const [expandedId, setExpandedId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const fetchAdminData = async () => {
    try {
      const [sRes, mRes] = await Promise.all([
        authAxios.get('/admin/global-stats'),
        authAxios.get('/admin/live-manifests')
      ]);
      if (sRes.data.success) {
        setData({ 
          stats: sRes.data.stats, 
          manifests: mRes.data.manifests || [] 
        });
      }
    } catch (err) {
      console.error(err);
      toast.error("Fleet sync offline");
    } finally { 
      setLoading(false); 
    }
  };

  useEffect(() => {
    fetchAdminData();
    const interval = setInterval(fetchAdminData, 30000);
    return () => clearInterval(interval);
  }, []);

  // Filter & Pagination Logic
  const filtered = data.manifests.filter(m => 
    m.routeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.driver?.fullName.toLowerCase().includes(searchQuery.toLowerCase())
  );
  
  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const currentItems = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  if (loading) return (
    <div className="h-screen flex flex-col items-center justify-center bg-white">
      <Loader2 className="animate-spin text-indigo-600 mb-4" size={40}/>
      <p className="text-slate-400 font-black text-[10px] uppercase tracking-[0.3em]">Establishing Secure Link...</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans pb-20 p-6 md:p-12">
      <div className="max-w-7xl mx-auto">
        
        {/* HEADER SECTION */}
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-16">
          <div>
            <div className="flex items-center gap-3 mb-4">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400">Command Center Live</span>
            </div>
            <h1 className="text-6xl font-black tracking-tighter italic uppercase text-slate-900">
                Fleet <span className="text-indigo-600">Pro</span>
            </h1>
          </div>
          
          <div className="flex items-center gap-4">
             <div className="relative group">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
                <input 
                    placeholder="Search routes or drivers..." 
                    className="pl-12 pr-6 py-4 bg-slate-50 border border-slate-100 rounded-[2rem] text-sm font-bold outline-none focus:bg-white focus:ring-4 focus:ring-indigo-500/5 transition-all w-full md:w-80"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                />
             </div>
             <button onClick={() => navigate('/busride')} className="p-5 bg-indigo-600 text-white rounded-[1.8rem] shadow-xl shadow-indigo-100 hover:scale-105 active:scale-95 transition-all">
                <BarChart3 size={24} />
             </button>
          </div>
        </header>

        {/* TOP STATS GRID */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-20">
          <StatCard label="Active Now" val={data.stats?.activeDrivers || 0} icon={<Navigation />} color="text-indigo-600" bg="bg-indigo-50" />
          <StatCard label="Today Bookings" val={data.manifests.reduce((a,b) => a + b.passengers.length, 0)} icon={<Users />} color="text-emerald-600" bg="bg-emerald-50" />
          <StatCard label="Today Rev" val={`₹${data.stats?.todayEarnings || 0}`} icon={<IndianRupee />} color="text-blue-600" bg="bg-blue-50" />
          <StatCard label="Fleet Capacity" val={data.stats?.totalDrivers || 0} icon={<Truck />} color="text-orange-600" bg="bg-orange-50" />
        </div>

        {/* DEPLOYMENT LIST HEADER */}
        <div className="flex items-center justify-between mb-8 px-4">
            <h2 className="text-xl font-black uppercase italic tracking-tight text-slate-800 flex items-center gap-3">
                <Activity size={20} className="text-indigo-600" /> Live Deployment
            </h2>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Page {currentPage} of {totalPages || 1}</p>
        </div>

        {/* MANIFEST LIST */}
        <div className="space-y-6">
          {currentItems.length === 0 ? (
             <div className="py-20 text-center border-2 border-dashed border-slate-100 rounded-[3rem]">
                <p className="text-slate-300 font-bold uppercase text-xs tracking-widest">No matching routes found</p>
             </div>
          ) : currentItems.map((route) => {
            const isExpanded = expandedId === route._id;
            const routeRevenue = route.passengers.reduce((acc, curr) => acc + (curr.fare || 0), 0);

            return (
              <motion.div 
                layout
                key={route._id} 
                className={`bg-white border rounded-[3rem] transition-all duration-500 overflow-hidden ${isExpanded ? 'border-indigo-100 shadow-2xl shadow-indigo-500/5' : 'border-slate-100 hover:border-slate-300 shadow-sm'}`}
              >
                {/* COMPACT VIEW */}
                <div onClick={() => setExpandedId(isExpanded ? null : route._id)} className="p-8 cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-8">
                  <div className="flex items-center gap-6">
                    <div className={`w-16 h-16 rounded-[1.8rem] flex items-center justify-center transition-all ${isExpanded ? 'bg-indigo-600 text-white shadow-lg' : 'bg-slate-50 text-slate-400'}`}>
                      <Zap size={24} className={isExpanded ? 'animate-pulse' : ''} />
                    </div>
                    <div>
                      <h3 className="text-2xl font-black italic uppercase tracking-tighter text-slate-900 leading-none">{route.routeName}</h3>
                      <div className="flex items-center gap-4 mt-2">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1">
                            <Users size={12} className="text-indigo-500" /> {route.passengers.length} Active
                        </span>
                        <span className="text-[10px] font-black text-emerald-500 uppercase tracking-widest bg-emerald-50 px-2 py-0.5 rounded-lg">
                            ₹{routeRevenue} Earned
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-10">
                     <div className="hidden lg:block text-right">
                        <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest">Operator</p>
                        <p className="text-sm font-black text-slate-700 uppercase italic">{route.driver?.fullName || 'N/A'}</p>
                     </div>
                     <ChevronDown size={22} className={`text-slate-300 transition-transform duration-500 ${isExpanded ? 'rotate-180 text-indigo-600' : ''}`} />
                  </div>
                </div>

                {/* EXPANDED VIEW */}
                <AnimatePresence>
                  {isExpanded && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="px-10 pb-12 pt-4 border-t border-slate-50 bg-slate-50/20">
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
                        
                        {/* LEFT: ROUTE DETAILS */}
                        <div>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-8 flex items-center gap-2">
                                <MapPin size={14} className="text-indigo-600" /> Route Architecture
                            </p>
                            <div className="space-y-6 relative ml-3 before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-[2px] before:bg-slate-100">
                                {route.stops?.map((stop, i) => (
                                    <div key={i} className="relative pl-10 flex justify-between items-center group">
                                        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-white border-2 border-indigo-600 z-10 group-hover:scale-150 transition-transform shadow-sm"></div>
                                        <div>
                                            <p className="text-sm font-black text-slate-800 uppercase italic">{stop.stopName}</p>
                                            <p className="text-[9px] font-bold text-slate-400">+{stop.estimatedMinutes}m • {stop.distanceFromStart}km</p>
                                        </div>
                                        <p className="text-base font-black text-slate-900 italic">₹{stop.fare}</p>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* RIGHT: LIVE MANIFEST */}
                        <div>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-8 flex items-center gap-2">
                                <Users size={14} className="text-indigo-600" /> Passenger Load
                            </p>
                            <div className="space-y-3">
                                {route.passengers.length > 0 ? route.passengers.map((p, idx) => (
                                    <div key={idx} className="p-5 bg-white border border-slate-100 rounded-3xl flex items-center justify-between hover:border-indigo-200 transition-colors shadow-sm">
                                        <div className="flex items-center gap-4">
                                            <div className="w-10 h-10 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-400 border border-slate-100">
                                                <Users size={18}/>
                                            </div>
                                            <div>
                                                <span className="text-xs font-black text-slate-800 uppercase italic">{p.user?.fullName}</span>
                                                <p className="text-[9px] font-bold text-slate-400 tracking-tighter">{p.user?.phone}</p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <div className="flex items-center gap-2 justify-end mb-1">
                                                <span className={`text-[8px] font-black px-2 py-0.5 rounded-lg uppercase ${p.paymentStatus === 'paid' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
                                                    {p.paymentStatus}
                                                </span>
                                                <span className="text-sm font-black text-slate-900 italic">₹{p.fare}</span>
                                            </div>
                                            <p className="text-[9px] font-bold text-slate-400 uppercase truncate max-w-[120px]">{p.selectedStopDetails?.stopName.split(',')[0]}</p>
                                        </div>
                                    </div>
                                )) : (
                                    <div className="py-12 text-center bg-white border border-slate-100 rounded-3xl opacity-50">
                                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-300 italic">No Onboard Activity</p>
                                    </div>
                                )}
                            </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>

        {/* PAGINATION */}
        {totalPages > 1 && (
            <div className="mt-16 flex items-center justify-center gap-3">
                <button onClick={() => setCurrentPage(p => Math.max(1, p-1))} className="p-4 bg-white rounded-2xl border border-slate-100 text-slate-400 hover:text-slate-900 transition-all shadow-sm"><ChevronLeft size={20}/></button>
                {[...Array(totalPages)].map((_, i) => (
                    <button 
                        key={i} 
                        onClick={() => setCurrentPage(i+1)}
                        className={`w-12 h-12 rounded-2xl text-xs font-black transition-all ${currentPage === i+1 ? 'bg-indigo-600 text-white shadow-xl scale-110' : 'bg-white text-slate-400 border border-slate-100'}`}
                    >
                        {i + 1}
                    </button>
                ))}
                <button onClick={() => setCurrentPage(p => Math.min(totalPages, p+1))} className="p-4 bg-white rounded-2xl border border-slate-100 text-slate-400 hover:text-slate-900 transition-all shadow-sm"><ChevronRight size={20}/></button>
            </div>
        )}

        {/* REVENUE FOOTER STATS */}
        <div className="mt-24 grid grid-cols-1 md:grid-cols-2 gap-10 border-t border-slate-100 pt-16">
            <div className="flex items-center gap-6 group">
                <div className="w-20 h-20 bg-white shadow-xl border border-slate-50 rounded-[2rem] flex items-center justify-center text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-all duration-500">
                    <TrendingUp size={32} />
                </div>
                <div>
                    <h5 className="text-[11px] font-black text-slate-300 uppercase tracking-[0.3em]">Monthly Revenue</h5>
                    <p className="text-4xl font-black italic text-slate-900 tracking-tighter">₹{(data.stats?.stats?.monthlyEarnings || 0).toLocaleString()}</p>
                </div>
            </div>
            <div className="flex items-center gap-6 group">
                <div className="w-20 h-20 bg-white shadow-xl border border-slate-50 rounded-[2rem] flex items-center justify-center text-emerald-500 group-hover:bg-emerald-500 group-hover:text-white transition-all duration-500">
                    <IndianRupee size={32} />
                </div>
                <div>
                    <h5 className="text-[11px] font-black text-slate-300 uppercase tracking-[0.3em]">Lifetime Revenue</h5>
                    <p className="text-4xl font-black italic text-slate-900 tracking-tighter">₹{(data.stats?.stats?.totalEarnings || 0).toLocaleString()}</p>
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ label, val, icon, color, bg }) => (
    <div className="bg-white border border-slate-100 p-10 rounded-[3.5rem] shadow-sm hover:shadow-2xl hover:-translate-y-1 transition-all duration-500 group">
        <div className={`w-14 h-14 rounded-3xl ${bg} ${color} flex items-center justify-center mb-8 shadow-inner`}>{icon}</div>
        <p className="text-[11px] font-black text-slate-300 uppercase tracking-widest mb-1">{label}</p>
        <p className="text-4xl font-black italic tracking-tighter text-slate-900 group-hover:scale-105 transition-transform origin-left">{val}</p>
    </div>
);

export default AdminFleetOverview;