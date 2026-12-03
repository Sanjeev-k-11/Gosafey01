import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { AppContext } from '../context/AppContext';
import toast from 'react-hot-toast';
import { 
  ShieldAlert, ShieldCheck, Search, RefreshCw, 
  UserX, UserCheck, AlertTriangle, Fingerprint, 
  Lock, X, Car, Wallet, Star, Phone, Mail, MapPin,
  ChevronRight, Activity, Zap
} from 'lucide-react';

const BlockedManagement = () => {
  const { backendUrl, adminToken } = useContext(AppContext);
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [activeTab, setActiveTab] = useState('all'); 
  const [search, setSearch] = useState('');
  const [isOnlineFilter, setIsOnlineFilter] = useState('');

  const [viewDetailsDriver, setViewDetailsDriver] = useState(null);
  const [showBlockModal, setShowBlockModal] = useState(false);
  const [blockForm, setBlockForm] = useState({ reason: '', type: 'temporary' });

  const config = { headers: { token: adminToken } };

  const formatSecureDate = (dateEntry) => {
    if (!dateEntry) return "Never";
    const dateStr = dateEntry.$date ? dateEntry.$date : dateEntry;
    try {
      return new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
    } catch (e) { return "N/A"; }
  };

  const fetchDrivers = async () => {
    setLoading(true);
    try {
      const { data } = await axios.get(`${backendUrl}/admin/search?search=${search}&isOnline=${isOnlineFilter}`, config);
      if (data?.success) {
        let filtered = data.drivers;
        if (activeTab === 'blocked') filtered = data.drivers.filter(d => d?.isBlocked);
        if (activeTab === 'active') filtered = data.drivers.filter(d => !d?.isBlocked);
        setDrivers(filtered.slice(0, 100));
      }
    } catch (err) { toast.error("Sync Failed"); }
    finally { setLoading(false); }
  };

  useEffect(() => { 
    const delayDebounceFn = setTimeout(() => { fetchDrivers(); }, 500);
    return () => clearTimeout(delayDebounceFn);
  }, [search, activeTab, isOnlineFilter]);

  const handleBlockAction = async () => {
    if(!blockForm.reason) return toast.error("Audit justification required");
    try {
      const { data } = await axios.post(`${backendUrl}/admin/block-manualss`, { 
        driverId: viewDetailsDriver?._id, reason: blockForm.reason, type: blockForm.type
      }, config);
      if (data.success) {
        toast.success(`Access Revoked`);
        setShowBlockModal(false); setViewDetailsDriver(null); fetchDrivers();
      }
    } catch (err) { toast.error("Action Failed"); }
  };

  const handleUnblock = async (id) => {
    try {
      const { data } = await axios.post(`${backendUrl}/admin/unblockss`, { driverId: id }, config);
      if (data.success) {
        toast.success("Security Clearance Granted");
        fetchDrivers(); setViewDetailsDriver(null);
      }
    } catch (err) { toast.error("Restore failed"); }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFF] text-slate-800 selection:bg-indigo-100 relative overflow-x-hidden">
      {/* Mesh Background Effects */}
      <div className="fixed top-0 left-0 w-full h-full pointer-events-none">
        <div className="absolute top-[-10%] left-[-5%] w-[50%] h-[50%] bg-indigo-200/30 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-5%] right-[-5%] w-[40%] h-[40%] bg-cyan-200/30 blur-[120px] rounded-full" />
      </div>

      <div className="w-full px-4 md:px-10 py-6 relative z-10">
        
        {/* Compact Header */}
        <header className="mb-6 flex flex-col lg:flex-row justify-between items-center gap-4 bg-white/40 backdrop-blur-2xl p-5 rounded-[2rem] border border-white shadow-[0_4px_24px_rgba(0,0,0,0.02)]">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-indigo-600 rounded-2xl shadow-lg shadow-indigo-100">
              <Zap className="text-white" size={20} />
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-900 tracking-tight">Node <span className="text-indigo-600">Command</span></h1>
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest italic">Live Security Feed • {drivers.length} Units</p>
            </div>
          </div>

          <div className="flex bg-slate-200/50 backdrop-blur-md p-1 rounded-xl border border-white/50">
            {['all', 'blocked', 'active'].map((t) => (
              <button
                key={t}
                onClick={() => setActiveTab(t)}
                className={`px-5 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all ${
                  activeTab === t ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </header>

        {/* Global Search Strip */}
        <div className="flex flex-col md:flex-row gap-3 mb-6">
          <div className="flex-1 relative group">
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors" size={18} />
            <input 
              type="text" placeholder="Identity Search..."
              className="w-full bg-white/60 backdrop-blur-lg border border-white rounded-2xl py-3 pl-14 pr-6 outline-none shadow-sm focus:ring-4 focus:ring-indigo-500/5 transition-all font-bold text-sm"
              value={search} onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select 
            className="bg-white/60 backdrop-blur-lg border border-white rounded-2xl px-6 py-3 outline-none font-black text-[10px] uppercase text-slate-500 shadow-sm cursor-pointer"
            onChange={(e) => setIsOnlineFilter(e.target.value)}
          >
            <option value="">Signals: All</option>
            <option value="true">Online</option>
            <option value="false">Offline</option>
          </select>
        </div>

        {/* HIGH DENSITY ROW LIST */}
        <div className="space-y-2">
          {loading ? (
            <div className="py-20 text-center"><RefreshCw className="animate-spin inline text-indigo-500" /></div>
          ) : (
            drivers.map((d) => (
              <motion.div 
                layout initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }}
                key={d?._id || Math.random()}
                onClick={() => setViewDetailsDriver(d)}
                className="group flex items-center justify-between bg-white/40 hover:bg-white/90 backdrop-blur-md border border-white/60 rounded-2xl px-6 py-2.5 transition-all cursor-pointer hover:shadow-xl hover:scale-[1.005] active:scale-95"
              >
                <div className="flex items-center gap-4 w-1/4">
                  <div className="relative">
                    <img src={d?.profilePhoto?.url} className="w-10 h-10 rounded-xl object-cover border-2 border-white shadow-sm" />
                    <div className={`absolute -top-1 -right-1 w-3 h-3 rounded-full border-2 border-white ${d?.isOnline ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                  </div>
                  <div className="truncate">
                    <h3 className="text-[11px] font-black text-slate-800 uppercase tracking-tighter truncate">{d?.fullName}</h3>
                    <p className="text-[9px] font-bold text-slate-400">{d?.phone}</p>
                  </div>
                </div>

                <div className="hidden md:flex flex-col w-1/4">
                    <span className="text-[8px] font-black text-slate-400 uppercase">Signal Location</span>
                    <span className="text-[10px] font-bold text-slate-600 truncate">{d?.currentAddress || 'No Signal'}</span>
                </div>

                <div className="w-32 flex flex-col gap-1">
                   <span className="text-[8px] font-black text-slate-400 uppercase text-center">Security Level</span>
                   <div className="flex gap-1 h-1 w-full">
                      {[1, 2, 3].map(s => (
                        <div key={s} className={`flex-1 rounded-full ${d?.tempBlockCount >= s ? 'bg-red-400' : 'bg-slate-100'}`} />
                      ))}
                   </div>
                </div>

                <div className="flex items-center gap-4 justify-end w-1/4">
                  <div className="text-right hidden sm:block">
                     <p className={`text-[9px] font-black uppercase ${d?.isBlocked ? 'text-red-500' : 'text-emerald-500'}`}>
                        {d?.isBlocked ? d?.blockType : 'Verified'}
                     </p>
                     <p className="text-[8px] font-bold text-slate-400">{formatSecureDate(d?.lastActiveAt)}</p>
                  </div>
                  <ChevronRight size={16} className="text-slate-300 group-hover:text-indigo-500 group-hover:translate-x-1 transition-all" />
                </div>
              </motion.div>
            ))
          )}
        </div>
      </div>

      {/* FULL DOSSIER DRAWER */}
      <AnimatePresence>
        {viewDetailsDriver && (
          <div className="fixed inset-0 z-[100] flex justify-end">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setViewDetailsDriver(null)} className="absolute inset-0 bg-indigo-900/10 backdrop-blur-md" />
            <motion.div 
              initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              className="relative w-full max-w-lg h-full bg-white/80 backdrop-blur-3xl shadow-2xl border-l border-white p-10 overflow-y-auto"
            >
              <button onClick={() => setViewDetailsDriver(null)} className="absolute top-8 right-8 p-3 bg-slate-50 rounded-2xl text-slate-400 hover:text-indigo-600 transition-all"><X size={20}/></button>
              
              <div className="flex flex-col items-center mb-10">
                <div className="relative mb-6">
                  <img src={viewDetailsDriver?.profilePhoto?.url} className="w-28 h-28 rounded-[2.5rem] object-cover border-8 border-white shadow-2xl" />
                  {viewDetailsDriver?.isOnline && <div className="absolute bottom-2 right-2 w-6 h-6 bg-emerald-500 border-4 border-white rounded-full" />}
                </div>
                <h2 className="text-2xl font-black text-slate-900 uppercase tracking-tighter">{viewDetailsDriver?.fullName}</h2>
                <span className={`mt-2 px-6 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${viewDetailsDriver?.isBlocked ? 'bg-red-50 text-red-500' : 'bg-emerald-50 text-emerald-600'}`}>
                  {viewDetailsDriver?.isBlocked ? `Restricted: ${viewDetailsDriver?.blockType}` : 'Signal Authorized'}
                </span>
              </div>

              {/* Glass Info Cards */}
              <div className="grid grid-cols-2 gap-4 mb-8">
                <div className="bg-white/40 border border-white p-5 rounded-3xl">
                   <div className="text-indigo-400 text-[9px] font-black uppercase mb-1 flex items-center gap-2"><Car size={14}/> Unit Info</div>
                   <p className="text-xs font-black text-slate-800">{viewDetailsDriver?.vehicle?.model}</p>
                   <p className="text-[9px] font-bold text-indigo-500 uppercase">{viewDetailsDriver?.vehicle?.plateNumber}</p>
                </div>
                <div className="bg-white/40 border border-white p-5 rounded-3xl">
                   <div className="text-emerald-400 text-[9px] font-black uppercase mb-1 flex items-center gap-2"><Wallet size={14}/> Credits</div>
                   <p className="text-lg font-black text-slate-800">₹{viewDetailsDriver?.walletBalance?.toLocaleString()}</p>
                </div>
              </div>

              {/* Security Health */}
              <div className="bg-slate-50/50 rounded-[2.5rem] p-8 border border-white mb-8">
                <div className="flex justify-between items-center mb-4">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Strike Protocol</span>
                  <span className="text-xs font-black text-red-500">{viewDetailsDriver?.tempBlockCount || 0}/3 Striks</span>
                </div>
                <div className="flex gap-2.5 h-2 mb-8">
                   {[1,2,3].map(s => (
                     <div key={s} className={`flex-1 rounded-full transition-all duration-700 ${viewDetailsDriver?.tempBlockCount >= s ? 'bg-gradient-to-r from-red-400 to-rose-500 shadow-lg' : 'bg-white'}`} />
                   ))}
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                   <div>
                      <p className="text-[8px] font-black text-slate-400 uppercase">Trust</p>
                      <p className="text-xs font-black text-slate-800 flex items-center justify-center gap-1 mt-1"><Star size={12} className="text-yellow-400 fill-yellow-400"/> {viewDetailsDriver?.rating?.average}</p>
                   </div>
                   <div className="border-x border-slate-200">
                      <p className="text-[8px] font-black text-slate-400 uppercase">Strikes</p>
                      <p className="text-xs font-black text-red-500 mt-1">{viewDetailsDriver?.warningCount}</p>
                   </div>
                   <div>
                      <p className="text-[8px] font-black text-slate-400 uppercase">Fraud</p>
                      <p className="text-xs font-black text-slate-800 mt-1">{viewDetailsDriver?.fraudScore}</p>
                   </div>
                </div>
              </div>

              {/* Metadata */}
              <div className="space-y-4 px-2 mb-10 text-slate-500">
                <div className="flex items-center gap-4 text-[11px] font-bold"><Phone size={14} className="text-slate-300"/> {viewDetailsDriver?.phone}</div>
                <div className="flex items-center gap-4 text-[11px] font-bold"><Mail size={14} className="text-slate-300"/> {viewDetailsDriver?.email || 'No email registered'}</div>
                <div className="flex items-center gap-4 text-[11px] font-bold"><MapPin size={14} className="text-slate-300"/> <span className="truncate">{viewDetailsDriver?.currentAddress || 'Signal Lost'}</span></div>
              </div>

              {/* Drawer Actions */}
              <div className="flex gap-4">
                {viewDetailsDriver?.isBlocked ? (
                  <button onClick={() => handleUnblock(viewDetailsDriver._id)} className="flex-1 py-4 bg-emerald-500 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl shadow-emerald-100 transition-all hover:bg-emerald-600">Restore Unit Access</button>
                ) : (
                  <button onClick={() => setShowBlockModal(true)} className="flex-1 py-4 bg-rose-500 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl shadow-rose-100 transition-all hover:bg-rose-600">Execute Revocation</button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* BLOCK CONFIRMATION MODAL */}
      <AnimatePresence>
        {showBlockModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-6 bg-white/20 backdrop-blur-xl">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white/90 backdrop-blur-3xl border border-white w-full max-w-md rounded-[3rem] p-10 shadow-2xl relative">
                <div className="text-center mb-8">
                  <div className="w-20 h-20 bg-rose-50 rounded-3xl flex items-center justify-center text-rose-500 mx-auto mb-4 border border-rose-100"><ShieldAlert size={40}/></div>
                  <h2 className="text-xl font-black text-slate-900 tracking-tight">Manual Revocation</h2>
                  <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest mt-1">Audit Protocol Required</p>
                </div>
                <div className="space-y-4">
                   <select className="w-full bg-slate-50/50 border border-slate-100 p-4 rounded-2xl text-slate-700 font-bold outline-none cursor-pointer" value={blockForm.type} onChange={e => setBlockForm({...blockForm, type: e.target.value})}>
                      <option value="temporary">Temporary: Signal Inactivity</option>
                      <option value="permanent">Permanent: Fraud/Exclusion</option>
                   </select>
                   <textarea className="w-full bg-slate-50/50 border border-slate-100 p-4 rounded-2xl text-slate-700 text-xs h-32 outline-none focus:border-rose-200 transition-all resize-none" placeholder="Enter justification for log..." value={blockForm.reason} onChange={e => setBlockForm({...blockForm, reason: e.target.value})} />
                   <div className="flex gap-3">
                      <button onClick={() => setShowBlockModal(false)} className="flex-1 py-4 bg-slate-100 rounded-2xl font-black text-[10px] uppercase text-slate-400 tracking-widest transition-all hover:bg-slate-200">Abort</button>
                      <button onClick={handleBlockAction} className="flex-1 py-4 bg-rose-500 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-lg shadow-rose-100 transition-all hover:bg-rose-600">Confirm</button>
                   </div>
                </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default BlockedManagement;