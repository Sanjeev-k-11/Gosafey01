import React, { useState, useEffect, useContext, useMemo } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { AppContext } from '../context/AppContext';
import { 
  Users, Search, ShieldAlert, ShieldCheck, 
  Mail, Phone, X, AlertTriangle, 
  RefreshCcw, ChevronDown, ChevronUp, Zap, Shield, 
  Filter, ArrowRight, ArrowLeft, MoreHorizontal, History
} from 'lucide-react';

const FraudManagement = () => {
  const { backendUrl, adminToken } = useContext(AppContext);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedUser, setExpandedUser] = useState(null);
  const [autoBlock, setAutoBlock] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [actionLoading, setActionLoading] = useState(null);

  const itemsPerPage = 50;
  const config = { headers: { token: adminToken } };

  // 1. FETCH REAL DATA FROM BACKEND
  const fetchData = async () => {
    setLoading(true);
    try {
      const { data } = await axios.get(`${backendUrl}/admin/fraud-dashboard`, config);
      if (data.success) {
        setUsers(data.data);
        setAutoBlock(data.autoBlockStatus);
      }
    } catch (error) {
      console.error("Error fetching data", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // 2. LIVE STATS CALCULATION
  const stats = useMemo(() => {
    if (users.length === 0) return { total: 0, autoBlocked: 0, avgScore: 0, highRisk: 0 };
    const total = users.length;
    const autoBlocked = users.filter(u => u.isBlocked && u.blockReason?.toLowerCase().includes('auto')).length;
    const highRisk = users.filter(u => u.fraudScore > 80).length;
    const avgScore = Math.round(users.reduce((acc, curr) => acc + (curr.fraudScore || 0), 0) / total);
    return { total, autoBlocked, avgScore, highRisk };
  }, [users]);

  // 3. TOGGLE GLOBAL AUTO-BLOCK SETTING
  const handleToggleAutoBlock = async () => {
    const prevState = autoBlock;
    try {
      setAutoBlock(!autoBlock);
      const { data } = await axios.post(`${backendUrl}/admin/toggle-autoblock`, { enabled: !autoBlock }, config);
      if (!data.success) setAutoBlock(prevState);
    } catch (error) {
      setAutoBlock(prevState);
      alert("Failed to update system settings");
    }
  };

  // 4. BLOCK / UNBLOCK (RESTORE) ACTION
  const handleBlockAction = async (userId, currentBlockedStatus) => {
    let reason = "";
    if (!currentBlockedStatus) {
      reason = window.prompt("Enter reason for blocking this user:");
      if (!reason) return;
    } else {
      if (!window.confirm("Restore this user's access?")) return;
    }

    setActionLoading(userId);
    try {
      const { data } = await axios.post(`${backendUrl}/admin/manual-block`, {
        userId,
        isBlocked: !currentBlockedStatus,
        reason: !currentBlockedStatus ? reason : ""
      }, config);

      if (data.success) {
        setUsers(users.map(u => u._id === userId ? { 
          ...u, 
          isBlocked: !currentBlockedStatus, 
          blockReason: reason, 
          fraudScore: !currentBlockedStatus ? 100 : 0 
        } : u));
      }
    } catch (error) {
      alert("Operation failed");
    } finally {
      setActionLoading(null);
    }
  };

  // 5. SEARCH & PAGINATION LOGIC
  const filteredUsers = users.filter(user => 
    user.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.phone.includes(searchQuery)
  );
  const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);
  const paginatedUsers = filteredUsers.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div className="min-h-screen bg-[#FDFDFD] p-4 md:p-10 text-slate-900 font-sans">
      <div className="max-w-7xl mx-auto">
        
        {/* Header & Global Switch */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
          <div className="text-left">
            <h1 className="text-4xl font-black tracking-tight text-slate-900 flex items-center gap-3">
              <ShieldAlert className="text-red-500" size={38} />
              Fraud Dashboard
            </h1>
            <p className="text-slate-500 mt-2 font-medium">Real-time platform security & user moderation</p>
          </div>

          <div className="bg-white/60 backdrop-blur-xl border border-white shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-4 rounded-[2.5rem] flex items-center gap-6 pr-8">
            <div className={`p-3 rounded-2xl ${autoBlock ? 'bg-red-50 text-red-500' : 'bg-emerald-50 text-emerald-500'}`}>
              <Zap size={24} />
            </div>
            <div className="text-left">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">System Guardian</p>
              <p className="text-sm font-bold text-slate-700">{autoBlock ? 'Auto-Block: ON' : 'Manual Mode'}</p>
            </div>
            <button 
              onClick={handleToggleAutoBlock}
              className={`relative w-14 h-7 rounded-full transition-all duration-300 ${autoBlock ? 'bg-red-500 shadow-lg shadow-red-100' : 'bg-slate-200'}`}
            >
              <div className={`absolute top-1 w-5 h-5 bg-white rounded-full transition-all duration-300 ${autoBlock ? 'left-8' : 'left-1'}`} />
            </button>
          </div>
        </div>

        {/* Real Stats Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 mb-10">
           <StatCard label="Flagged Users" value={stats.total} color="red" icon={AlertTriangle} />
           <StatCard label="Auto-Blocked" value={stats.autoBlocked} color="orange" icon={Shield} />
           <StatCard label="Avg Risk" value={`${stats.avgScore}%`} color="blue" icon={History} />
           <StatCard label="High Risk" value={stats.highRisk} color="rose" icon={Zap} />
        </div>

        {/* Search Bar */}
        <div className="relative mb-8 group">
          <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-red-500 transition-colors" size={20} />
          <input 
            type="text"
            placeholder="Search by name or phone number..."
            className="w-full bg-white border border-slate-100 rounded-[2rem] py-5 pl-16 pr-8 focus:outline-none focus:ring-4 focus:ring-red-500/5 focus:border-red-200 transition-all shadow-sm text-lg font-medium"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* User Cards List */}
        <div className="space-y-5">
          {loading ? (
             <div className="py-20 text-center animate-pulse text-slate-400 font-black text-xl tracking-widest uppercase">Scanning Database...</div>
          ) : (
            paginatedUsers.map((user) => (
              <SuspectCard 
                key={user._id}
                user={user}
                isExpanded={expandedUser === user._id}
                onExpand={() => setExpandedUser(expandedUser === user._id ? null : user._id)}
                onBlockAction={handleBlockAction}
                actionLoading={actionLoading === user._id}
              />
            ))
          )}
        </div>

        {/* Pagination Controls */}
        {!loading && totalPages > 1 && (
          <div className="flex justify-center items-center gap-8 mt-14 pb-12">
            <button 
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(p => p - 1)}
              className="p-5 rounded-full bg-white border border-slate-100 shadow-sm disabled:opacity-20 hover:bg-slate-50 transition-all"
            >
              <ArrowLeft size={24}/>
            </button>
            <span className="font-black text-slate-400 uppercase tracking-widest text-xs">Page {currentPage} of {totalPages}</span>
            <button 
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage(p => p + 1)}
              className="p-5 rounded-full bg-white border border-slate-100 shadow-sm disabled:opacity-20 hover:bg-slate-50 transition-all"
            >
              <ArrowRight size={24}/>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

// --- Sub Component: User Card ---
const SuspectCard = ({ user, isExpanded, onExpand, onBlockAction, actionLoading }) => {
  const score = user.fraudScore || 0;
  const isBlocked = user.isBlocked;
  const scoreColor = score > 80 ? 'text-red-500' : score > 50 ? 'text-orange-500' : 'text-emerald-500';
  const scoreBg = score > 80 ? 'bg-red-50' : score > 50 ? 'bg-orange-50' : 'bg-emerald-50';

  return (
    <motion.div layout className={`bg-white/80 backdrop-blur-md border border-white rounded-[2.5rem] overflow-hidden transition-all duration-500 ${isExpanded ? 'shadow-2xl ring-1 ring-slate-100' : 'shadow-sm hover:shadow-md'}`}>
      
      {/* Minimized Area */}
      <div onClick={onExpand} className="p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer">
        <div className="flex items-center gap-6">
          <div className={`w-16 h-16 rounded-[1.5rem] flex items-center justify-center font-black text-2xl shadow-inner ${isBlocked ? 'bg-red-100 text-red-500' : 'bg-slate-100 text-slate-400'}`}>
            {user.fullName?.charAt(0) || 'U'}
          </div>
          <div className="text-left">
            <h3 className="font-black text-slate-800 text-xl tracking-tight leading-none mb-2">{user.fullName}</h3>
            <div className="flex items-center gap-3">
              <span className="text-sm font-bold text-slate-400">{user.phone}</span>
              <span className={`px-3 py-0.5 rounded-full text-[10px] font-black uppercase border border-current ${scoreColor} ${scoreBg}`}>
                Risk: {score}%
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between md:justify-end gap-8">
          <div className="text-right hidden sm:block">
            <p className="text-[10px] font-black text-slate-300 uppercase italic tracking-widest">Account Status</p>
            {isBlocked ? (
              <span className="text-red-500 font-bold text-sm flex items-center gap-1.5 justify-end"><ShieldAlert size={14}/> Restricted</span>
            ) : (
              <span className="text-emerald-500 font-bold text-sm flex items-center gap-1.5 justify-end"><ShieldCheck size={14}/> Verified</span>
            )}
          </div>
          {isExpanded ? <ChevronUp className="text-slate-300"/> : <ChevronDown className="text-slate-300"/>}
        </div>
      </div>

      {/* Expanded Area */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="px-8 pb-10 border-t border-slate-50 bg-slate-50/30">
            <div className="pt-10 grid grid-cols-1 lg:grid-cols-3 gap-12">
              
              {/* Activity Column */}
              <div className="space-y-4">
                <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] mb-6 text-left">Behavioral Profile</h4>
                <div className="space-y-3">
                  <ActivityItem label="Cancellations" value={user.cancellationCount || 0} />
                  <ActivityItem label="Warnings" value={user.warningCount || 0} />
                  <ActivityItem label="Total Rides" value={user.totalRides || 0} />
                  <ActivityItem label="Joined" value={new Date(user.createdAt).toLocaleDateString()} />
                  {isBlocked && (
                    <div className="bg-red-50 p-5 rounded-3xl border border-red-100 mt-5 text-left">
                       <p className="text-[10px] font-black text-red-400 uppercase mb-2">Primary Reason</p>
                       <p className="text-xs font-bold text-red-700 leading-relaxed">{user.blockReason || "Suspicious behavior detected by system."}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Assessment Column */}
              <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm text-left relative overflow-hidden">
                <div className="absolute top-0 right-0 p-10 opacity-[0.03] rotate-12 text-slate-900"><Zap size={120}/></div>
                <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] mb-8">Security Assessment</h4>
                <div className="flex items-end justify-between mb-4">
                  <p className="text-sm font-bold text-slate-600">Risk Probability</p>
                  <p className={`text-5xl font-black ${scoreColor}`}>{score}%</p>
                </div>
                <div className="w-full h-4 bg-slate-100 rounded-full overflow-hidden">
                  <motion.div initial={{ width: 0 }} animate={{ width: `${score}%` }} className={`h-full ${score > 70 ? 'bg-red-500' : 'bg-emerald-500'}`} />
                </div>
                <p className="text-[11px] text-slate-400 mt-6 leading-relaxed font-medium text-center italic">User is flagged based on device matching, cancellation spikes, and payment dispute history.</p>
              </div>

              {/* Action Column */}
              <div className="flex flex-col gap-4 justify-center">
                {isBlocked ? (
                  <button 
                    onClick={() => onBlockAction(user._id, true)}
                    disabled={actionLoading}
                    className="w-full py-5 rounded-[1.5rem] font-black text-xs uppercase tracking-widest flex items-center justify-center gap-3 bg-emerald-500 text-white shadow-xl shadow-emerald-100 hover:bg-emerald-600 transition-all hover:scale-[1.02] active:scale-95"
                  >
                    {actionLoading ? <RefreshCcw className="animate-spin" size={20}/> : <><ShieldCheck size={20}/> Restore User Access</>}
                  </button>
                ) : (
                  <button 
                    onClick={() => onBlockAction(user._id, false)}
                    disabled={actionLoading}
                    className="w-full py-5 rounded-[1.5rem] font-black text-xs uppercase tracking-widest flex items-center justify-center gap-3 bg-red-500 text-white shadow-xl shadow-red-100 hover:bg-red-600 transition-all hover:scale-[1.02] active:scale-95"
                  >
                    {actionLoading ? <RefreshCcw className="animate-spin" size={20}/> : <><ShieldAlert size={20}/> Restrict This Suspect</>}
                  </button>
                )}
                
                <button className="w-full py-5 rounded-[1.5rem] bg-white border border-slate-200 font-black text-xs uppercase text-slate-600 tracking-widest hover:bg-slate-50 transition-all flex items-center justify-center gap-2">
                  <MoreHorizontal size={20}/> Deep Profile Audit
                </button>
              </div>

            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

// --- Small Helper Components ---
const StatCard = ({ label, value, color, icon: Icon }) => (
  <div className="bg-white border border-slate-50 p-6 md:p-8 rounded-[2.5rem] shadow-sm flex items-center gap-6">
    <div className={`p-4 rounded-2xl bg-${color}-50 text-${color}-500 shadow-sm`}><Icon size={26}/></div>
    <div className="text-left">
      <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-1">{label}</p>
      <p className="text-3xl font-black text-slate-800">{value}</p>
    </div>
  </div>
);

const ActivityItem = ({ label, value }) => (
  <div className="flex justify-between items-center py-3 border-b border-slate-100/60">
    <span className="text-xs font-bold text-slate-400">{label}</span>
    <span className="text-sm font-black text-slate-700">{value}</span>
  </div>
);

export default FraudManagement;