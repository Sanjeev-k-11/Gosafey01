import React, { useState, useEffect, useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AppContext } from '../context/AppContext';
import {
  Users, Search, MapPin, ShieldAlert, ShieldCheck,
  Car, Star, CheckCircle2, MoreHorizontal, Unlock, X, Phone, Mail, Hash
} from 'lucide-react';
import toast from 'react-hot-toast';

const DriverManagement = () => {
  const { authAxios } = useContext(AppContext);
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDriver, setSelectedDriver] = useState(null);

  const [search, setSearch] = useState('');
  const [area, setArea] = useState('');
  const [status, setStatus] = useState(''); // Stores 'true' or ''
  const [online, setOnline] = useState(''); // Stores 'true' or ''

  const fetchDrivers = async () => {
    setLoading(true);
    try {
      // Ensure the endpoint is /admin/drivers as per our previous routes
      const res = await authAxios.get(`/driver/drivers?search=${search}&area=${area}&isBlocked=${status}&isOnline=${online}`);
      if (res.data.success) {
        setDrivers(res.data.drivers);
      }
    } catch (error) {
      toast.error("Link to Command Center failed");
    } finally {
      setLoading(false);
    }
  };

  // Debounced fetch
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => fetchDrivers(), 500);
    return () => clearTimeout(delayDebounceFn);
  }, [search, area, status, online]);

  // Persistent Toggle Logic
  const handleToggleBlock = async (e, id) => {
    if (e) e.stopPropagation();
    try {
      const res = await authAxios.patch(`/driver/toggle-block/${id}`);
      if (res.data.success) {
        const isNowBlocked = res.data.isBlocked;
        toast.success(isNowBlocked ? "Captain Account Restricted" : "Captain Account Restored");

        // Update local state immediately
        setDrivers(prev => prev.map(d => d._id === id ? { ...d, isBlocked: isNowBlocked } : d));

        // Update selected driver if detail card is open
        if (selectedDriver?._id === id) {
          setSelectedDriver(prev => ({ ...prev, isBlocked: isNowBlocked }));
        }
      }
    } catch (error) {
      toast.error("Security Override Failed");
    }
  };

  const OnlineBadge = ({ isOnline }) => (
    <div className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border ${isOnline ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500' : 'bg-slate-900/50 border-slate-800 text-slate-600'
      }`}>
      <div className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-slate-700'}`}></div>
      <span className="text-[9px] font-black uppercase tracking-tighter">{isOnline ? 'Online' : 'Offline'}</span>
    </div>
  );

  return (
    <div className="p-4 md:p-8 bg-[#020202] min-h-screen text-slate-300 font-sans selection:bg-emerald-500/30">

      {/* HEADER */}
      <header className="mb-8">
        <h1 className="text-xl md:text-3xl font-[900] text-white uppercase italic tracking-tighter leading-none">
          Captain Command Center
        </h1>
        <div className="flex gap-4 mt-6">
          <div className="border border-emerald-500/30 bg-emerald-500/5 px-6 py-2 rounded-xl text-center min-w-[120px]">
            <p className="text-[8px] font-black text-emerald-500 uppercase">Active</p>
            <p className="text-xl font-black text-white">{drivers.filter(d => d.isOnline).length}</p>
          </div>
          <div className="border border-amber-500/30 bg-amber-500/5 px-6 py-2 rounded-xl text-center min-w-[120px]">
            <p className="text-[8px] font-black text-amber-500 uppercase">Fleet</p>
            <p className="text-xl font-black text-white">{drivers.length}</p>
          </div>
        </div>
      </header>

      {/* TACTICAL FILTERS */}
      <section className="space-y-4 mb-8 max-w-5xl">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600" size={16} />
            <input
              type="text" placeholder="Search Captain or Plate..." value={search} onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-[#0a0a0a] border border-slate-800/50 rounded-xl py-3 pl-12 pr-4 text-xs font-bold text-white focus:border-emerald-500/40 outline-none transition-all"
            />
          </div>
          <div className="relative">
            <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600" size={16} />
            <input
              type="text" placeholder="Filter by Area..." value={area} onChange={(e) => setArea(e.target.value)}
              className="w-full bg-[#0a0a0a] border border-slate-800/50 rounded-xl py-3 pl-12 pr-4 text-xs font-bold text-white focus:border-emerald-500/40 outline-none transition-all"
            />
          </div>
        </div>

        {/* PILL FILTERS (From your Image) */}
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => setOnline(online === 'true' ? '' : 'true')}
            className={`px-5 py-2 rounded-full text-[10px] font-black uppercase tracking-wider border transition-all flex items-center gap-2 ${online === 'true' ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400' : 'bg-[#0a0a0a] border-slate-800 text-slate-500 hover:border-slate-600'
              }`}
          >
            <div className={`w-2 h-2 rounded-full ${online === 'true' ? 'bg-emerald-500 animate-pulse' : 'bg-slate-700'}`}></div>
            Online Only
          </button>

          <button
            onClick={() => setStatus(status === 'true' ? '' : 'true')}
            className={`px-5 py-2 rounded-full text-[10px] font-black uppercase tracking-wider border transition-all flex items-center gap-2 ${status === 'true' ? 'bg-red-500/20 border-red-500 text-red-400' : 'bg-[#0a0a0a] border-slate-800 text-slate-500 hover:border-slate-600'
              }`}
          >
            <ShieldAlert size={12} />
            Blocked Only
          </button>

          {(search || area || online || status) && (
            <button onClick={() => { setSearch(''); setArea(''); setOnline(''); setStatus(''); }} className="text-[10px] font-black text-slate-600 hover:text-white uppercase px-4 transition-all">Reset</button>
          )}
        </div>
      </section>

      {/* DATA TABLE */}
      <div className="bg-[#050505] border border-slate-900 rounded-2xl overflow-hidden shadow-2xl">
        <table className="w-full text-left border-collapse hidden lg:table">
          <thead>
            <tr className="text-slate-600 text-[10px] font-black uppercase tracking-[0.25em] border-b border-slate-900">
              <th className="px-8 py-5">Captain</th>
              <th className="px-8 py-5">Vehicle Assets</th>
              <th className="px-8 py-5">Status</th>
              <th className="px-8 py-5 text-right">Access Control</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-900">
            {loading ? (
              <tr><td colSpan="4" className="p-20 text-center animate-pulse text-[10px] font-black uppercase text-slate-700 tracking-widest">Intercepting Data...</td></tr>
            ) : drivers.map((driver) => (
              <tr
                key={driver._id}
                onClick={() => setSelectedDriver(driver)}
                className="hover:bg-white/[0.01] transition-colors cursor-pointer group"
              >
                <td className="px-8 py-5">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center font-black text-slate-700 uppercase">
                      {driver?.fullName ? driver.fullName.charAt(0) : "?"}
                    </div>
                    <p className="text-sm font-black text-white">{driver.fullName}</p>
                  </div>
                </td>
                <td className="px-8 py-5 uppercase text-[10px] font-bold text-slate-500">
                  {driver.vehicle?.model} • {driver.vehicle?.plateNumber || driver.vehicle?.plate || 'UNREGISTERED'}
                </td>
                <td className="px-8 py-5"><OnlineBadge isOnline={driver.isOnline} /></td>
                <td className="px-8 py-5 text-right">
                  <button
                    onClick={(e) => handleToggleBlock(e, driver._id)}
                    className={`p-2.5 rounded-lg border transition-all ${driver.isBlocked ? 'bg-red-500/10 border-red-500/40 text-red-500' : 'bg-emerald-500/10 border-emerald-500/40 text-emerald-500'
                      }`}
                  >
                    {driver.isBlocked ? <Unlock size={14} /> : <ShieldCheck size={14} />}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* MOBILE LIST */}
        <div className="lg:hidden divide-y divide-slate-900">
          {!loading && drivers.map((driver) => (
            <div key={driver._id} onClick={() => setSelectedDriver(driver)} className="p-5 flex justify-between items-center active:bg-white/5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-slate-900 flex items-center justify-center text-xs font-black uppercase text-slate-700">{driver?.fullName ? driver.fullName.charAt(0) : "?"}</div>
                <div>
                  <p className="text-xs font-black text-white">{driver.fullName}</p>
                  <OnlineBadge isOnline={driver.isOnline} />
                </div>
              </div>
              <button onClick={(e) => handleToggleBlock(e, driver._id)} className={driver.isBlocked ? 'text-red-500' : 'text-emerald-500'}>
                {driver.isBlocked ? <Unlock size={18} /> : <ShieldCheck size={18} />}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* DETAIL MODAL (SMALL CARD) */}
      <AnimatePresence>
        {selectedDriver && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setSelectedDriver(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="relative w-full max-w-md bg-[#0a0a0a] border border-slate-800 rounded-[2.5rem] overflow-hidden shadow-2xl"
            >
              <div className="p-6 border-b border-slate-900 flex justify-between items-center bg-slate-900/20">
                <h3 className="text-xs font-black uppercase tracking-widest text-slate-500 italic">Captain Profile</h3>
                <button onClick={() => setSelectedDriver(null)} className="text-slate-500 hover:text-white transition-colors"><X size={20} /></button>
              </div>

              <div className="p-8 space-y-6">
                <div className="flex items-center gap-6">
                  <div className="w-20 h-20 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center text-3xl font-black text-amber-500 shadow-xl">
                    {selectedDriver?.fullName?.charAt(0) ||
                      selectedDriver?.name?.charAt(0) ||
                      "?"}
                  </div>
                  <div>
                    <h2 className="text-2xl font-black text-white leading-none mb-3 italic uppercase tracking-tighter">{selectedDriver.fullName}</h2>
                    <OnlineBadge isOnline={selectedDriver.isOnline} />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  <DetailBox label="Vehicle Asset" val={`${selectedDriver.vehicle?.model} • ${selectedDriver.vehicle?.type}`} sub={selectedDriver.vehicle?.plate} />
                  <DetailBox label="Contact Info" val={selectedDriver.phone} sub={selectedDriver.email || 'No Email Verified'} />
                  <DetailBox label="Base Sector" val={selectedDriver.address || 'Unknown Region'} />
                </div>

                <button
                  onClick={(e) => handleToggleBlock(e, selectedDriver._id)}
                  className={`w-full py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all shadow-lg ${selectedDriver.isBlocked
                      ? 'bg-emerald-500 text-black shadow-emerald-500/10 hover:bg-emerald-400'
                      : 'bg-red-500 text-white shadow-red-500/10 hover:bg-red-600'
                    }`}
                >
                  {selectedDriver.isBlocked ? 'Restore Full Access' : 'Restrict Account Access'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

// Sub-component for Modal details
const DetailBox = ({ label, val, sub }) => (
  <div className="bg-slate-900/30 p-4 rounded-2xl border border-slate-800/50">
    <p className="text-[8px] font-black text-slate-600 uppercase mb-1.5 tracking-widest">{label}</p>
    <p className="text-xs font-bold text-white uppercase">{val}</p>
    {sub && <p className="text-[10px] font-black text-amber-500/80 mt-1 uppercase tracking-tighter">{sub}</p>}
  </div>
);

export default DriverManagement;