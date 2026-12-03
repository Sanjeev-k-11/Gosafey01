import React, { useState, useEffect, useContext, useRef } from 'react';
import { AppContext } from '../../context/AppContext';
import { 
  Shield, ShieldAlert, ShieldCheck, Key, Smartphone, 
  History, Lock, Unlock, LogOut, RefreshCw, Search, 
  AlertTriangle, Fingerprint, Activity, Terminal,
  Clock, Calendar, UserCheck, ShieldX, X, Save, Zap, ChevronRight
} from 'lucide-react';
import { toast } from 'react-toastify';
import { motion, AnimatePresence } from 'framer-motion';

const StaffSecurity = () => {
  const { authAxios } = useContext(AppContext);
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedNode, setSelectedNode] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);

  useEffect(() => { fetchSecurityData(); }, []);

  const fetchSecurityData = async () => {
    try {
      setLoading(true);
      const res = await authAxios.get('/staffro/all');
      setStaff(res.data.data);
    } catch (err) { toast.error("Security Sync Failed"); }
    finally { setLoading(false); }
  };

  const handleLockToggle = async (id) => {
    try {
      const res = await authAxios.patch(`/staffro/security/lock-toggle/${id}`);
      if (res.data.success) {
        toast.warn("Node Access Modified");
        fetchSecurityData();
        if(selectedNode?._id === id) setSelectedNode(res.data.data);
      }
    } catch (err) { toast.error("Override Failed"); }
  };

  const handlePurge = async (id) => {
    try {
      const res = await authAxios.patch(`/staffro/security/purge-session/${id}`);
      if (res.data.success) {
        toast.info("Active Sessions Purged");
        fetchSecurityData();
      }
    } catch (err) { toast.error("Purge Failed"); }
  };

  const fetchLogs = async (node) => {
    setSelectedNode(node);
    try {
      const res = await authAxios.get(`/staffro/security/logs/${node._id}`);
      setAuditLogs(res.data.data);
    } catch (err) { setAuditLogs([]); }
  };

  return (
    <div className="min-h-screen bg-[#F0F4F8] pt-32 pb-10 px-4 md:px-10 font-sans selection:bg-blue-100">
      <div className="max-w-[1600px] mx-auto">
        
        {/* --- TOP HUD --- */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end mb-12 gap-8">
          <div className="space-y-3">
            <motion.div 
              initial={{ opacity: 0, x: -20 }} 
              animate={{ opacity: 1, x: 0 }}
              className="flex items-center gap-3"
            >
              <div className="w-12 h-1.5 bg-gradient-to-r from-red-600 to-red-400 rounded-full"></div>
              <p className="text-[11px] font-black uppercase tracking-[0.4em] text-slate-500">Security Access Registry</p>
            </motion.div>
            <h1 className="text-6xl md:text-8xl font-black text-slate-900 tracking-tighter uppercase italic leading-[0.8]">
              Security <span className="text-blue-600 drop-shadow-sm">Nodes</span>
            </h1>
          </div>

          <div className="flex flex-wrap gap-4">
             <SecurityStat label="Locked Nodes" value={staff.filter(s => s.lockUntil && new Date(s.lockUntil) > new Date()).length} color="text-red-600" icon={<ShieldX size={18}/>} />
             <SecurityStat label="2FA Protocol" value={staff.filter(s => s.twoFactorEnabled).length} color="text-emerald-600" icon={<Fingerprint size={18}/>} />
             <SecurityStat label="High Risk" value={staff.filter(s => (s.loginAttempts || 0) >= 3).length} color="text-amber-500" icon={<ShieldAlert size={18}/>} />
          </div>
        </div>

        {/* --- SEARCH BAR --- */}
        <div className="group relative max-w-4xl mb-12">
            <div className="absolute inset-0 bg-blue-500/10 blur-2xl rounded-[3rem] group-hover:bg-blue-500/20 transition-all"></div>
            <div className="relative bg-white/80 backdrop-blur-xl p-2 rounded-[2.5rem] shadow-2xl shadow-slate-200/50 flex border border-white">
               <div className="ml-6 my-auto p-3 bg-slate-100 rounded-2xl text-slate-400 group-hover:text-blue-600 transition-colors">
                  <Search size={20} />
               </div>
               <input 
                 type="text" 
                 placeholder="Search Security Identity, Node ID or Role..." 
                 className="w-full bg-transparent border-none py-5 px-6 text-lg font-bold outline-none placeholder:text-slate-300"
                 onChange={(e) => setSearchQuery(e.target.value)}
               />
            </div>
        </div>

        {/* --- DATA GRID --- */}
        {loading ? (
            <div className="h-96 flex flex-col items-center justify-center">
                <RefreshCw className="animate-spin text-blue-600 mb-4" size={48} />
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">Establishing Secure Connection...</p>
            </div>
        ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-8">
                <AnimatePresence mode='popLayout'>
                    {staff
                    .filter(s => s.name.toLowerCase().includes(searchQuery.toLowerCase()))
                    .map((node) => (
                        <NodeSecurityCard 
                            key={node._id} 
                            node={node} 
                            onSelect={() => fetchLogs(node)}
                        />
                    ))}
                </AnimatePresence>
            </div>
        )}
      </div>

      {/* --- CONSOLE MODAL (With Click Outside Close) --- */}
      <AnimatePresence>
        {selectedNode && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }}
            onClick={() => setSelectedNode(null)} // CLICK OUTSIDE TO CLOSE
            className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-900/90 backdrop-blur-md"
          >
             <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 20 }} 
                animate={{ opacity: 1, scale: 1, y: 0 }} 
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                onClick={(e) => e.stopPropagation()} // PREVENT CLOSE ON INTERNAL CLICK
                className="bg-white w-full max-w-5xl rounded-[3.5rem] shadow-[0_0_100px_rgba(0,0,0,0.5)] overflow-hidden flex flex-col md:flex-row h-[700px] border border-white/20"
             >
                <div className="w-full md:w-80 bg-slate-50 p-10 border-r border-slate-100 flex flex-col relative overflow-hidden">
                   <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full blur-3xl -mr-16 -mt-16"></div>
                   
                   <div className="relative mx-auto mb-8 group">
                      <div className={`absolute inset-0 rounded-[3.5rem] blur-xl opacity-20 transition-all ${selectedNode.lockUntil ? 'bg-red-500' : 'bg-green-500'}`}></div>
                      <img src={selectedNode.profileImage} className="relative w-36 h-36 rounded-[3.5rem] object-cover border-8 border-white shadow-2xl transition-transform group-hover:scale-105" />
                      <div className={`absolute -bottom-2 -right-2 p-3 rounded-full border-4 border-white ${selectedNode.lockUntil ? 'bg-red-500' : 'bg-green-500'} text-white shadow-lg`}>
                        {selectedNode.lockUntil ? <Lock size={20}/> : <ShieldCheck size={20}/>}
                      </div>
                   </div>
                   
                   <h2 className="text-3xl font-black text-slate-900 uppercase text-center leading-tight">{selectedNode.name}</h2>
                   <div className="flex justify-center mt-3">
                      <span className="px-4 py-1.5 bg-blue-600 text-[10px] font-black text-white uppercase tracking-widest rounded-full italic shadow-lg shadow-blue-200">
                        {selectedNode.role}
                      </span>
                   </div>
                   
                   <div className="mt-auto space-y-3 relative z-10">
                      <ActionBtn icon={selectedNode.lockUntil ? <Unlock size={18}/> : <Lock size={18}/>} label={selectedNode.lockUntil ? "Restore Access" : "Revoke Access"} onClick={() => handleLockToggle(selectedNode._id)} danger={!selectedNode.lockUntil} />
                      <ActionBtn icon={<LogOut size={18}/>} label="Purge Session" onClick={() => handlePurge(selectedNode._id)} />
                      <button onClick={() => setSelectedNode(null)} className="w-full py-5 rounded-3xl bg-white text-[11px] font-black uppercase text-slate-400 hover:bg-slate-100 hover:text-slate-900 transition-all border border-slate-200">Close Interface</button>
                   </div>
                </div>

                <div className="flex-1 p-12 overflow-y-auto bg-white">
                   <div className="flex items-center justify-between mb-10 pb-6 border-b border-slate-100">
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-slate-900 text-white rounded-2xl shadow-xl shadow-slate-200"><Terminal size={24}/></div>
                        <div>
                            <h3 className="text-2xl font-black uppercase tracking-tighter">System Audit Log</h3>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Real-time Node Monitoring</p>
                        </div>
                      </div>
                      <button onClick={() => setSelectedNode(null)} className="p-4 bg-slate-50 rounded-full hover:bg-red-50 hover:text-red-500 transition-all text-slate-400"><X size={24}/></button>
                   </div>
                   
                   <div className="space-y-4">
                      {auditLogs.length > 0 ? auditLogs.map((log, i) => (
                        <motion.div 
                            initial={{ opacity: 0, x: 20 }} 
                            animate={{ opacity: 1, x: 0 }} 
                            transition={{ delay: i * 0.05 }}
                            key={i} 
                            className="flex items-start gap-5 p-6 bg-slate-50/50 rounded-[2rem] border border-slate-100 hover:border-blue-200 hover:bg-white transition-all group"
                        >
                           <div className="p-3 bg-white rounded-2xl shadow-sm text-blue-600 group-hover:scale-110 transition-transform"><Activity size={20}/></div>
                           <div>
                              <p className="text-base font-black uppercase text-slate-900 tracking-tight">{log.action}</p>
                              <p className="text-[11px] font-bold text-slate-400 mt-1 uppercase flex items-center gap-2"><Clock size={12}/> {new Date(log.timestamp).toLocaleString()}</p>
                           </div>
                        </motion.div>
                      )) : (
                        <div className="text-center py-24">
                           <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
                                <History size={40} className="text-slate-200" />
                           </div>
                           <p className="text-xs font-black uppercase tracking-[0.3em] text-slate-300">No activity detected in registry</p>
                        </div>
                      )}
                   </div>
                </div>
             </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

/* --- ENHANCED SECURITY CARD WITH GLOSS & SHINE --- */

const NodeSecurityCard = ({ node, onSelect }) => {
  const isLocked = node.lockUntil && new Date(node.lockUntil) > new Date();
  const isHighRisk = (node.loginAttempts || 0) >= 3;
  const lastLogin = node.lastLogin ? new Date(node.lastLogin).toLocaleDateString() : 'NEVER';

  return (
    <motion.div 
      layout
      whileHover={{ y: -10, scale: 1.02 }} 
      onClick={onSelect}
      className={`group relative bg-white/70 backdrop-blur-md p-8 rounded-[3.5rem] border-2 cursor-pointer transition-all overflow-hidden shadow-sm hover:shadow-[0_30px_60px_-15px_rgba(0,0,0,0.1)] ${
        isLocked ? 'border-red-200 bg-red-50/10' : 
        isHighRisk ? 'border-amber-200 bg-amber-50/10' : 
        'border-white hover:border-blue-200'
      }`}
    >
       {/* Glass Shine Effect */}
       <div className="absolute top-0 -inset-full h-full w-1/2 z-20 block transform -skew-x-12 bg-gradient-to-r from-transparent via-white/40 to-transparent group-hover:animate-shine" />

       {/* Status Pulse Background */}
       {isLocked && <div className="absolute inset-0 bg-red-500/5 animate-pulse"></div>}

       <div className="flex justify-between items-start mb-8 relative z-10">
          <div className="relative">
            <div className={`absolute inset-0 blur-lg opacity-40 rounded-2xl ${isLocked ? 'bg-red-500' : 'bg-blue-500'}`}></div>
            <img src={node.profileImage} className={`relative w-20 h-20 rounded-[2rem] object-cover border-4 border-white shadow-xl transition-all group-hover:rotate-3 ${isLocked && 'grayscale opacity-60'}`} />
            <div className={`absolute -bottom-2 -right-2 p-2 rounded-full border-4 border-white shadow-lg ${isLocked ? 'bg-red-500' : 'bg-emerald-500'} text-white`}>
               {isLocked ? <Lock size={14}/> : <ShieldCheck size={14}/>}
            </div>
          </div>
          <div className="text-right">
             <div className="flex items-center justify-end gap-2 mb-2">
                <span className={`w-2 h-2 rounded-full ${node.status === 'active' ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]' : 'bg-slate-300'} animate-pulse`}></span>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{node.role}</p>
             </div>
             <p className="text-[10px] font-black text-blue-600 bg-blue-50 px-3 py-1.5 rounded-xl uppercase inline-block border border-blue-100/50">{node.employeeId}</p>
          </div>
       </div>

       <div className="mb-8 relative z-10">
          <h3 className="text-3xl font-black text-slate-900 uppercase tracking-tighter leading-tight group-hover:text-blue-600 transition-colors">{node.name}</h3>
          <div className="flex items-center gap-2 mt-2">
             <Clock size={14} className="text-slate-300"/>
             <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">
                Last Sync: <span className="text-slate-900 font-black">{lastLogin}</span>
             </p>
          </div>
       </div>

       {/* THREAT GAUGE */}
       <div className="bg-slate-50/80 backdrop-blur-sm p-6 rounded-[2.5rem] mb-6 border border-white group-hover:bg-white transition-all relative z-10 shadow-inner">
          <div className="flex justify-between items-center mb-3">
             <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <Activity size={12} className={node.loginAttempts >= 3 ? 'text-red-500' : 'text-blue-500'}/> Security Threat
             </p>
             <p className={`text-xs font-black ${node.loginAttempts >= 4 ? 'text-red-600' : node.loginAttempts >= 2 ? 'text-amber-500' : 'text-slate-900'}`}>{node.loginAttempts || 0}/5</p>
          </div>
          <div className="h-3 bg-slate-200/50 rounded-full overflow-hidden p-0.5 border border-slate-100">
             <motion.div 
               initial={{ width: 0 }} 
               animate={{ width: `${((node.loginAttempts || 0) / 5) * 100}%` }}
               className={`h-full rounded-full shadow-[0_0_10px_rgba(0,0,0,0.1)] ${
                 node.loginAttempts >= 4 ? 'bg-gradient-to-r from-red-600 to-orange-500' : 
                 node.loginAttempts >= 2 ? 'bg-gradient-to-r from-amber-500 to-yellow-400' : 
                 'bg-gradient-to-r from-blue-600 to-cyan-400'
                }`}
             />
          </div>
       </div>

       {/* PROTOCOL LIST */}
       <div className="grid grid-cols-2 gap-3 relative z-10">
          <SecurityIconBox icon={<Fingerprint size={16}/>} label="2FA Protocol" active={node.twoFactorEnabled} />
          <SecurityIconBox icon={<Smartphone size={16}/>} label="Trusted Device" active={!!node.deviceToken} />
       </div>
       
       <div className="mt-4 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all pt-2 border-t border-slate-100">
          <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest flex items-center gap-1">Open Node Interface <ChevronRight size={14}/></p>
       </div>
    </motion.div>
  );
};

const SecurityIconBox = ({ icon, label, active }) => (
  <div className={`flex items-center gap-3 p-4 rounded-2xl border transition-all ${active ? 'bg-white border-slate-100 shadow-sm' : 'bg-slate-50/50 border-transparent opacity-40 grayscale'}`}>
    <div className={`${active ? 'text-blue-600' : 'text-slate-300'}`}>{icon}</div>
    <span className="text-[9px] font-black uppercase tracking-tight text-slate-500">{label}</span>
  </div>
);

const SecurityStat = ({ label, value, color, icon }) => (
  <motion.div 
    whileHover={{ scale: 1.05 }}
    className="bg-white px-8 py-7 rounded-[2.5rem] border border-white shadow-[0_15px_30px_-10px_rgba(0,0,0,0.05)] flex flex-col justify-center min-w-[200px]"
  >
    <div className="flex items-center gap-3 mb-2">
      <div className={`p-2.5 rounded-2xl bg-slate-50 ${color} shadow-inner`}>{icon}</div>
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{label}</p>
    </div>
    <p className={`text-4xl font-black ${color} tracking-tighter`}>{value}</p>
  </motion.div>
);

const ActionBtn = ({ icon, label, onClick, danger }) => (
  <button onClick={onClick} className={`group w-full flex items-center gap-4 p-6 rounded-[2.5rem] font-black text-[12px] uppercase tracking-[0.1em] transition-all relative overflow-hidden ${
    danger 
    ? 'bg-red-600 text-white shadow-2xl shadow-red-200 hover:bg-red-700' 
    : 'bg-slate-900 text-white hover:bg-blue-600 shadow-2xl shadow-slate-200'}`}>
    <div className="p-2 bg-white/20 rounded-xl">{icon}</div>
    {label}
  </button>
);

export default StaffSecurity;