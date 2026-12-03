import React, { useContext, useEffect, useState } from "react";
import { AppContext } from "../context/AppContext";
import { toast } from "react-toastify";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Plus, Trash2, Power, Clock, Target, 
  Trophy, Zap, PlusCircle, LayoutDashboard,
  Filter, AlertCircle, CheckCircle2, X
} from "lucide-react";

const AdminIncentives = () => {
  const { authAxios } = useContext(AppContext);
  const [incentives, setIncentives] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    type: "milestone",
    rewardAmount: "",
    targetCount: "",
    startTime: "",
    endTime: "",
  });

  const fetchIncentives = async () => {
    try {
      const { data } = await authAxios.get("/admin/incentives/all");
      if (data.success) setIncentives(data.rules);
    } catch (error) {
      toast.error("Failed to load incentives");
    }
  };

  useEffect(() => { fetchIncentives(); }, []);

  const handleToggle = async (id) => {
    try {
      const { data } = await authAxios.patch(`/admin/incentives/toggle/${id}`);
      if (data.success) {
        toast.success(data.message);
        fetchIncentives();
      }
    } catch (error) { toast.error("Update failed"); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure? This will stop current driver progress.")) return;
    try {
      const { data } = await authAxios.delete(`/admin/incentives/${id}`);
      if (data.success) {
        toast.success("Rule deleted successfully");
        fetchIncentives();
      }
    } catch (error) { toast.error("Delete failed"); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const { data } = await authAxios.post("/admin/incentives/create", formData);
      if (data.success) {
        toast.success("New Rule Launched! 🚀");
        setShowModal(false);
        fetchIncentives();
        setFormData({ title: "", type: "milestone", rewardAmount: "", targetCount: "", startTime: "", endTime: "" });
      }
    } catch (error) { toast.error(error.response?.data?.message || "Error creating rule"); }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFB] text-slate-900 pb-20 font-sans">
      <div className="max-w-6xl mx-auto p-6 space-y-8">
        
        {/* --- HEADER --- */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 pt-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
               <Trophy className="text-amber-500" size={24} />
               <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.3em]">System Management</p>
            </div>
            <h1 className="text-4xl font-black italic tracking-tighter uppercase text-slate-900">Driver Incentives</h1>
          </div>
          <button 
            onClick={() => setShowModal(true)}
            className="group bg-slate-900 text-white px-6 py-4 rounded-[1.5rem] flex items-center gap-3 hover:bg-slate-800 active:scale-95 transition-all shadow-xl shadow-slate-200"
          >
            <PlusCircle size={20} className="group-hover:rotate-90 transition-transform" />
            <span className="font-black uppercase text-xs tracking-widest">Create New Rule</span>
          </button>
        </header>

        {/* --- STATS OVERVIEW --- */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard label="Total Rules" value={incentives.length} icon={LayoutDashboard} color="slate" />
            <StatCard label="Active Now" value={incentives.filter(i => i.isActive).length} icon={CheckCircle2} color="emerald" />
            <StatCard label="Milestones" value={incentives.filter(i => i.type === 'milestone').length} icon={Target} color="blue" />
            <StatCard label="Peak Boost" value={incentives.filter(i => i.type !== 'milestone').length} icon={Zap} color="orange" />
        </div>

        {/* --- INCENTIVES GRID --- */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence>
            {incentives.map((item, index) => (
              <motion.div 
                key={item._id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className={`group bg-white p-6 rounded-[2.5rem] border-2 transition-all relative overflow-hidden ${item.isActive ? 'border-white shadow-[0_20px_50px_rgba(0,0,0,0.04)]' : 'border-slate-100 opacity-60 grayscale'}`}
              >
                {/* Type Badge */}
                <div className="flex justify-between items-center mb-6">
                  <div className={`px-3 py-1.5 rounded-xl flex items-center gap-2 ${item.type === 'milestone' ? 'bg-blue-50 text-blue-600' : 'bg-orange-50 text-orange-600'}`}>
                    {item.type === 'milestone' ? <Target size={14} /> : <Zap size={14} fill="currentColor" />}
                    <span className="text-[10px] font-black uppercase tracking-wider">{item.type.replace('_', ' ')}</span>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleToggle(item._id)} className={`p-2 rounded-xl transition-colors ${item.isActive ? 'bg-emerald-50 text-emerald-500' : 'bg-slate-100 text-slate-400'}`}>
                      <Power size={16} />
                    </button>
                    <button onClick={() => handleDelete(item._id)} className="p-2 bg-red-50 text-red-400 rounded-xl hover:bg-red-500 hover:text-white transition-all">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                <div className="space-y-1 mb-6">
                  <h3 className="font-black text-slate-800 uppercase tracking-tight text-xl leading-none">{item.title}</h3>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Incentive Reward</p>
                  <p className="text-3xl font-black text-emerald-500 italic">₹{item.rewardAmount}</p>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-slate-50">
                  <div className="flex items-center gap-2">
                    {item.type === 'milestone' ? (
                      <div className="flex items-center gap-1.5 text-slate-500">
                        <Target size={14} />
                        <span className="text-xs font-black italic">{item.targetCount} Rides</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 text-slate-500">
                        <Clock size={14} />
                        <span className="text-xs font-black italic uppercase">{item.startTime} - {item.endTime}</span>
                      </div>
                    )}
                  </div>
                  <span className={`text-[9px] font-black uppercase tracking-[0.2em] ${item.isActive ? 'text-emerald-500' : 'text-slate-300'}`}>
                    {item.isActive ? 'Live' : 'Paused'}
                  </span>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* --- EMPTY STATE --- */}
        {incentives.length === 0 && (
            <div className="flex flex-col items-center justify-center py-20 bg-white rounded-[3rem] border-2 border-dashed border-slate-200">
                <AlertCircle className="text-slate-200 mb-4" size={64} />
                <p className="font-black uppercase text-slate-400 tracking-widest">No Bonus Rules Found</p>
                <button onClick={() => setShowModal(true)} className="mt-4 text-amber-500 font-black text-xs uppercase tracking-widest border-b-2 border-amber-200">Create your first rule</button>
            </div>
        )}
      </div>

      {/* --- CREATE MODAL --- */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setShowModal(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.form 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              onSubmit={handleSubmit}
              className="relative bg-white p-8 rounded-[3rem] w-full max-w-lg shadow-2xl space-y-6"
            >
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-black italic tracking-tighter uppercase">New Reward Rule</h2>
                <button type="button" onClick={() => setShowModal(false)} className="p-2 hover:bg-slate-100 rounded-full">
                  <X size={20} />
                </button>
              </div>
              
              <div className="space-y-4">
                <div className="group">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Rule Title</label>
                  <input required type="text" placeholder="e.g. Weekend Warrior" 
                    className="w-full bg-slate-50 border-none rounded-2xl p-4 mt-1 font-bold text-slate-700 focus:ring-2 focus:ring-amber-400 transition-all" 
                    value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Type</label>
                    <select className="w-full bg-slate-50 border-none rounded-2xl p-4 mt-1 font-bold text-slate-700 focus:ring-2 focus:ring-amber-400 transition-all" 
                      value={formData.type} onChange={e => setFormData({...formData, type: e.target.value})}>
                      <option value="milestone">Milestone</option>
                      <option value="per_ride_bonus">Peak Hour</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Reward (₹)</label>
                    <input required type="number" placeholder="200"
                      className="w-full bg-slate-50 border-none rounded-2xl p-4 mt-1 font-bold text-emerald-600 focus:ring-2 focus:ring-emerald-400 transition-all" 
                      value={formData.rewardAmount} onChange={e => setFormData({...formData, rewardAmount: e.target.value})} />
                  </div>
                </div>

                {formData.type === 'milestone' ? (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Target Ride Count</label>
                    <input required type="number" placeholder="10"
                      className="w-full bg-slate-50 border-none rounded-2xl p-4 mt-1 font-bold text-slate-700 focus:ring-2 focus:ring-amber-400 transition-all" 
                      value={formData.targetCount} onChange={e => setFormData({...formData, targetCount: e.target.value})} />
                  </motion.div>
                ) : (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Start Time</label>
                      <input required type="time" className="w-full bg-slate-50 border-none rounded-2xl p-4 mt-1 font-bold text-slate-700" 
                        value={formData.startTime} onChange={e => setFormData({...formData, startTime: e.target.value})} />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">End Time</label>
                      <input required type="time" className="w-full bg-slate-50 border-none rounded-2xl p-4 mt-1 font-bold text-slate-700" 
                        value={formData.endTime} onChange={e => setFormData({...formData, endTime: e.target.value})} />
                    </div>
                  </motion.div>
                )}
              </div>

              <div className="flex gap-4 pt-4">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-4 font-black uppercase text-xs text-slate-400 tracking-widest">Cancel</button>
                <button type="submit" className="flex-1 bg-amber-400 text-slate-900 py-4 rounded-2xl font-black uppercase text-xs tracking-widest shadow-lg shadow-amber-100 active:scale-95 transition-all">Launch Rule</button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

// --- REUSABLE STAT CARD ---
const StatCard = ({ label, value, icon: Icon, color }) => {
    const colors = {
        emerald: 'bg-emerald-50 text-emerald-500',
        blue: 'bg-blue-50 text-blue-500',
        orange: 'bg-orange-50 text-orange-500',
        slate: 'bg-slate-100 text-slate-600',
    };
    return (
        <div className="bg-white p-4 rounded-[2rem] border border-slate-50 shadow-sm flex items-center gap-3">
            <div className={`p-3 rounded-2xl ${colors[color]}`}>
                <Icon size={18} />
            </div>
            <div>
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">{label}</p>
                <p className="text-xl font-black text-slate-800 leading-none">{value}</p>
            </div>
        </div>
    )
}

export default AdminIncentives;