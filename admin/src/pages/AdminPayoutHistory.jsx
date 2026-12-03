import React, { useState, useEffect, useContext } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Search, ArrowLeft, CheckCircle2, User, 
  Printer, Loader2, X, Download, Copy 
} from "lucide-react";
import { AppContext } from "../context/AppContext";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

const AdminPayoutHistory = () => {
  const { authAxios } = useContext(AppContext);
  const navigate = useNavigate();

  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const res = await authAxios.get(`/admin/payout-history?page=${page}&search=${search}`);
      if (res.data.success) {
        setHistory(res.data.payouts);
        setTotalPages(res.data.totalPages);
      }
    } catch (e) { 
      toast.error("Sync Error"); 
    } finally { 
      setLoading(false); 
    }
  };

  useEffect(() => { fetchHistory(); }, [page]);

  // FIX: Download Logs Function
  const downloadLogs = (p) => {
    const logData = `
      CAPTAIN RIDE - PAYOUT LOG
      -------------------------
      Transaction ID: ${p.transactionId}
      Date: ${new Date(p.paidAt).toLocaleString()}
      Captain Name: ${p.driver?.fullName}
      Phone: ${p.driver?.phone}
      UPI ID: ${p.upiId}
      Amount: INR ${p.amount}
      Status: ${p.status.toUpperCase()}
      Verified By: System Admin
    `;
    const blob = new Blob([logData], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Log_${p.transactionId}.txt`;
    link.click();
    toast.success("Log Downloaded");
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white p-4 font-sans max-w-6xl mx-auto">
      
      {/* --- HEADER & SEARCH --- */}
      <header className="mb-8 space-y-6">
        <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
                <button onClick={() => navigate(-1)} className="p-2 bg-gray-900 rounded-xl hover:bg-gray-800 transition-all"><ArrowLeft size={20}/></button>
                <h1 className="text-2xl font-black italic uppercase tracking-tighter">Settle <span className="text-indigo-500">History</span></h1>
            </div>
            <span className="text-[10px] font-black bg-gray-900 px-4 py-2 rounded-full text-gray-500 border border-gray-800 tracking-widest uppercase">PAGE {page} OF {totalPages}</span>
        </div>

        <div className="relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-600 group-focus-within:text-indigo-500 transition-colors" size={18} />
            <input 
                type="text" 
                placeholder="Search by Name, UPI, Phone, or UTR..." 
                className="w-full bg-[#0c0c0c] border border-gray-900 rounded-2xl py-4 pl-12 pr-4 text-sm font-bold outline-none focus:border-indigo-500/50 transition-all"
                value={search} 
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && fetchHistory()}
            />
        </div>
      </header>

      {/* --- DATA LIST --- */}
      <div className="space-y-2">
        {loading ? (
            <div className="flex justify-center py-20"><Loader2 className="animate-spin text-indigo-500" size={32} /></div>
        ) : history.length === 0 ? (
            <div className="text-center py-20 text-gray-700 font-black uppercase italic">No records match your search</div>
        ) : (
          history.map((p, idx) => (
            <motion.div 
                initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: (idx % 10) * 0.03 }}
                key={p._id} 
                onClick={() => setSelected(p)}
                className="bg-[#0c0c0c] border border-gray-900 p-3 rounded-2xl flex items-center justify-between group hover:border-indigo-500/30 transition-all cursor-pointer"
            >
              <div className="flex items-center gap-4 truncate">
                <div className="w-10 h-10 bg-gray-900 rounded-xl flex items-center justify-center text-indigo-500 shrink-0 border border-indigo-500/10"><User size={18}/></div>
                <div className="truncate">
                    <h4 className="font-black text-xs uppercase text-white truncate">{p.driver?.fullName}</h4>
                    <p className="text-[9px] text-gray-600 font-bold uppercase truncate tracking-tighter italic">{p.transactionId}</p>
                </div>
              </div>

              <div className="flex items-center gap-6 shrink-0">
                <div className="text-right">
                    <p className="text-sm font-black text-emerald-500 italic">₹{p.amount}</p>
                    <p className="text-[8px] text-gray-700 font-bold uppercase">{new Date(p.paidAt).toLocaleDateString('en-GB')}</p>
                </div>
                <button 
                    onClick={(e) => { 
                      e.stopPropagation(); 
                      navigate(`/driver/payout-receipt/${p._id}`, { state: { payout: p } });
                    }}
                    className="p-2 bg-indigo-500/10 text-indigo-500 rounded-lg hover:bg-indigo-500 hover:text-white transition-all active:scale-90"
                >
                    <Printer size={16}/>
                </button>
              </div>
            </motion.div>
          ))
        )}
      </div>

      {/* --- PAGINATION --- */}
      {!loading && totalPages > 1 && (
        <div className="mt-10 flex justify-center items-center gap-1 pb-10">
            <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="px-3 py-1.5 border border-gray-800 rounded-lg text-[9px] font-bold text-gray-600 disabled:opacity-10">Prev</button>
            {[...Array(totalPages)].map((_, i) => {
                const n = i + 1;
                if (n === 1 || n === totalPages || (n >= page - 2 && n <= page + 2)) {
                    return <button key={i} onClick={() => setPage(n)} className={`w-8 h-8 rounded-lg font-bold text-[10px] transition-all ${page === n ? 'bg-indigo-600 text-white' : 'border border-gray-800 text-gray-600 hover:border-gray-500'}`}>{n}</button>
                }
                return null;
            })}
            <button disabled={page === totalPages} onClick={() => setPage(p => p + 1)} className="px-3 py-1.5 border border-gray-800 rounded-lg text-[9px] font-bold text-gray-600 disabled:opacity-10">Next</button>
        </div>
      )}

      {/* --- DETAILED VIEW MODAL --- */}
      <AnimatePresence>
        {selected && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 backdrop-blur-md bg-black/80">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="bg-[#0c0c0c] border border-gray-800 w-full max-w-sm rounded-[2.5rem] p-8 relative shadow-2xl overflow-hidden">
                <button onClick={() => setSelected(null)} className="absolute top-6 right-6 text-gray-500 hover:text-white"><X size={20}/></button>
                
                <div className="flex flex-col items-center mb-8">
                    <div className="w-16 h-16 bg-indigo-500/10 rounded-full flex items-center justify-center text-indigo-500 mb-4 border border-indigo-500/20"><CheckCircle2 size={32}/></div>
                    <h2 className="text-xl font-black uppercase italic">Settled Record</h2>
                    <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mt-1 italic">Verified Bank Transfer</p>
                </div>

                <div className="space-y-4">
                    <div className="bg-black/50 p-4 rounded-2xl border border-gray-900">
                        <div className="flex justify-between mb-3 border-b border-gray-800 pb-2">
                            <span className="text-[9px] font-black text-gray-600 uppercase italic">Captain Name</span>
                            <span className="text-xs font-bold text-white uppercase">{selected.driver?.fullName}</span>
                        </div>
                        <div className="flex justify-between mb-3 border-b border-gray-800 pb-2">
                            <span className="text-[9px] font-black text-gray-600 uppercase italic">Phone</span>
                            <span className="text-xs font-bold text-white">{selected.driver?.phone}</span>
                        </div>
                        <div className="flex justify-between mb-3 border-b border-gray-800 pb-2">
                            <span className="text-[9px] font-black text-gray-600 uppercase italic">Paid At</span>
                            <span className="text-xs font-bold text-gray-300">{new Date(selected.paidAt).toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-[9px] font-black text-gray-600 uppercase italic">Transaction ID</span>
                            <span className="text-[10px] font-mono text-indigo-400">{selected.transactionId}</span>
                        </div>
                    </div>

                    <div className="bg-emerald-500/10 border border-emerald-500/20 p-6 rounded-3xl text-center">
                        <p className="text-[9px] font-black text-emerald-500 uppercase mb-1">Transfer Amount</p>
                        <h1 className="text-4xl font-black italic text-emerald-500">₹{selected.amount}</h1>
                    </div>

                    <div className="grid grid-cols-1 justify-items-center">
  <button 
    onClick={() => navigate(`/driver/payout-receipt/${selected._id}`, { state: { payout: selected } })}
    className="bg-white text-black py-4 px-10 rounded-2xl font-black uppercase 
               text-[10px] tracking-widest flex items-center justify-center 
               gap-2 active:scale-95 transition-all shadow-xl"
  >
    <Printer size={16}/> Receipt
  </button>
</div>

                </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default AdminPayoutHistory;