import React, { useState, useEffect, useContext, useCallback } from "react";
import { AppContext } from "../../context/AppContext";
import { motion, AnimatePresence } from "framer-motion";
import { 
  IndianRupee, ArrowUpRight, ArrowDownLeft, 
  AlertCircle, PlusCircle, 
  Landmark, ShieldCheck, Loader2, 
  CheckCircle2, History, ArrowLeft, Smartphone,
  ShieldAlert, Zap, Timer, ExternalLink, CreditCard,
  ChevronRight, Fingerprint
} from "lucide-react";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";

const DriverWallet = () => {
  const { authAxios, driver, setDriver } = useContext(AppContext);
  const navigate = useNavigate(); 

  // --- STATES (UNTOUCHED) ---
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeFilter, setActiveFilter] = useState("all");
  
  const [showRecharge, setShowRecharge] = useState(false);
  const [showWithdraw, setShowWithdraw] = useState(false);
  
  const [rechargeAmt, setRechargeAmt] = useState(500);
  const [withdrawForm, setWithdrawForm] = useState({
    amount: "",
    upiId: "",
    fullName: "",
    method: "bank", // 'bank' or 'upi'
  });

  // --- LOGIC: FETCH DATA (UNTOUCHED) ---
  const fetchWalletData = useCallback(async () => {
    try {
      const [resHistory, resProfile] = await Promise.all([
        authAxios.get("/payouts/wallet/history"),
        authAxios.get("/driver/profile")
      ]);
      
      if (resHistory.data.success) {
        setHistory(resHistory.data.history);
      }
      
      if (resProfile.data.success) {
        const d = resProfile.data.driver;
        setDriver(d);
        setWithdrawForm(prev => ({
          ...prev,
          upiId: d.upiId || d.payoutSettings?.upiId || "", 
          fullName: d.fullName || "",
          method: d.payoutSettings?.accountNumber ? "bank" : "upi"
        }));
      }
    } catch (err) {
      console.error("Wallet Fetch Error:", err);
    } finally {
      setLoading(false);
    }
  }, [authAxios, setDriver]);

  useEffect(() => { 
    fetchWalletData(); 
  }, [fetchWalletData]);

  // --- LOGIC: RECHARGE (UNTOUCHED) ---
  const handleRecharge = async () => {
    if (!window.Razorpay) return toast.error("Razorpay SDK not loaded.");
    if (!rechargeAmt || rechargeAmt <= 0) return toast.error("Please enter a valid amount");
    
    try {
      const { data } = await authAxios.post("/payouts/wallet/recharge/create", { amount: rechargeAmt });
      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: data.order.amount,
        currency: "INR",
        name: "Wallet Top-up",
        order_id: data.order.id,
        handler: async (response) => {
          setIsProcessing(true);
          try {
            await authAxios.post("/payouts/wallet/recharge/verify", { ...response, amount: rechargeAmt });
            toast.success("Recharge Successful!");
            setShowRecharge(false);
            fetchWalletData();
          } catch (e) { toast.error("Verification Failed"); }
          finally { setIsProcessing(false); }
        }
      };
      new window.Razorpay(options).open();
    } catch (err) { toast.error("Initialization Failed"); }
  };

  // --- LOGIC: WITHDRAW (UNTOUCHED) ---
  const handleWithdraw = async (e) => {
    e.preventDefault();
    const amt = Number(withdrawForm.amount);

    if (amt < 200) return toast.error("Min withdrawal is ₹200");
    if (amt > (driver?.walletBalance || 0)) return toast.error("Insufficient Balance");
    
    if (withdrawForm.method === 'upi' && !withdrawForm.upiId.includes("@")) {
        return toast.error("Invalid UPI ID format");
    }

    if (withdrawForm.method === 'bank' && !driver?.payoutSettings?.accountNumber) {
        return toast.error("Please add bank details in settings first.");
    }

    setIsProcessing(true);
    try {
      const res = await authAxios.post("/payouts/wallet/request-payout", {
        amount: amt,
        upiId: withdrawForm.method === 'upi' ? withdrawForm.upiId : "BANK_TRANSFER",
        method: withdrawForm.method,
        fullName: withdrawForm.fullName
      });

      if (res.data.success) {
        toast.success("Payout Request Sent Successfully!");
        setShowWithdraw(false);
        setWithdrawForm(prev => ({ ...prev, amount: "" }));
        fetchWalletData();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Internal Server Error");
    } finally { setIsProcessing(false); }
  };

  const setQuickAmount = (percent) => {
    const calculated = Math.floor((driver?.walletBalance || 0) * (percent / 100));
    setWithdrawForm(prev => ({ ...prev, amount: calculated }));
  };

  const filteredHistory = history.filter(tx => activeFilter === "all" ? true : tx.type === activeFilter);

  const getTxIcon = (tx) => {
    if (tx.description?.toLowerCase().includes("penalty")) return <ShieldAlert size={18} />;
    if (tx.description?.toLowerCase().includes("compensation")) return <Timer size={18} />;
    if (tx.type === 'debit') return <ArrowUpRight size={18} />;
    return <ArrowDownLeft size={18} />;
  };

  if (loading) return (
    <div className="h-screen bg-white flex flex-col items-center justify-center gap-4">
      <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }}>
        <Loader2 className="text-indigo-600" size={40} />
      </motion.div>
      <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.3em]">Authenticating Ledger</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FDFDFD] text-slate-900 pb-32 font-sans overflow-x-hidden selection:bg-indigo-100">
      
      {/* HEADER: Native Mobile Style */}
      <header className="sticky top-0 z-20 bg-white/80 backdrop-blur-xl border-b border-slate-100 px-6 py-5">
        <div className="max-w-xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-5">
                <motion.button 
                  whileTap={{ scale: 0.9 }}
                  onClick={() => navigate(-1)} 
                  className="p-3 bg-slate-50 border border-slate-100 rounded-2xl transition-all"
                >
                    <ArrowLeft size={20} className="text-slate-600" />
                </motion.button>
                <div>
                  <h1 className="text-xl font-black italic tracking-tighter uppercase text-slate-900 leading-none">Capital</h1>
                  <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mt-1">Command Center</p>
                </div>
            </div>
            <motion.button 
              whileTap={{ scale: 0.9 }}
              onClick={() => navigate("/payout-history")} 
              className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl border border-indigo-100 shadow-sm"
            >
                <History size={20} />
            </motion.button>
        </div>
      </header>

      <div className="max-w-xl mx-auto p-6 space-y-8">

        {/* BALANCE CARD: Neomorphic / Premium Mobile Look */}
        <motion.div 
          initial={{ scale: 0.95, opacity: 0 }} 
          animate={{ scale: 1, opacity: 1 }} 
          className="bg-slate-900 rounded-[3.5rem] p-10 text-white relative overflow-hidden shadow-[0_30px_60px_-15px_rgba(0,0,0,0.3)] group"
        >
            <div className="relative z-10">
                <div className="flex items-center gap-2 mb-4 opacity-50">
                    <Zap size={12} className="text-indigo-400 fill-indigo-400" />
                    <p className="text-[9px] font-black uppercase tracking-[0.2em]">Available Operating Credit</p>
                </div>
                <h2 className="text-7xl font-black italic tracking-tighter flex items-baseline gap-1">
                    <span className="text-3xl not-italic mr-1 text-indigo-500">₹</span>{driver?.walletBalance || 0}
                </h2>
                
                <div className="flex gap-4 mt-12">
                    <motion.button 
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setShowRecharge(true)} 
                      className="flex-1 bg-white text-slate-900 py-5 rounded-[2rem] font-black uppercase text-[10px] tracking-[0.2em] flex items-center justify-center gap-3 shadow-xl shadow-white/5"
                    >
                        <PlusCircle size={18} /> Top-Up
                    </motion.button>
                    <motion.button 
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setShowWithdraw(true)} 
                      className="flex-1 bg-white/10 backdrop-blur-md text-white py-5 rounded-[2rem] font-black uppercase text-[10px] tracking-[0.2em] flex items-center justify-center gap-3 border border-white/10"
                    >
                        Settlement <ArrowUpRight size={18} />
                    </motion.button>
                </div>
            </div>
            {/* Glossy Visuals */}
            <div className="absolute -right-16 -bottom-16 w-64 h-64 bg-indigo-600/20 rounded-full blur-[100px] pointer-events-none" />
            <div className="absolute -left-16 -top-16 w-48 h-48 bg-blue-500/10 rounded-full blur-[80px] pointer-events-none" />
        </motion.div>

        {/* STATUS BADGE */}
        <div className={`p-6 rounded-[2.8rem] border transition-all duration-500 flex items-center justify-between ${driver?.walletBalance < 200 ? 'bg-rose-50 border-rose-100 shadow-sm' : 'bg-white border-slate-100 shadow-sm'}`}>
            <div className="flex items-center gap-5">
                <div className={`p-4 rounded-3xl ${driver?.walletBalance < 200 ? 'bg-rose-500 text-white shadow-lg shadow-rose-100' : 'bg-emerald-500 text-white shadow-lg shadow-emerald-100'}`}>
                    <ShieldCheck size={20} />
                </div>
                <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1.5">System Protocol</p>
                    <span className={`text-xs font-black uppercase tracking-tight ${driver?.walletBalance < 200 ? 'text-rose-600' : 'text-emerald-600'}`}>
                        {driver?.walletBalance < 200 ? 'Low Balance (Restricted)' : 'Operational: Verified'}
                    </span>
                </div>
            </div>
            {driver?.walletBalance < 200 && (
              <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ repeat: Infinity, duration: 2 }}>
                <AlertCircle className="text-rose-500" size={24} />
              </motion.div>
            )}
        </div>

        {/* TRANSACTION LEDGER */}
        <section className="space-y-6">
            <div className="flex justify-between items-center px-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-1 bg-slate-900 rounded-full" />
                  <h3 className="text-[11px] font-black text-slate-900 uppercase tracking-[0.2em]">Live Ledger</h3>
                </div>
                <div className="flex bg-white p-1 rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                    {['all', 'debit', 'credit'].map((f) => (
                        <button 
                          key={f} 
                          onClick={() => setActiveFilter(f)} 
                          className={`px-5 py-2.5 rounded-xl text-[9px] font-black uppercase transition-all ${activeFilter === f ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-400'}`}
                        >
                          {f}
                        </button>
                    ))}
                </div>
            </div>

            <div className="space-y-4">
                <AnimatePresence mode="popLayout">
                    {filteredHistory.map((tx) => (
                        <motion.div 
                          layout initial={{ opacity: 0, y: 20 }} 
                          animate={{ opacity: 1, y: 0 }} 
                          exit={{ opacity: 0, scale: 0.95 }} 
                          key={tx._id} 
                          className="bg-white border border-slate-50 p-6 rounded-[3rem] flex items-center justify-between shadow-[0_10px_25px_-5px_rgba(0,0,0,0.02)] group hover:border-indigo-100 transition-all"
                        >
                            <div className="flex items-center gap-5">
                                <div className={`p-4 rounded-[1.6rem] transition-colors ${tx.type === 'debit' ? (tx.description?.includes('Penalty') ? 'bg-rose-50 text-rose-500' : 'bg-slate-50 text-slate-500') : 'bg-emerald-50 text-emerald-600'}`}>
                                    {getTxIcon(tx)}
                                </div>
                                <div className="space-y-1.5">
                                    <p className="text-sm font-black text-slate-800 uppercase tracking-tight leading-none">
                                        {tx.description || (tx.paymentMethod === 'online_recharge' ? 'Top-Up' : 'Fee')}
                                    </p>
                                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                                        {new Date(tx.createdAt).toLocaleDateString('en-IN', {day: '2-digit', month: 'short'})} • Ref: {tx._id.slice(-6).toUpperCase()}
                                    </p>
                                </div>
                            </div>
                            <div className="text-right">
                                <p className={`text-xl font-black italic tracking-tighter ${tx.type === 'debit' ? 'text-rose-500' : 'text-emerald-600'}`}>
                                    {tx.type === 'debit' ? '-' : '+'}₹{tx.amount}
                                </p>
                                <p className="text-[8px] font-black text-slate-300 uppercase mt-1">Cleared</p>
                            </div>
                        </motion.div>
                    ))}
                </AnimatePresence>

                {filteredHistory.length === 0 && (
                    <div className="py-24 text-center bg-white rounded-[4rem] border border-dashed border-slate-200">
                        <History size={56} className="mx-auto text-slate-100 mb-6" />
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em]">Historical Logs Empty</p>
                    </div>
                )}
            </div>
        </section>

        {/* MOBILE RECHARGE BOTTOM SHEET */}
        <AnimatePresence>
            {showRecharge && (
                <div className="fixed inset-0 z-[100] flex items-end justify-center">
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowRecharge(false)} className="absolute inset-0 bg-slate-900/60 backdrop-blur-md" />
                    <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", damping: 30, stiffness: 300 }} className="bg-white w-full max-w-xl rounded-t-[4.5rem] p-10 pb-16 relative z-10 shadow-2xl">
                        <div className="w-16 h-1.5 bg-slate-100 rounded-full mx-auto mb-10" />
                        
                        <h3 className="text-3xl font-black text-slate-900 italic uppercase tracking-tighter mb-2 text-center">Refill Vault</h3>
                        <p className="text-[10px] font-bold text-slate-400 text-center uppercase tracking-widest mb-10">Enter Amount or Quick Pick</p>

                        {/* CUSTOM AMOUNT INPUT */}
                        <div className="relative mb-8">
                            <div className="absolute left-8 top-1/2 -translate-y-1/2 text-3xl font-black italic text-indigo-500">₹</div>
                            <input 
                                type="number" 
                                value={rechargeAmt} 
                                onChange={(e) => setRechargeAmt(Number(e.target.value))}
                                className="w-full bg-slate-50 border-2 border-slate-100 rounded-[3rem] p-10 pl-16 text-slate-900 font-black text-5xl italic outline-none focus:border-indigo-500 transition-all placeholder:text-slate-200"
                                placeholder="0"
                                autoFocus
                            />
                        </div>

                        {/* QUICK SELECTION BUTTONS */}
                        <div className="grid grid-cols-3 gap-4 mb-12">
                            {[500, 1000, 2000].map(amt => (
                                <motion.button 
                                  whileTap={{ scale: 0.9 }}
                                  key={amt} 
                                  onClick={() => setRechargeAmt(amt)} 
                                  className={`py-6 rounded-[2.2rem] font-black text-lg italic transition-all border-2 ${rechargeAmt === amt ? 'bg-indigo-600 border-indigo-600 text-white shadow-xl shadow-indigo-100' : 'bg-white border-slate-100 text-slate-400'}`}
                                >
                                  ₹{amt}
                                </motion.button>
                            ))}
                        </div>

                        <motion.button 
                          whileTap={{ scale: 0.95 }}
                          onClick={handleRecharge} 
                          disabled={!rechargeAmt || rechargeAmt <= 0}
                          className={`w-full py-8 rounded-[2.8rem] font-black uppercase text-xs tracking-[0.3em] shadow-2xl transition-all ${(!rechargeAmt || rechargeAmt <= 0) ? 'bg-slate-100 text-slate-300' : 'bg-indigo-600 text-white shadow-indigo-200'}`}
                        >
                          Confirm Top-Up
                        </motion.button>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>

        {/* MOBILE WITHDRAW BOTTOM SHEET */}
        <AnimatePresence>
            {showWithdraw && (
                <div className="fixed inset-0 z-[100] flex items-end justify-center">
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowWithdraw(false)} className="absolute inset-0 bg-slate-900/60 backdrop-blur-md" />
                    <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", damping: 30, stiffness: 300 }} className="bg-white w-full max-w-xl rounded-t-[4.5rem] p-10 pb-16 relative z-10 shadow-2xl overflow-y-auto max-h-[95vh] no-scrollbar">
                        <div className="w-16 h-1.5 bg-slate-100 rounded-full mx-auto mb-10" />
                        <h3 className="text-3xl font-black text-slate-900 italic uppercase tracking-tighter mb-2 text-center">Settlement</h3>
                        <p className="text-[10px] font-bold text-slate-400 text-center uppercase tracking-widest mb-10">Instant Transfer Protocols</p>
                        
                        <div className="flex gap-3 p-2 bg-slate-50 rounded-[2.2rem] mb-10">
                            <button type="button" onClick={() => setWithdrawForm({...withdrawForm, method: 'bank'})} className={`flex-1 py-4 rounded-[1.6rem] text-[10px] font-black uppercase transition-all flex items-center justify-center gap-3 ${withdrawForm.method === 'bank' ? 'bg-white text-indigo-600 shadow-md' : 'text-slate-400'}`}>
                                <Landmark size={18} /> Bank
                            </button>
                            <button type="button" onClick={() => setWithdrawForm({...withdrawForm, method: 'upi'})} className={`flex-1 py-4 rounded-[1.6rem] text-[10px] font-black uppercase transition-all flex items-center justify-center gap-3 ${withdrawForm.method === 'upi' ? 'bg-white text-indigo-600 shadow-md' : 'text-slate-400'}`}>
                                <Smartphone size={18} /> VPA
                            </button>
                        </div>

                        <AnimatePresence mode="wait">
                            {withdrawForm.method === 'bank' ? (
                                driver?.payoutSettings?.accountNumber ? (
                                    <motion.div key="bank-info" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="p-8 rounded-[3rem] bg-indigo-50 border-2 border-indigo-100 mb-10 flex items-center justify-between">
                                        <div>
                                            <div className="flex items-center gap-2 mb-3">
                                                <ShieldCheck size={18} className="text-indigo-600" />
                                                <p className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">Verified Account</p>
                                            </div>
                                            <p className="text-base font-black text-slate-900 uppercase leading-none">{driver.payoutSettings.bankName}</p>
                                            <p className="text-[11px] font-bold text-slate-500 mt-2">A/C: •••• {driver.payoutSettings.accountNumber.slice(-4)}</p>
                                        </div>
                                        <CheckCircle2 className="text-emerald-500" size={36} />
                                    </motion.div>
                                ) : (
                                    <motion.div key="no-bank" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8 rounded-[3rem] bg-rose-50 border-2 border-rose-100 mb-10 text-center space-y-5">
                                        <ShieldAlert size={40} className="text-rose-500 mx-auto" />
                                        <p className="text-sm font-black text-rose-900 uppercase tracking-tight">Configuration Required</p>
                                        <button onClick={() => navigate("/payout-settings")} className="bg-rose-500 text-white px-8 py-3 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] flex items-center gap-2 mx-auto shadow-lg shadow-rose-200">Go to Settings <ExternalLink size={14}/></button>
                                    </motion.div>
                                )
                            ) : (
                                <motion.div key="upi-info" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4 mb-10">
                                    <div className="p-8 rounded-[2.5rem] bg-slate-50 border-2 border-slate-100 focus-within:border-indigo-500 transition-all">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 mb-3 block">Destination VPA</label>
                                        <input required type="text" value={withdrawForm.upiId} onChange={(e) => setWithdrawForm({...withdrawForm, upiId: e.target.value})} className="w-full bg-transparent border-none p-0 font-black text-2xl text-indigo-600 outline-none placeholder:text-slate-200" placeholder="driver@okaxis" />
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                        
                        <form onSubmit={handleWithdraw} className="space-y-10">
                            <div className="space-y-4">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-8 italic">Settlement Amount</label>
                                <div className="relative">
                                    <input required type="number" value={withdrawForm.amount} onChange={(e) => setWithdrawForm({...withdrawForm, amount: e.target.value})} className="w-full bg-slate-900 border-2 border-slate-800 rounded-[3rem] p-10 text-white font-black text-5xl italic outline-none focus:border-indigo-500 transition-all" placeholder="0" />
                                    <motion.button 
                                      whileTap={{ scale: 0.9 }}
                                      type="button" 
                                      onClick={() => setQuickAmount(100)} 
                                      className="absolute right-8 top-1/2 -translate-y-1/2 bg-white/10 text-white text-[11px] font-black px-6 py-3 rounded-2xl backdrop-blur-xl uppercase tracking-tighter"
                                    >
                                      Max
                                    </motion.button>
                                </div>
                                <div className="flex justify-between px-8 text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                                    <span>Min: ₹200</span>
                                    <span>Avail: ₹{driver?.walletBalance || 0}</span>
                                </div>
                            </div>

                            <motion.button 
                              whileTap={{ scale: 0.95 }}
                              type="submit" 
                              disabled={isProcessing || Number(withdrawForm.amount) > (driver?.walletBalance || 0) || Number(withdrawForm.amount) < 200} 
                              className={`w-full py-8 rounded-[3rem] font-black uppercase text-[11px] tracking-[0.3em] shadow-[0_20px_40px_-10px_rgba(0,0,0,0.2)] transition-all ${ (Number(withdrawForm.amount) > (driver?.walletBalance || 0) || Number(withdrawForm.amount) < 200) ? 'bg-slate-100 text-slate-300' : 'bg-slate-900 text-white active:bg-indigo-600'}`}
                            >
                                {isProcessing ? <Loader2 className="animate-spin mx-auto"/> : <div className="flex items-center justify-center gap-3"><Fingerprint size={20}/> Authorize Transfer</div>}
                            </motion.button>
                        </form>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>

      </div>
    </div>
  );
};

export default DriverWallet;