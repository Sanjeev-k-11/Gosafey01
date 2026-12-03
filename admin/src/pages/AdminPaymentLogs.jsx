import React, { useState, useEffect, useContext } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  IndianRupee, ChevronLeft, ChevronRight, Search, 
  X, User, CreditCard, TrendingUp, Percent, Clock
} from "lucide-react";
import { AppContext } from "../context/AppContext";
import toast from "react-hot-toast";

const AdminPaymentLogs = () => {
  const { authAxios } = useContext(AppContext);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  
  const [filter, setFilter] = useState("lifetime");
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [selectedRide, setSelectedRide] = useState(null);

  const fetchFinancials = async () => {
    setLoading(true);
    try {
      // Limit 100 as per requirement
      const res = await authAxios.get(`/admin/financial-report?page=${page}&filter=${filter}&limit=100&search=${search}`);
      if (res.data) {
        setData(res.data);
      }
    } catch (e) {
      console.error("API Error:", e);
      toast.error("Failed to load records");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFinancials();
  }, [page, filter, search]);

  // 1. Loading State (Prevents crash while fetching)
  if (loading && !data) {
    return (
      <div className="h-screen bg-black flex flex-col items-center justify-center">
        <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="text-gray-500 text-[10px] font-black uppercase tracking-widest">Loading Ledger...</p>
      </div>
    );
  }

  // 2. No Data State
  if (!data || !data.summary) return null;

  const logs = data.logs || [];
  const summary = data.summary || { totalGross: 0, totalFee: 0, totalTransactions: 0 };
  const totalPages = data.pagination?.totalPages || 1;

  return (
    <div className="min-h-screen bg-[#050505] text-white p-4 md:p-10 font-sans">
      
      {/* --- TOP BAR --- */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 mb-10">
        <div>
          <h1 className="text-4xl font-black italic uppercase tracking-tighter">Financial Ledger</h1>
          <p className="text-emerald-500 text-[10px] font-black uppercase tracking-[0.4em]">Global Revenue Management</p>
        </div>

        <div className="flex flex-wrap gap-4 w-full lg:w-auto">
            <div className="relative flex-grow lg:flex-none">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
                <input 
                    type="text" 
                    placeholder="Search Captain or ID..."
                    className="bg-[#0c0c0c] border border-gray-800 rounded-2xl pl-12 pr-6 py-3 text-xs focus:border-emerald-500 outline-none w-full lg:w-64"
                    value={search}
                    onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                />
            </div>

            <div className="flex bg-[#0c0c0c] p-1 rounded-2xl border border-gray-800">
                {['lifetime', 'week', 'month'].map((item) => (
                    <button key={item} onClick={() => { setFilter(item); setPage(1); }}
                    className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase transition-all ${filter === item ? 'bg-emerald-500 text-black' : 'text-gray-500'}`}
                    >
                    {item}
                    </button>
                ))}
            </div>
        </div>
      </div>

      {/* --- STAT CARDS --- */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        <StatCard title="Gross Revenue" value={summary.totalGross} icon={<TrendingUp size={20}/>} color="#ffffff" />
        <StatCard title="Platform Fees" value={summary.totalFee} icon={<Percent size={20}/>} color="#10b981" />
        <StatCard title="Total Rides" value={summary.totalTransactions} icon={<Clock size={20}/>} color="#818cf8" />
      </div>

      {/* --- TABLE --- */}
      <div className="bg-[#0c0c0c] border border-gray-900 rounded-[2.5rem] overflow-hidden shadow-2xl relative">
        <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
            <thead className="bg-black text-[10px] font-black uppercase text-gray-500 tracking-widest border-b border-gray-900">
                <tr>
                <th className="p-6">Transaction ID</th>
                <th className="p-6">Captain</th>
                <th className="p-6">Ride Fare</th>
                <th className="p-6 text-emerald-500">Commission</th>
                <th className="p-6">Action</th>
                </tr>
            </thead>
            <tbody className="divide-y divide-gray-900">
                {logs.length > 0 ? logs.map((log) => (
                    <motion.tr 
                        key={log._id} 
                        onClick={() => setSelectedRide(log)}
                        className="hover:bg-white/[0.03] transition-colors cursor-pointer group"
                    >
                        <td className="p-6">
                            <p className="text-xs font-bold uppercase tracking-tighter">ID: {log._id?.slice(-8)}</p>
                            <p className="text-[9px] text-gray-600 mt-1">{log.createdAt ? new Date(log.createdAt).toLocaleString() : 'N/A'}</p>
                        </td>
                        <td className="p-6">
                            <p className="text-xs font-black italic uppercase">{log.driverId?.fullName || 'System/Recharge'}</p>
                            <p className="text-[9px] text-gray-500">{log.driverId?.phone || ''}</p>
                        </td>
                        <td className="p-6 font-mono text-sm font-black italic">
                            ₹{log.rideId?.fare || log.amount || 0}
                        </td>
                        <td className="p-6 text-emerald-500 font-mono text-sm font-black italic">
                            ₹{log.platformCommission || 0}
                        </td>
                        <td className="p-6">
                            <span className={`px-3 py-1 rounded-full text-[8px] font-black uppercase ${log.type === 'debit' ? 'bg-red-500/10 text-red-500' : 'bg-emerald-500/10 text-emerald-500'}`}>
                                {log.type === 'debit' ? 'Wallet Deducted' : 'Wallet Credited'}
                            </span>
                        </td>
                    </motion.tr>
                )) : (
                    <tr>
                        <td colSpan="5" className="p-20 text-center text-gray-600 uppercase text-xs font-black tracking-widest opacity-20">No Records Found</td>
                    </tr>
                )}
            </tbody>
            </table>
        </div>

        {/* PAGINATION */}
        <div className="p-8 border-t border-gray-900 flex justify-between items-center bg-black/20">
            <p className="text-[10px] font-black text-gray-600 uppercase tracking-widest">Page {page} of {totalPages}</p>
            <div className="flex gap-2">
                <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="p-3 border border-gray-800 rounded-xl disabled:opacity-10 active:scale-95 transition-all"><ChevronLeft size={16}/></button>
                <button disabled={page >= totalPages} onClick={() => setPage(p => p + 1)} className="p-3 border border-gray-800 rounded-xl disabled:opacity-10 active:scale-95 transition-all"><ChevronRight size={16}/></button>
            </div>
        </div>
      </div>

      {/* --- RIDE DETAIL MODAL --- */}
      <AnimatePresence>
        {selectedRide && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSelectedRide(null)} className="absolute inset-0 bg-black/90 backdrop-blur-md" />
                <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }} className="bg-[#0c0c0c] border border-gray-800 w-full max-w-2xl rounded-[3rem] overflow-hidden relative z-10 shadow-2xl">
                    <div className="p-8 border-b border-gray-900 flex justify-between items-center">
                        <h2 className="text-xl font-black italic uppercase">Ride Data</h2>
                        <button onClick={() => setSelectedRide(null)} className="p-2 hover:bg-red-500 rounded-lg transition-colors"><X size={20}/></button>
                    </div>
                    <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-6">
                            <DetailRow label="Pickup" value={selectedRide.rideId?.pickup?.address} />
                            <DetailRow label="Drop" value={selectedRide.rideId?.drop?.address} />
                            <DetailRow label="Customer" value={selectedRide.userId?.fullName} />
                        </div>
                        <div className="bg-black p-6 rounded-3xl border border-gray-800">
                            <p className="text-[10px] font-black text-gray-500 uppercase mb-4">Financials</p>
                            <div className="space-y-3">
                                <div className="flex justify-between font-bold italic"><span>Gross Fare:</span> <span>₹{selectedRide.rideId?.fare || selectedRide.amount}</span></div>
                                <div className="flex justify-between text-emerald-500 font-bold italic"><span>Admin Cut:</span> <span>- ₹{selectedRide.platformCommission}</span></div>
                                <div className="pt-3 border-t border-gray-800 flex justify-between text-indigo-400 font-black italic"><span>Wallet Impact:</span> <span>₹{selectedRide.amount}</span></div>
                            </div>
                        </div>
                    </div>
                </motion.div>
            </div>
        )}
      </AnimatePresence>
    </div>
  );
};

// Helper Components for Safety
const StatCard = ({ title, value, color, icon }) => (
  <div className="bg-[#0c0c0c] border border-gray-900 p-8 rounded-[2.5rem] relative overflow-hidden">
    <div className="flex items-center gap-3 mb-4">
        <div style={{ color: color }} className="p-2 bg-white/5 rounded-lg">{icon}</div>
        <p className="text-[9px] font-black text-gray-500 uppercase tracking-widest">{title}</p>
    </div>
    <h2 style={{ color: color }} className="text-5xl font-black italic flex items-center gap-1">
      <IndianRupee size={32} strokeWidth={4}/> {value?.toLocaleString() || 0}
    </h2>
  </div>
);

const DetailRow = ({ label, value }) => (
  <div>
    <p className="text-[8px] font-black text-gray-500 uppercase tracking-widest">{label}</p>
    <p className="text-xs font-bold text-gray-300 mt-1">{value || 'N/A'}</p>
  </div>
);

export default AdminPaymentLogs;