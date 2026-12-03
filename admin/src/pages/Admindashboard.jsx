import React, { useContext, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AppContext } from '../context/AppContext';
import { 
  LayoutDashboard, Users, BarChart3, Settings, LogOut, 
  Bell, Search, UserCheck, ShieldAlert, ArrowUpRight,
  Car, Wallet, AlertOctagon, MessageSquare, RefreshCcw,
  Loader2, Map, ShieldCheck, Ban, Zap, Clock, ChevronRight,
  Activity, Globe, Fingerprint, TrendingUp, MoreHorizontal,
  CheckCircle2, XCircle
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';
import AdminSearch from '../component/AdminSearch';

const AdminDashboard = () => {
  const { admin, adminToken, authAxios, logoutAdmin } = useContext(AppContext);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false); // For background updates
  const [activeModule, setActiveModule] = useState('Overview');
  const navigate = useNavigate();

  const fetchDashboardData = async (isBackground = false) => {
    if (isBackground) setIsRefreshing(true);
    try {
      const response = await authAxios.get('/admin/master-dashboard');
      if (response.data.success) {
        setData(response.data);
      }
    } catch (error) {
      if (error.response?.status === 401) logoutAdmin();
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    const interval = setInterval(() => fetchDashboardData(true), 15000); 
    return () => clearInterval(interval);
  }, []);

  const handleVerifyDriver = async (driverId, status) => {
    try {
      await authAxios.post('/driver/verify-driver', { driverId, status });
      toast.success(`Captain ${status === 'approved' ? 'Enrolled' : 'Rejected'}`);
      fetchDashboardData(true);
    } catch (err) { toast.error("Handshake Failed"); }
  };

  // Only show full screen loader if we have NO data at all
  if (loading && !data) return (
    <div className="h-screen w-full flex flex-col items-center justify-center bg-white">
        <div className="relative">
            <Loader2 className="animate-spin text-slate-900" size={48} />
            <div className="absolute inset-0 m-auto w-2 h-2 bg-amber-500 rounded-full animate-ping" />
        </div>
        <p className="text-slate-400 font-black text-[10px] tracking-[0.3em] uppercase mt-6">Establishing Link...</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FBFBFB] text-slate-900 flex font-sans overflow-hidden">
      
      {/* --- SIDEBAR --- */}
      <aside className="w-72 border-r border-slate-100 bg-white p-6 flex flex-col hidden lg:flex z-30">
        <div className="flex items-center gap-3 mb-12 px-2 cursor-pointer" onClick={() => navigate('/')}>
          <div className="w-12 h-12 bg-slate-950 rounded-2xl flex items-center justify-center shadow-2xl shadow-slate-300">
            <Zap className="text-amber-400" size={24} fill="currentColor" />
          </div>
          <div className="leading-tight">
            <span className="text-xl font-black tracking-tighter block">RAPIDO</span>
            <span className="text-[10px] font-black text-amber-500 uppercase tracking-widest">Command Center</span>
          </div>
        </div>

        <nav className="space-y-2 flex-1">
          <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-4 px-2">Operational Hub</p>
          <SidebarItem icon={Globe} label="Live Manifest" active={activeModule === 'Overview'} onClick={() => setActiveModule('Overview')} />
          <SidebarItem icon={ShieldAlert} label="Safety Radar" badge={data?.stats?.totalPanic} active={activeModule === 'Safety'} onClick={() => setActiveModule('Safety')} />
          <SidebarItem icon={UserCheck} label="Captain Onboarding" badge={data?.stats?.totalPendingDrivers} onClick={() => navigate('/verifyDriver')} />
          <SidebarItem icon={MessageSquare} label="Dispute Desk" badge={data?.stats?.totalComplaints} onClick={() => navigate('/adminChat')} />
          <SidebarItem icon={BarChart3} label="Platform Insights" />
        </nav>

        <div className="mt-auto pt-6 border-t border-slate-50">
            <button onClick={logoutAdmin} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-rose-500 font-bold text-xs hover:bg-rose-50 transition-all">
                <LogOut size={16} /> Close Terminal
            </button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col h-screen overflow-y-auto relative">
        
        {/* --- HEADER --- */}
        <header className="h-24 border-b border-slate-100 flex items-center justify-between px-10 bg-white/70 backdrop-blur-xl sticky top-0 z-20">
          <div className="flex items-center gap-6 w-1/2">
            <div className="relative group w-full max-w-sm">
              <AdminSearch/>
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
                
            </div>
          </div>
          
          <div className="flex items-center gap-8">
            {isRefreshing && (
              <div className="flex items-center gap-2 px-3 py-1 bg-amber-50 rounded-full border border-amber-100 animate-pulse">
                <RefreshCcw size={12} className="animate-spin text-amber-500" />
                <span className="text-[10px] font-black text-amber-600 uppercase">Syncing...</span>
              </div>
            )}
            <div className="flex items-center gap-4 pl-8 border-l border-slate-100">
              <div className="text-right">
                <p className="text-sm font-black text-slate-950 leading-none">{admin?.name}</p>
                <p className="text-[10px] text-emerald-500 font-black uppercase mt-1">System Admin</p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-slate-950 flex items-center justify-center text-white font-black shadow-xl">
                {admin?.name?.charAt(0)}
              </div>
            </div>
          </div>
        </header>

        <div className="p-10 max-w-[1600px] w-full mx-auto space-y-12">
          
          {/* --- TOP STATS --- */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <ActionCard title="Active Manifest" value={data?.stats?.totalActiveRides} icon={Activity} color="text-blue-500" bg="bg-blue-50" trend="+12% Live" />
            <ActionCard title="Captain Apps" value={data?.stats?.totalPendingDrivers} icon={UserCheck} color="text-amber-500" bg="bg-amber-50" trend="Action Required" onClick={() => navigate('/verifyDriver')} />
            <ActionCard title="Support Load" value={data?.stats?.totalComplaints} icon={MessageSquare} color="text-indigo-500" bg="bg-indigo-50" trend="Open Tickets" onClick={() => navigate('/adminChat')} />
            <ActionCard title="SOS Alerts" value={data?.stats?.totalPanic} icon={AlertOctagon} color="text-rose-500" bg="bg-rose-50" trend="Urgent" isUrgent={data?.stats?.totalPanic > 0} onClick={() => navigate('/driver/safety')} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
            <div className="lg:col-span-2 space-y-10">
              
              {/* --- CAPTAIN ONBOARDING HUB (THE NEW BEAUTIFUL SECTION) --- */}
              <section>
                <div className="flex items-center justify-between mb-8 px-2">
                  <div>
                    <h3 className="text-xl font-black text-slate-950 uppercase tracking-tight">New Captain Enrollments</h3>
                    <p className="text-xs text-slate-400 font-bold">Review and authorize incoming fleet members</p>
                  </div>
                  <button onClick={() => navigate('/verifyDriver')} className="p-3 rounded-xl bg-slate-100 hover:bg-slate-950 hover:text-white transition-all">
                    <ArrowUpRight size={20} />
                  </button>
                </div>

                <div className="space-y-4">
                  {data?.pendingDrivers?.length > 0 ? data.pendingDrivers.map(driver => (
                    <motion.div
                      layout
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      key={driver._id}
                      className="group flex items-center gap-8 p-5 rounded-[2.5rem] bg-white border border-slate-100 shadow-sm hover:shadow-2xl hover:shadow-slate-200 transition-all"
                    >
                      {/* Photo Container */}
                      <div className="relative shrink-0">
                        <img 
                          src={driver.profilePhoto?.url || "https://via.placeholder.com/150"} 
                          className="w-20 h-20 rounded-[1.8rem] object-cover border-4 border-slate-50 shadow-lg group-hover:scale-105 transition-transform" 
                          alt="Driver" 
                        />
                        <div className="absolute -top-1 -right-1 w-5 h-5 bg-amber-400 rounded-full border-4 border-white" />
                      </div>

                      {/* Content Section */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 mb-1">
                          <h3 className="text-2xl font-black text-slate-950 uppercase tracking-tighter truncate">
                            {driver.fullName}
                          </h3>
                          <span className="px-3 py-1 rounded-full text-[9px] font-black bg-amber-50 text-amber-600 border border-amber-100 uppercase tracking-wider">
                            Pending Audit
                          </span>
                        </div>
                        
                        <div className="flex items-center gap-6">
                          <div className="flex flex-col">
                            <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest">Vehicle</span>
                            <span className="text-sm font-bold text-slate-600 uppercase">{driver.vehicle.type}</span>
                          </div>
                          <div className="h-6 w-px bg-slate-100" />
                          <div className="flex flex-col">
                            <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest">Identifier</span>
                            <span className="text-sm font-mono font-black text-slate-800 tracking-tighter">{driver.vehicle.plateNumber || 'FLEET_ID'}</span>
                          </div>
                          <div className="h-6 w-px bg-slate-100" />
                          <div className="flex flex-col">
                            <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest">Contact</span>
                            <span className="text-sm font-bold text-slate-600">{driver.phone}</span>
                          </div>
                        </div>
                      </div>

                      {/* Premium Action Buttons */}
                      <div className="flex items-center gap-3 pr-2">
                        <button 
                          onClick={() => handleVerifyDriver(driver._id, 'rejected')}
                          className="p-4 rounded-2xl bg-rose-50 text-rose-500 hover:bg-rose-500 hover:text-white transition-all shadow-sm"
                        >
                          <XCircle size={24} />
                        </button>
                        <button 
                          onClick={() => handleVerifyDriver(driver._id, 'approved')}
                          className="flex items-center gap-3 px-8 py-4 rounded-2xl bg-slate-950 text-white hover:bg-emerald-500 transition-all shadow-xl shadow-slate-200"
                        >
                          <span className="text-xs font-black uppercase tracking-widest">Authorize</span>
                          <CheckCircle2 size={20} />
                        </button>
                      </div>
                    </motion.div>
                  )) : (
                    <div className="py-20 text-center bg-white border border-dashed border-slate-200 rounded-[3rem]">
                       <UserCheck size={40} className="mx-auto text-slate-100 mb-4" />
                       <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Queue Fully Cleared</p>
                    </div>
                  )}
                </div>
              </section>

              {/* Real-time Operations Manifest */}
              <div className="bg-white border border-slate-100 rounded-[40px] p-8 shadow-sm">
                <div className="flex items-center justify-between mb-8">
                  <h3 className="text-sm font-black text-slate-950 uppercase tracking-widest flex items-center gap-2">
                    <Clock size={18} className="text-emerald-500" /> Real-time Operations
                  </h3>
                  <button onClick={()=>navigate('/admin/ride')} className="text-[10px] font-black text-slate-400 hover:text-slate-950 uppercase">View All</button>
                </div>
                <div className="space-y-4">
                  {data?.activeRides?.map((ride) => (
                    <div key={ride._id} className="flex items-center justify-between p-5 rounded-3xl bg-slate-50/50 hover:bg-white border border-transparent hover:border-slate-100 hover:shadow-xl transition-all">
                      <div className="flex items-center gap-5">
                         <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-sm text-slate-400"><Map size={20}/></div>
                         <div>
                            <p className="text-sm font-black text-slate-900">{ride.user?.fullName} <span className="text-slate-300 mx-2">→</span> {ride.driver?.fullName || 'Searching...'}</p>
                            <p className="text-[10px] font-bold text-slate-400 uppercase mt-1">₹{ride.fare} • {ride.status}</p>
                         </div>
                      </div>
                      <ChevronRight size={18} className="text-slate-200" />
                    </div>
                  ))}
                </div>
              </div>

            </div>

            {/* --- RIGHT SIDEBAR --- */}
            <div className="space-y-10">
              <div className="bg-white border border-slate-100 rounded-[40px] p-8 shadow-sm">
                <h3 className="text-xs font-black text-slate-950 uppercase tracking-widest mb-8">Platform Pulse</h3>
                <div className="space-y-6">
                  {data?.criticalAlerts?.complaints?.map((ticket) => (
                    <div key={ticket._id} className="p-4 bg-slate-50 rounded-2xl relative overflow-hidden group cursor-pointer" onClick={()=>navigate('/admin/report')}>
                      <div className="absolute left-0 top-0 bottom-0 w-1 bg-indigo-500" />
                      <p className="text-[10px] font-black text-indigo-500 uppercase mb-1">{ticket.category}</p>
                      <p className="text-xs font-black text-slate-900 leading-snug">"{ticket.description}"</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Financial Card */}
              <div className="bg-slate-950 rounded-[40px] p-8 text-white shadow-2xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500 blur-[80px] opacity-20 group-hover:opacity-40 transition-opacity" />
                <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-6">Financial Intelligence</h4>
                <div className="space-y-6">
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 mb-2 uppercase">Proj. Daily Revenue</p>
                    <p className="text-4xl font-black text-white tracking-tighter">₹{data?.stats?.totalActiveRides * 280}</p>
                  </div>
                  <button className="w-full bg-white text-slate-950 py-4 rounded-2xl text-xs font-black uppercase tracking-widest hover:scale-105 transition-transform">Run Revenue Audit</button>
                </div>
              </div>
            </div>

          </div>
        </div>
      </main>
    </div>
  );
};

// --- COMPONENTS ---

const ActionCard = ({ title, value, icon: Icon, color, bg, trend, isUrgent, onClick }) => (
  <div onClick={onClick} className={`p-8 rounded-[2.5rem] border cursor-pointer transition-all ${isUrgent ? 'bg-rose-50 border-rose-100 animate-pulse' : 'bg-white border-slate-50 hover:shadow-2xl shadow-slate-200'}`}>
    <div className={`w-14 h-14 rounded-2xl ${bg} ${color} flex items-center justify-center mb-6`}>
      <Icon size={28} />
    </div>
    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.1em]">{title}</p>
    <div className="flex items-baseline gap-2 mt-1">
        <h3 className={`text-4xl font-black tracking-tighter ${isUrgent ? 'text-rose-600' : 'text-slate-950'}`}>{value || 0}</h3>
        <span className="text-[9px] font-black text-slate-400 uppercase">{trend}</span>
    </div>
  </div>
);

const SidebarItem = ({ icon: Icon, label, active, onClick, badge }) => (
  <button onClick={onClick} className={`w-full flex items-center justify-between px-5 py-4 rounded-2xl transition-all group ${active ? 'bg-slate-950 text-white shadow-xl shadow-slate-300' : 'text-slate-400 hover:bg-slate-50 hover:text-slate-950'}`}>
    <div className="flex items-center gap-3">
        <Icon size={20} className={active ? 'text-amber-400' : 'group-hover:text-slate-950'} />
        <span className="font-bold tracking-tight text-xs">{label}</span>
    </div>
    {badge > 0 && <span className={`text-[10px] font-black px-2 py-0.5 rounded-lg ${active ? 'bg-amber-500 text-slate-950' : 'bg-slate-100 text-slate-500'}`}>{badge}</span>}
  </button>
);

export default AdminDashboard;