import React, { useState, useEffect, useContext } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  IndianRupee, Search, History, X, Send, Landmark,
  User, ArrowRight, Loader2, QrCode, ChevronRight, CheckCircle,
  Calendar, Filter, ArrowLeft, Zap, Copy, ShieldCheck, Smartphone, CheckCircle2
} from "lucide-react";

import { AppContext } from "../context/AppContext";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

const AdminSettlement = () => {
  const { authAxios } = useContext(AppContext);
  const navigate = useNavigate();

  // Data States
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [btnLoading, setBtnLoading] = useState(false);
  const [timeFilter, setTimeFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Modal Workflow
  const [selected, setSelected] = useState(null);
  const [modalStep, setModalStep] = useState(1);
  const [utr, setUtr] = useState("");
  const [fromAcc, setFromAcc] = useState("Primary Business Account");

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const res = await authAxios.get(`/admin/pending-payouts?page=${page}&filter=${timeFilter}`);
      if (res.data.success) {
        setRequests(res.data.requests);
        setTotalPages(res.data.totalPages);
      }
    } catch (e) { toast.error("Ledger sync error"); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchRequests(); }, [page, timeFilter]);

  // --- OPTION A: MANUAL SETTLE ---
  const handleSettleManual = async () => {
    if (!utr) return toast.error("Transaction UTR Required");
    setBtnLoading(true);
    try {
      const res = await authAxios.post("/admin/settle-payout", { 
        payoutId: selected._id, 
        transactionId: utr,
        paidFromAccount: fromAcc
      });
      if (res.data.success) {
        toast.success("Manual Payment Logged");
        closeModal();
        fetchRequests();
      }
    } catch (e) { toast.error("Failed to log payment"); }
    finally { setBtnLoading(false); }
  };

  // --- OPTION B: RAZORPAYX INSTANT TRANSFER ---
  const handleRazorpayXTransfer = async () => {
    const confirmPay = window.confirm(`Send ₹${selected.amount} instantly to ${selected.driverId?.fullName} via RazorpayX?`);
    if(!confirmPay) return;

    setBtnLoading(true);
    const loadToast = toast.loading("Processing RazorpayX Payout...");
    try {
      const res = await authAxios.post("/payouts/settle-payout-razorpay", { payoutId: selected._id });
      if (res.data.success) {
        toast.success("Funds Transferred Instantly!", { id: loadToast });
        closeModal();
        fetchRequests();
      }
    } catch (e) { 
      toast.error(e.response?.data?.message || "Razorpay API Error", { id: loadToast }); 
    }
    finally { setBtnLoading(false); }
  };

  const closeModal = () => {
    setSelected(null);
    setModalStep(1);
    setUtr("");
  };

  const copyToClipboard = (text, label) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} Copied!`);
  };

  const generateUPIString = (upi, name, amount) => {
    return `upi://pay?pa=${upi}&pn=${encodeURIComponent(name)}&am=${amount}&cu=INR`;
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans overflow-x-hidden pb-20">
      
      {/* --- HEADER --- */}
      <div className="bg-gradient-to-b from-emerald-500/10 to-transparent p-6 pb-10">
        <header className="max-w-4xl mx-auto flex justify-between items-center mb-10">
            <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-emerald-500 rounded-2xl flex items-center justify-center text-black shadow-[0_0_20px_rgba(16,185,129,0.4)]">
                    <Zap size={20} fill="currentColor" />
                </div>
                <h1 className="text-2xl font-black italic uppercase tracking-tighter">Settlement <span className="text-emerald-500">Desk</span></h1>
            </div>
            <button onClick={() => navigate("/Salary/History")} className="bg-[#0c0c0c] border border-gray-800 px-5 py-2.5 rounded-2xl text-gray-400 hover:text-white transition-all flex items-center gap-2">
                <History size={18} /> History
            </button>
        </header>

        <div className="max-w-4xl mx-auto flex gap-2 overflow-x-auto no-scrollbar">
            {['today', 'week', 'month', 'all'].map(f => (
                <button key={f} onClick={() => { setTimeFilter(f); setPage(1); }} className={`px-6 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest border transition-all shrink-0 ${timeFilter === f ? 'bg-emerald-500 border-emerald-500 text-black shadow-lg shadow-emerald-500/20' : 'bg-black/40 border-gray-800 text-gray-500'}`}>{f}</button>
            ))}
        </div>
      </div>

      <main className="max-w-4xl mx-auto px-4 mt-4">
        <div className="flex justify-between items-center mb-6 px-2">
            <p className="text-[10px] font-black uppercase text-gray-500 tracking-[0.3em]">Pending Requests</p>
            <span className="text-[10px] font-black bg-emerald-500/10 text-emerald-500 px-3 py-1 rounded-full">{requests.length} Records</span>
        </div>

        {/* --- LIST --- */}
        <div className="space-y-3">
          {loading ? (
             <div className="py-20 flex flex-col items-center gap-4"><Loader2 className="animate-spin text-emerald-500" size={40}/><p className="text-xs text-gray-600 uppercase font-black tracking-widest">Syncing Ledger...</p></div>
          ) : requests.length === 0 ? (
             <div className="py-32 text-center border-2 border-dashed border-gray-900 rounded-[3rem]"><p className="text-gray-700 font-black uppercase text-xs">All Cleared. No Pending Payouts.</p></div>
          ) : (
            requests.map((item, idx) => (
                <motion.div 
                    initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: idx * 0.05 }}
                    key={item._id} 
                    onClick={() => setSelected(item)}
                    className="bg-[#0c0c0c] border border-gray-900 p-5 rounded-3xl flex items-center justify-between group cursor-pointer hover:border-emerald-500/30 transition-all shadow-xl"
                >
                    <div className="flex items-center gap-5">
                        <div className="w-14 h-14 bg-gray-900 rounded-2xl flex items-center justify-center text-gray-600 relative">
                            <User size={28}/>
                            {item.driverId?.razorpayAccountId && (
                                <div className="absolute -top-1 -right-1 bg-emerald-500 text-black p-0.5 rounded-full border-2 border-black">
                                    <ShieldCheck size={12} strokeWidth={4}/>
                                </div>
                            )}
                        </div>
                        <div>
                            <h4 className="font-black text-sm uppercase tracking-tight">{item.driverId?.fullName}</h4>
                            <div className="flex items-center gap-2 mt-1">
                                <span className={`text-[8px] px-2 py-0.5 rounded-full font-black uppercase ${item.upiId === 'BANK_TRANSFER' ? 'bg-indigo-500/10 text-indigo-400' : 'bg-amber-500/10 text-amber-400'}`}>
                                    {item.upiId === 'BANK_TRANSFER' ? 'Bank' : 'UPI'}
                                </span>
                                <span className="text-[9px] text-gray-600 font-bold">{item.driverId?.phone}</span>
                            </div>
                        </div>
                    </div>
                    <div className="flex items-center gap-6">
                        <div className="text-right">
                            <p className="text-2xl font-black italic text-emerald-500 leading-none">₹{item.amount}</p>
                            <p className="text-[8px] text-gray-600 font-black uppercase mt-1">{new Date(item.createdAt).toLocaleDateString()}</p>
                        </div>
                        <ChevronRight className="text-gray-800 group-hover:text-white transition-colors" />
                    </div>
                </motion.div>
            ))
          )}
        </div>
      </main>

      {/* --- SETTLEMENT MODAL --- */}
      <AnimatePresence>
        {selected && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 backdrop-blur-xl bg-black/80">
             <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="bg-[#0c0c0c] border border-gray-800 w-full max-w-sm rounded-[3rem] p-8 relative shadow-2xl">
                
                <div className="flex gap-2 mb-8">
                    <div className={`h-1.5 flex-1 rounded-full ${modalStep >= 1 ? 'bg-emerald-500 shadow-[0_0_10px_#10b981]' : 'bg-gray-800'}`}></div>
                    <div className={`h-1.5 flex-1 rounded-full ${modalStep === 2 ? 'bg-emerald-500 shadow-[0_0_10px_#10b981]' : 'bg-gray-800'}`}></div>
                </div>

                <button onClick={closeModal} className="absolute top-8 right-8 text-gray-600 hover:text-white"><X size={20}/></button>
                
                {modalStep === 1 ? (
                    <div className="text-center">
                        <h2 className="text-sm font-black uppercase tracking-widest text-emerald-500 italic mb-6">Payment Destination</h2>
                        
                        {/* BANK VIEW */}
                        {selected.upiId === 'BANK_TRANSFER' ? (
                            <div className="space-y-3 mb-8">
                                <div className="bg-white/5 border border-white/10 p-5 rounded-3xl text-left relative overflow-hidden group">
                                    <p className="text-[8px] font-black text-gray-500 uppercase mb-2">Account Details</p>
                                    <h3 className="text-lg font-black uppercase text-white mb-1">{selected.driverId?.payoutSettings?.bankName || "PNB"}</h3>
                                    
                                    <div className="flex justify-between items-center cursor-pointer hover:bg-white/5 p-1 rounded-lg" onClick={() => copyToClipboard(selected.driverId?.payoutSettings?.accountNumber, "A/C")}>
                                        <p className="text-emerald-500 font-black tracking-widest text-sm">{selected.driverId?.payoutSettings?.accountNumber}</p>
                                        <Copy size={14} className="text-gray-600" />
                                    </div>

                                    <div className="flex justify-between items-center mt-2 cursor-pointer hover:bg-white/5 p-1 rounded-lg" onClick={() => copyToClipboard(selected.driverId?.payoutSettings?.ifscCode, "IFSC")}>
                                        <p className="text-xs font-bold text-gray-400">IFSC: {selected.driverId?.payoutSettings?.ifscCode}</p>
                                        <Copy size={14} className="text-gray-600" />
                                    </div>
                                    <Landmark size={60} className="absolute -right-4 -bottom-4 opacity-5" />
                                </div>
                            </div>
                        ) : (
                            /* UPI QR VIEW */
                            <div className="mb-8">
                                <div className="bg-white p-3 rounded-[2.5rem] inline-block mb-4">
                                    <img 
                                        src={`https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(generateUPIString(selected.driverId?.upiId, selected.driverId?.fullName, selected.amount))}`} 
                                        alt="QR" className="w-40 h-40 rounded-xl"
                                    />
                                </div>
                                <div className="flex items-center justify-center gap-2 text-emerald-500 font-black text-xs uppercase cursor-pointer" onClick={() => copyToClipboard(selected.driverId?.upiId, "UPI ID")}>
                                    {selected.driverId?.upiId} <Copy size={14}/>
                                </div>
                            </div>
                        )}

                        <div className="bg-black/50 p-5 rounded-3xl border border-gray-900 mb-8 flex justify-between items-center">
                            <div className="text-left">
                                <p className="text-[8px] font-black text-gray-600 uppercase mb-1">Payable Amount</p>
                                <h3 className="text-3xl font-black italic text-white flex items-center gap-1 leading-none"><IndianRupee size={22} strokeWidth={4}/> {selected.amount}</h3>
                            </div>
                            <CheckCircle2 className="text-emerald-500/20" size={40} />
                        </div>

                        {/* INSTANT PAY BUTTON (Only if Razorpay Link is active) */}
                        {selected.driverId?.razorpayAccountId && (
                            <button 
                                onClick={handleRazorpayXTransfer}
                                disabled={btnLoading}
                                className="w-full bg-emerald-600 text-white py-5 rounded-[1.5rem] font-black uppercase text-xs tracking-widest flex items-center justify-center gap-3 mb-3 shadow-xl hover:bg-emerald-700 transition-all border border-emerald-400/30 disabled:opacity-50"
                            >
                                {btnLoading ? <Loader2 className="animate-spin" /> : <><Zap size={18} fill="currentColor"/> Instant Transfer (RZPX)</>}
                            </button>
                        )}

                        <button onClick={() => setModalStep(2)} className="w-full bg-white/10 text-white border border-white/10 py-5 rounded-[1.5rem] font-black uppercase text-xs tracking-widest flex items-center justify-center gap-3 active:scale-95 transition-all">
                            Confirm Manual Pay <ArrowRight size={18}/>
                        </button>
                    </div>
                ) : (
                    /* STEP 2: VERIFY MANUAL PAY */
                    <div className="space-y-6">
                        <h2 className="text-sm font-black uppercase tracking-widest text-emerald-500 italic">Manual Verification</h2>
                        <div className="space-y-4">
                            <div>
                                <label className="text-[9px] font-black uppercase text-gray-600 ml-2 italic">Transaction ID (UTR)</label>
                                <input autoFocus type="text" placeholder="12 Digit Ref Number" className="w-full bg-black border border-gray-800 rounded-2xl py-4 px-6 text-sm font-black text-emerald-500 outline-none focus:border-emerald-500 transition-all placeholder:text-gray-800" value={utr} onChange={(e) => setUtr(e.target.value)} />
                            </div>
                            <div>
                                <label className="text-[9px] font-black uppercase text-gray-600 ml-2 italic">From Account</label>
                                <input type="text" className="w-full bg-black border border-gray-800 rounded-2xl py-4 px-6 text-[10px] font-black text-gray-500 outline-none" value={fromAcc} onChange={(e) => setFromAcc(e.target.value)} />
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3 pt-4">
                            <button onClick={() => setModalStep(1)} className="py-4 rounded-2xl bg-gray-900 text-gray-500 font-black text-[10px] uppercase">Back</button>
                            <button onClick={handleSettleManual} disabled={btnLoading} className="py-4 rounded-2xl bg-emerald-500 text-black font-black text-[10px] uppercase shadow-lg shadow-emerald-500/20">
                                {btnLoading ? "Processing..." : "Finalize Settle"}
                            </button>
                        </div>
                    </div>
                )}
             </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AdminSettlement;