import React, { useState, useEffect, useContext } from 'react';
import { AppContext } from '../../context/AppContext';
import { 
  Zap, Award, AlertTriangle, Search, 
  MessageSquare, Star, Plus, Minus,
  BarChart3, ShieldAlert, SortAsc, 
  RefreshCw, TrendingUp, Trophy, X, Save
} from 'lucide-react';
import { toast } from 'react-toastify';
import { motion, AnimatePresence } from 'framer-motion';

const StaffPerformance = () => {
  const { authAxios } = useContext(AppContext);
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDept, setSelectedDept] = useState("all");
  const [sortBy, setSortBy] = useState("rating"); // rating, tasks, warnings
  const [noteModal, setNoteModal] = useState(null); // For editing admin notes

  useEffect(() => { fetchPerformanceData(); }, [selectedDept, sortBy]);

  const fetchPerformanceData = async () => {
    try {
      setLoading(true);
      const res = await authAxios.get('/staffro/all');
      let data = res.data.data;
      
      if (selectedDept !== "all") data = data.filter(s => s.department === selectedDept);
      
      // Advanced Sorting Logic
      data.sort((a, b) => {
        if (sortBy === "tasks") return b.totalTasksCompleted - a.totalTasksCompleted;
        if (sortBy === "warnings") return b.warnings - a.warnings;
        return b.performanceRating - a.performanceRating;
      });

      setStaff(data);
    } catch (err) { toast.error("Analytics Sync Failed"); }
    finally { setLoading(false); }
  };

  const handleQuickUpdate = async (staffId, field, value) => {
    try {
      const res = await authAxios.patch('/staffro/performance/update', {
        staffId,
        [field]: value
      });
      if (res.data.success) {
        setStaff(prev => prev.map(s => s._id === staffId ? res.data.data : s));
        if (field !== 'adminNotes') toast.info(`${field.toUpperCase()} Synced`, { autoClose: 500 });
      }
    } catch (err) { toast.error("Protocol Error"); }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] pt-32 pb-10 px-4 md:px-10 font-sans">
      <div className="max-w-[1600px] mx-auto">
        
        {/* --- TOP HUD --- */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end mb-12 gap-8">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <span className="w-3 h-3 bg-blue-600 rounded-full animate-pulse"></span>
              <p className="text-[10px] font-black uppercase tracking-[0.5em] text-slate-400">System Live / Performance Hud</p>
            </div>
            <h1 className="text-5xl md:text-7xl font-black text-slate-900 tracking-tighter uppercase italic leading-none">
              Efficiency <span className="text-blue-600">Core</span>
            </h1>
          </div>

          <div className="flex flex-wrap gap-4">
            <SummaryBox label="Fleet Rating" value={(staff.reduce((acc, s) => acc + (s.performanceRating || 0), 0) / staff.length || 0).toFixed(1)} icon={<Trophy className="text-amber-500"/>} />
            <SummaryBox label="Total Output" value={staff.reduce((acc, s) => acc + (s.totalTasksCompleted || 0), 0)} icon={<Zap className="text-blue-500"/>} />
            <SummaryBox label="Critical Nodes" value={staff.filter(s => s.warnings > 3).length} icon={<ShieldAlert className="text-red-500"/>} />
          </div>
        </div>

        {/* --- COMMAND CENTER --- */}
        <div className="bg-white p-3 rounded-[2.5rem] shadow-xl shadow-slate-200/50 mb-10 flex flex-col lg:flex-row gap-3 border border-white">
          <div className="relative flex-1">
            <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300" size={20} />
            <input 
              type="text" 
              placeholder="Search Identity..." 
              className="w-full bg-slate-50 border-none rounded-[1.8rem] py-5 pl-16 pr-6 text-sm font-bold outline-none"
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <select value={selectedDept} onChange={(e) => setSelectedDept(e.target.value)} className="bg-slate-50 text-slate-500 px-8 py-5 rounded-[1.8rem] font-black text-[10px] uppercase tracking-widest outline-none cursor-pointer">
              <option value="all">Global Units</option>
              {["HR", "Operations", "Support", "Finance", "Technical", "Sales"].map(d => <option key={d} value={d}>{d} Unit</option>)}
            </select>
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="bg-slate-900 text-blue-400 px-8 py-5 rounded-[1.8rem] font-black text-[10px] uppercase tracking-widest outline-none cursor-pointer shadow-lg">
              <option value="rating">Sort: Top Rated</option>
              <option value="tasks">Sort: Most Tasks</option>
              <option value="warnings">Sort: High Risk</option>
            </select>
          </div>
        </div>

        {/* --- PERFORMANCE GRID --- */}
        {loading ? (
            <div className="h-96 flex flex-col items-center justify-center">
                <RefreshCw className="animate-spin text-blue-600 mb-4" size={40} />
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Calculating Node Efficiency...</p>
            </div>
        ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
                <AnimatePresence mode='popLayout'>
                    {staff
                    .filter(s => s.name.toLowerCase().includes(searchQuery.toLowerCase()))
                    .map((node, index) => (
                        <PerformanceNode 
                            key={node._id} 
                            node={node} 
                            rank={index + 1}
                            onUpdate={handleQuickUpdate}
                            onEditNote={() => setNoteModal(node)}
                        />
                    ))}
                </AnimatePresence>
            </div>
        )}
      </div>

      {/* --- ADMIN NOTE MODAL --- */}
      <AnimatePresence>
        {noteModal && (
            <div className="fixed inset-0 z-[1000] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md">
                <motion.div initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 50 }} className="bg-white w-full max-w-lg rounded-[3rem] p-10 shadow-2xl overflow-hidden relative">
                    <button onClick={() => setNoteModal(null)} className="absolute top-8 right-8 text-slate-300 hover:text-red-500"><X/></button>
                    <div className="flex items-center gap-4 mb-8">
                        <img src={noteModal.profileImage} className="w-14 h-14 rounded-2xl object-cover" />
                        <div>
                            <h3 className="font-black text-slate-900 uppercase leading-none">{noteModal.name}</h3>
                            <p className="text-[10px] font-bold text-slate-400 uppercase mt-1">Incident Registry</p>
                        </div>
                    </div>
                    <textarea 
                        autoFocus
                        defaultValue={noteModal.adminNotes}
                        onBlur={(e) => handleQuickUpdate(noteModal._id, 'adminNotes', e.target.value)}
                        className="w-full h-48 bg-slate-50 rounded-3xl p-6 text-sm font-medium outline-none focus:ring-2 focus:ring-blue-600/20 border-none"
                        placeholder="Type internal observations..."
                    />
                    <button onClick={() => setNoteModal(null)} className="w-full mt-6 py-4 bg-slate-900 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2">
                        <Save size={14}/> Save Observations
                    </button>
                </motion.div>
            </div>
        )}
      </AnimatePresence>
    </div>
  );
};

/* --- SUB COMPONENTS --- */

const SummaryBox = ({ label, value, icon }) => (
  <div className="bg-white px-8 py-6 rounded-[2.5rem] border border-slate-100 shadow-sm flex flex-col justify-center min-w-[160px]">
    <div className="flex items-center gap-2 mb-1">
      <div className="p-1.5 bg-slate-50 rounded-lg">{icon}</div>
      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{label}</p>
    </div>
    <p className="text-3xl font-black text-slate-900 tracking-tighter">{value}</p>
  </div>
);

const PerformanceNode = ({ node, rank, onUpdate, onEditNote }) => {
  const isHighRisk = node.warnings > 3;

  return (
    <motion.div 
      layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
      className={`bg-white p-10 rounded-[4.5rem] border-2 transition-all group relative overflow-hidden ${isHighRisk ? 'border-red-100 shadow-2xl shadow-red-50 animate-pulse-subtle' : 'border-slate-50 shadow-sm hover:shadow-2xl hover:border-blue-100'}`}
    >
      {/* Rank Indicator */}
      <div className={`absolute -right-4 -top-4 text-[130px] font-black italic select-none leading-none opacity-5 transition-colors group-hover:opacity-10 ${rank <= 3 ? 'text-amber-500' : 'text-slate-900'}`}>
        {rank}
      </div>

      <div className="relative z-10">
        <div className="flex items-center gap-5 mb-10">
          <div className="relative">
            {/* Profile Ring for Top 3 */}
            <div className={`absolute -inset-2 rounded-[2.5rem] border-2 border-dashed ${rank === 1 ? 'border-amber-400 animate-spin-slow' : rank === 2 ? 'border-slate-400' : rank === 3 ? 'border-orange-400' : 'border-transparent'}`}></div>
            <img src={node.profileImage} className="w-20 h-20 rounded-[2.2rem] object-cover border-4 border-white shadow-xl relative z-10" />
            <div className={`absolute -bottom-2 -right-2 w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-black border-4 border-white relative z-20 ${node.performanceRating >= 4 ? 'bg-green-500 text-white' : 'bg-slate-900 text-white'}`}>
              {node.performanceRating}
            </div>
          </div>
          <div>
            <h3 className="text-2xl font-black text-slate-900 uppercase tracking-tighter leading-none group-hover:text-blue-600 transition-colors">{node.name}</h3>
            <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-widest flex items-center gap-1.5">
                <BarChart3 size={12} className="text-blue-500"/> {node.department} Unit
            </p>
          </div>
        </div>

        {/* Stats Section */}
        <div className="grid grid-cols-2 gap-4 mb-8">
          <StatMiniBox 
            label="Productivity" value={node.totalTasksCompleted} icon={<Zap size={14}/>} color="text-blue-600" bg="bg-blue-50"
            onPlus={() => onUpdate(node._id, 'totalTasksCompleted', (node.totalTasksCompleted || 0) + 1)}
            onMinus={() => onUpdate(node._id, 'totalTasksCompleted', Math.max(0, (node.totalTasksCompleted || 0) - 1))}
          />
          <StatMiniBox 
            label="Incidents" value={node.warnings} icon={<ShieldAlert size={14}/>} color="text-red-600" bg="bg-red-50"
            onPlus={() => onUpdate(node._id, 'warnings', (node.warnings || 0) + 1)}
            onMinus={() => onUpdate(node._id, 'warnings', Math.max(0, (node.warnings || 0) - 1))}
          />
        </div>

        {/* Efficiency Meter */}
        <div className="space-y-4 mb-10">
            <div className="flex justify-between items-center">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Efficiency Gauge</p>
                <span className={`text-xs font-black px-2 py-1 rounded-md ${node.performanceRating >= 4 ? 'bg-green-100 text-green-600' : 'bg-slate-100 text-slate-600'}`}>
                    {(node.performanceRating * 20).toFixed(0)}%
                </span>
            </div>
            <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <motion.div initial={{ width: 0 }} animate={{ width: `${node.performanceRating * 20}%` }} className={`h-full rounded-full ${node.performanceRating >= 4 ? 'bg-green-500 shadow-[0_0_15px_rgba(34,197,94,0.4)]' : node.performanceRating >= 2.5 ? 'bg-blue-600' : 'bg-red-500'}`} />
            </div>
            {/* Star Rating Interaction */}
            <div className="flex justify-between gap-1.5">
                {[1,2,3,4,5].map(star => (
                    <button key={star} onClick={() => onUpdate(node._id, 'performanceRating', star)} className={`flex-1 py-3 rounded-2xl border transition-all ${node.performanceRating >= star ? 'bg-amber-400 border-amber-400 text-white shadow-lg' : 'bg-white border-slate-100 text-slate-200 hover:border-amber-200'}`}>
                        <Star size={12} fill={node.performanceRating >= star ? "currentColor" : "none"}/>
                    </button>
                ))}
            </div>
        </div>

        {/* Note Trigger */}
        <button onClick={onEditNote} className="w-full p-6 bg-slate-50 rounded-[2.5rem] flex flex-col items-start gap-2 hover:bg-slate-900 group/note transition-all">
            <div className="flex items-center gap-2">
                <MessageSquare size={12} className="text-slate-400 group-hover/note:text-blue-400" />
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest group-hover/note:text-slate-500">Node History</span>
            </div>
            <p className="text-[11px] text-slate-500 italic text-left line-clamp-2 group-hover/note:text-slate-400 transition-colors">
                "{node.adminNotes || 'No performance incidents or commendations recorded for this personnel node.'}"
            </p>
        </button>
      </div>
    </motion.div>
  );
};

const StatMiniBox = ({ label, value, icon, color, bg, onPlus, onMinus }) => (
    <div className={`${bg} p-5 rounded-[2.5rem] border border-transparent hover:border-white transition-all`}>
        <div className={`flex items-center gap-2 mb-2 ${color}`}>
            {icon}
            <span className="text-[8px] font-black uppercase tracking-widest">{label}</span>
        </div>
        <div className="flex items-center justify-between">
            <p className={`text-2xl font-black ${color === 'text-red-600' ? 'text-red-600' : 'text-slate-900'}`}>{value || 0}</p>
            <div className="flex flex-col gap-0.5">
                <button onClick={onPlus} className="p-1 hover:bg-white rounded-lg transition-colors"><Plus size={12} className={color}/></button>
                <button onClick={onMinus} className="p-1 hover:bg-white rounded-lg transition-colors"><Minus size={12} className="text-slate-400"/></button>
            </div>
        </div>
    </div>
);

export default StaffPerformance;