import React, { useEffect, useState, useContext, useCallback } from 'react';
import { AppContext } from '../context/AppContext';
import { 
  ShieldAlert, MapPin, CheckCircle, Clock, 
  Search, ChevronLeft, ChevronRight, History, 
  LayoutDashboard, ShieldCheck, ChevronDown, Phone, User
} from 'lucide-react';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';

const AdminSafetyCenter = () => {
  const { authAxios } = useContext(AppContext);
  
  // States
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('active'); // 'active' or 'resolved'
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Fetch Logic
  const fetchAlerts = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await authAxios.get(`/safety/alerts`, {
        params: { status: activeTab, search, page, limit: 20 }
      });
      if (data.success) {
        setAlerts(data.alerts);
        setTotalPages(data.pagination.pages);
      }
    } catch (err) {
      toast.error("Shield Network Sync Failed");
    } finally {
      setLoading(false);
    }
  }, [authAxios, activeTab, search, page]);

  useEffect(() => {
    fetchAlerts();
    // Auto-refresh active alerts every 15 seconds if not searching
    let interval;
    if (activeTab === 'active' && !search) {
      interval = setInterval(fetchAlerts, 15000);
    }
    return () => clearInterval(interval);
  }, [fetchAlerts, activeTab, search]);

  const handleResolve = async (id) => {
    try {
      const { data } = await authAxios.patch(`/safety/alerts/${id}/resolve`);
      if (data.success) {
        toast.success("Incident Marked as Resolved");
        fetchAlerts();
      }
    } catch (err) {
      toast.error("Action failed");
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white p-6 font-sans selection:bg-red-500/30">
      <div className="max-w-7xl mx-auto">
        
        {/* --- TOP BAR & TABS --- */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-8">
          <div className="flex items-center gap-5">
            <div className={`p-4 rounded-[1.5rem] shadow-2xl ${activeTab === 'active' ? 'bg-red-600 animate-pulse' : 'bg-emerald-600'}`}>
              <ShieldAlert size={28} className="text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-black uppercase tracking-tighter italic leading-none">SOS Command</h1>
              <p className="text-[9px] font-black text-gray-500 tracking-[0.4em] uppercase mt-1">Real-time Emergency Response</p>
            </div>
          </div>

          <div className="flex bg-[#111] p-1.5 rounded-[1.5rem] border border-white/5">
            <TabBtn active={activeTab === 'active'} onClick={() => { setActiveTab('active'); setPage(1); }} icon={LayoutDashboard} label="Live Alerts" color="red" />
            <TabBtn active={activeTab === 'resolved'} onClick={() => { setActiveTab('resolved'); setPage(1); }} icon={History} label="History Log" color="emerald" />
          </div>
        </div>

        {/* --- SEARCH FILTER --- */}
        <div className="relative mb-8">
          <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-600" size={18} />
          <input 
            type="text"
            placeholder="Search by ID, Captain Name or Phone..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full bg-[#0c0c0c] border border-white/5 py-5 pl-16 pr-6 rounded-[2rem] outline-none focus:border-white/20 transition-all font-bold text-sm tracking-tight"
          />
        </div>

        {/* --- ALERTS GRID --- */}
        {loading && page === 1 ? (
          <div className="py-20 text-center">
            <div className="w-10 h-10 border-2 border-red-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-[10px] font-black text-gray-600 uppercase tracking-widest">Decrypting Shield Data...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            <AnimatePresence mode="popLayout">
              {alerts.map((alert) => (
                <ExpandableAlertCard key={alert._id} alert={alert} onResolve={handleResolve} />
              ))}
            </AnimatePresence>
          </div>
        )}

        {/* --- EMPTY STATE --- */}
        {!loading && alerts.length === 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="py-32 text-center border-2 border-dashed border-white/5 rounded-[3rem]">
            <ShieldCheck size={48} className="mx-auto text-gray-800 mb-4" />
            <p className="text-gray-600 font-black uppercase tracking-[0.2em] text-[10px]">No security breaches detected</p>
          </motion.div>
        )}

        {/* --- PAGINATION --- */}
        {totalPages > 1 && (
          <div className="mt-12 flex items-center justify-center gap-3">
            <PageNavBtn onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} icon={ChevronLeft} />
            
            <div className="flex gap-2">
              {[...Array(totalPages)].map((_, i) => (
                  <button 
                    key={i} 
                    onClick={() => setPage(i + 1)}
                    className={`w-10 h-10 rounded-xl font-black text-[10px] transition-all ${page === i + 1 ? 'bg-white text-black scale-110 shadow-xl' : 'bg-[#111] text-gray-600 hover:bg-[#1a1a1a]'}`}
                  >
                    {i + 1}
                  </button>
              ))}
            </div>

            <PageNavBtn onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} icon={ChevronRight} />
          </div>
        )}
      </div>
    </div>
  );
};

/* --- SUB-COMPONENT: EXPANDABLE CARD --- */

const ExpandableAlertCard = ({ alert, onResolve }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <motion.div 
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      onClick={() => setIsExpanded(!isExpanded)}
      className={`group cursor-pointer border rounded-[2.5rem] overflow-hidden transition-all duration-300 ${
        alert.status === 'active' 
          ? 'border-red-600/30 bg-red-600/5 hover:bg-red-600/10' 
          : 'border-white/5 bg-[#0c0c0c] hover:bg-white/[0.03]'
      }`}
    >
      <div className="p-6">
        {/* COMPACT VIEW */}
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className={`px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest ${
              alert.status === 'active' ? 'bg-red-600 text-white animate-pulse' : 'bg-white/10 text-gray-500'
            }`}>
              {alert.status}
            </div>
            <h4 className="font-black text-xs uppercase tracking-tight truncate max-w-[140px]">
              {alert.userId?.fullName}
            </h4>
          </div>
          <div className="flex items-center gap-3">
             <div className="text-[9px] font-bold text-gray-600 flex items-center gap-1">
                <Clock size={10} /> {new Date(alert.createdAt).toLocaleDateString()}
             </div>
             <motion.div animate={{ rotate: isExpanded ? 180 : 0 }}>
                <ChevronDown size={14} className="text-gray-700" />
             </motion.div>
          </div>
        </div>

        {/* EXPANDED VIEW */}
        <AnimatePresence>
          {isExpanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="pt-6 space-y-4">
                <div className="grid grid-cols-1 gap-3">
                  <div className="bg-black/40 p-5 rounded-3xl border border-white/5">
                    <p className="text-[8px] font-black text-gray-600 uppercase mb-2 tracking-widest">Captain Details</p>
                    <p className="font-black text-sm uppercase">{alert.userId?.fullName}</p>
                    <p className="text-amber-500 font-bold text-xs">{alert.userId?.phone}</p>
                  </div>
                  
                  <div className="bg-black/40 p-5 rounded-3xl border border-white/5">
                    <p className="text-[8px] font-black text-gray-600 uppercase mb-2 tracking-widest">Ride Context</p>
                    <p className="font-black text-sm uppercase">{alert.rideId?.user?.fullName || 'No Active Ride'}</p>
                    <p className="text-gray-500 font-bold text-xs">{alert.rideId?.user?.phone || 'Guest Account'}</p>
                  </div>
                </div>

                <div className="flex gap-2">
                  <a 
                    href={`https://www.google.com/maps?q=${alert.location.coordinates[1]},${alert.location.coordinates[0]}`}
                    target="_blank" rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="flex-1 bg-white text-black py-4 rounded-2xl flex items-center justify-center gap-2 font-black text-[9px] uppercase tracking-widest hover:bg-gray-200 transition-colors"
                  >
                    <MapPin size={14} /> View Map
                  </a>
                  {alert.status === 'active' && (
                    <button 
                      onClick={(e) => { e.stopPropagation(); onResolve(alert._id); }}
                      className="flex-1 bg-emerald-600 text-white py-4 rounded-2xl flex items-center justify-center gap-2 font-black text-[9px] uppercase tracking-widest hover:bg-emerald-700 transition-colors"
                    >
                      <CheckCircle size={14} /> Resolve
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};

/* --- HELPER UI COMPONENTS --- */

const TabBtn = ({ active, onClick, icon: Icon, label, color }) => (
  <button 
    onClick={onClick}
    className={`flex items-center gap-3 px-6 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all ${
      active 
        ? (color === 'red' ? 'bg-red-600 text-white' : 'bg-emerald-600 text-white shadow-lg') 
        : 'text-gray-500 hover:text-white hover:bg-white/5'
    }`}
  >
    <Icon size={14} /> {label}
  </button>
);

const PageNavBtn = ({ onClick, disabled, icon: Icon }) => (
  <button 
    onClick={onClick} 
    disabled={disabled}
    className="w-10 h-10 bg-[#111] rounded-xl flex items-center justify-center text-gray-600 hover:text-white disabled:opacity-20 transition-all border border-white/5"
  >
    <Icon size={18} />
  </button>
);

export default AdminSafetyCenter;