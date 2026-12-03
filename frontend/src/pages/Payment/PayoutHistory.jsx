import React, { useState, useEffect, useContext } from "react";
import { AppContext } from "../../context/AppContext";
import { motion, AnimatePresence } from "framer-motion";
import { 
  ArrowLeft, IndianRupee, QrCode, FileText, 
  X, ChevronLeft, ChevronRight, Maximize2, Loader2
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

const PayoutHistory = () => {
  const { authAxios } = useContext(AppContext);
  const [data, setData] = useState({ payouts: [], pagination: {} });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [zoomQR, setZoomQR] = useState(null); // State for QR Modal
  const navigate = useNavigate();

  const fetchPayouts = async () => {
    setLoading(true);
    try {
      const res = await authAxios.get(`/payouts/wallet/payout-history?page=${page}`);
      if (res.data.success) setData(res.data);
    } catch (err) { toast.error("Sync Error"); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchPayouts(); }, [page]);

  const getQrUrl = (upiId, amount) => {
    const upiLink = `upi://pay?pa=${upiId}&pn=Captain&am=${amount}&cu=INR`;
    return `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(upiLink)}`;
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white p-4 font-sans pb-24 mt-8 sm:mt-12 md:mt-0">
      
      {/* HEADER */}
      <header className="flex items-center gap-4 mb-6 pt-2">
        <button onClick={() => navigate(-1)} className="p-2 bg-gray-900 rounded-xl"><ArrowLeft size={18}/></button>
        <h1 className="text-xl font-black italic uppercase italic tracking-tighter">Settlement Logs</h1>
      </header>

      {/* COMPACT LIST */}
      <div className="space-y-3">
        {loading ? (
            <div className="py-20 flex justify-center"><Loader2 className="animate-spin text-emerald-500" /></div>
        ) : (
          data.payouts.map((p) => (
            <motion.div 
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
              key={p._id} className="bg-[#0c0c0c] border border-gray-900 p-4 rounded-3xl flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                {/* Clickable Small QR */}
                <div 
                    onClick={() => setZoomQR({ upi: p.upiId, amt: p.amount })}
                    className="relative group cursor-pointer"
                >
                    <img src={getQrUrl(p.upiId, p.amount)} alt="qr" className="w-12 h-12 rounded-lg border border-gray-800" />
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-lg">
                        <Maximize2 size={12} />
                    </div>
                </div>
                
                <div>
                  <div className="flex items-center gap-1 text-emerald-500 font-black italic text-lg">
                    <IndianRupee size={14} strokeWidth={3} /> {p.amount}
                  </div>
                  <p className="text-[8px] text-gray-500 font-bold uppercase tracking-widest truncate w-24">{p.upiId}</p>
                </div>
              </div>
                <div className="grid grid-cols-2 gap-4 border-t border-white/5 pt-5 mb-6">
                <div>
                    <p className="text-[8px] font-black text-gray-600 uppercase">Transfer Date</p>
                    <p className="text-[10px] font-bold text-gray-300">{new Date(p.createdAt).toLocaleDateString()}</p>
                </div>
                <div className="text-right">
                    <p className="text-[8px] font-black text-gray-600 uppercase">Ref ID (UTR)</p>
                    <p className="text-[10px] font-bold text-emerald-500 italic uppercase truncate">{p.transactionId || 'Awaiting...'}</p>
                </div>
            </div>


              <div className="flex flex-col items-end gap-2">
                 <span className={`px-3 py-1 rounded-full text-[7px] font-black uppercase tracking-tighter ${p.status === 'paid' ? 'bg-emerald-500 text-black' : 'bg-amber-500/10 text-amber-500'}`}>
                    {p.status}
                 </span>
                 <button 
                  onClick={() => navigate(`/driver/payout-receipt/${p._id}`, { state: { payout: p } })}
                  className="p-2 bg-gray-900 rounded-lg text-gray-400 hover:text-white"
                 >
                    <FileText size={14} />
                 </button>
              </div>
            </motion.div>
          ))
        )}
      </div>

      {/* --- PAGINATION (Matches your image) --- */}
      {!loading && data.pagination.totalPages > 1 && (
        <div className="mt-8 flex justify-center items-center gap-2">
            <button 
                disabled={page === 1} onClick={() => setPage(p => p - 1)}
                className="px-3 py-2 border border-gray-800 rounded-xl text-[10px] text-gray-500 disabled:opacity-20"
            >Previous</button>

            {[...Array(data.pagination.totalPages)].map((_, i) => (
                <button 
                    key={i} onClick={() => setPage(i + 1)}
                    className={`w-8 h-8 rounded-xl font-bold text-xs transition-all ${page === i + 1 ? 'bg-indigo-600 text-white shadow-lg' : 'border border-gray-900 text-gray-600'}`}
                >
                    {i + 1}
                </button>
            ))}

            <button 
                disabled={page === data.pagination.totalPages} onClick={() => setPage(p => p + 1)}
                className="px-3 py-2 border border-gray-800 rounded-xl text-[10px] text-gray-500 disabled:opacity-20"
            >Next</button>
        </div>
      )}

      {/* --- QR ZOOM MODAL --- */}
      <AnimatePresence>
        {zoomQR && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setZoomQR(null)} className="absolute inset-0 bg-black/90 backdrop-blur-md" />
            <motion.div initial={{ scale: 0.8, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.8, y: 20 }} className="bg-white p-8 rounded-[3rem] relative z-10 w-full max-w-xs text-center">
                <button onClick={() => setZoomQR(null)} className="absolute -top-12 right-0 text-white bg-gray-900 p-3 rounded-full"><X size={20}/></button>
                <h4 className="text-black font-black italic uppercase text-lg mb-4">Payout QR</h4>
                <img src={getQrUrl(zoomQR.upi, zoomQR.amt)} alt="big-qr" className="w-full aspect-square rounded-2xl border-4 border-gray-100 p-2 mb-4" />
                <div className="bg-emerald-500 text-black py-3 rounded-2xl font-black text-xl italic">₹{zoomQR.amt}</div>
                <p className="text-[10px] text-gray-400 font-bold uppercase mt-4">{zoomQR.upi}</p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default PayoutHistory;