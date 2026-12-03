import React, { useState, useContext, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AppContext } from '../../context/AppContext';
import {
  Wallet, Plus, ArrowDownLeft, ArrowUpRight,
  Clock, X, ShieldCheck, Loader2, Info,
  TrendingUp, TrendingDown, CreditCard, RotateCcw
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

const UserWallet = () => {
  const { user, authAxios, isAuthLoading } = useContext(AppContext);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const Navigate = useNavigate()
  // Calculate stats for realism
  const stats = useMemo(() => {
    if (!user?.walletTransactions) return { in: 0, out: 0 };
    return user.walletTransactions.reduce((acc, curr) => {
      if (curr.type === 'credit') acc.in += curr.amount;
      else acc.out += curr.amount;
      return acc;
    }, { in: 0, out: 0 });
  }, [user]);

  const loadRazorpay = () => {
    return new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

 // UserWallet.jsx (Frontend Snippet for handlePayment)

const handlePayment = async (e) => {
  e.preventDefault();
  if (!amount || amount < 10) return toast.error("Minimum recharge is ₹10");

  setLoading(true);
  try {
    // 1. Load Razorpay Script
    const isLoaded = await loadRazorpay();
    if (!isLoaded) {
      setLoading(false);
      return toast.error("Razorpay SDK failed to load. Check internet.");
    }

    // 2. Create Order from Backend
    const { data } = await authAxios.post('/user/wallet/create-order', { 
      amount: Number(amount) 
    });

    if (!data.success) throw new Error(data.message);

    // 3. Razorpay Options
    const options = {
      key: import.meta.env.VITE_RAZORPAY_KEY_ID, // Ensure this matches Backend Key
      amount: data.order.amount,
      currency: "INR",
      name: "GoSafe Wallet",
      description: "Wallet Recharge",
      image: "https://your-logo-url.com/logo.png", // Optional: your logo
      order_id: data.order.id, // Mandatory for Dashboard tracking
      handler: async (response) => {
        // This runs after successful payment by user
        try {
          setLoading(true);
          const verifyRes = await authAxios.post('/user/wallet/verify', {
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
            amount: Number(amount)
          });

          if (verifyRes.data.success) {
            toast.success("Funds added successfully!");
            setIsModalOpen(false);
            setAmount('');
            // Optional: Refresh page or update global state
            window.location.reload();
          } else {
            toast.error(verifyRes.data.message || "Verification failed");
          }
        } catch (err) {
          console.error("Verification error:", err);
          toast.error("Payment successful but verification failed. Contact support.");
        } finally {
          setLoading(false);
        }
      },
      prefill: {
        name: user?.fullName || "User",
        contact: user?.phone || ""
      },
      notes: {
        userId: user?._id
      },
      theme: { color: "#F59E0B" },
      modal: {
        ondismiss: () => {
          setLoading(false);
          toast.error("Payment cancelled");
        }
      }
    };

    const rzp = new window.Razorpay(options);

    // Error handler for common failures
    rzp.on('payment.failed', function (response){
        console.error("Payment Failed Reason:", response.error.description);
        toast.error("Payment Failed: " + response.error.description);
        setLoading(false);
    });

    rzp.open();

  } catch (err) {
    console.error("Frontend Error:", err);
    toast.error(err.message || "Something went wrong");
    setLoading(false);
  }
};

  if (isAuthLoading) return (
    <div className="h-screen flex items-center justify-center bg-[#F8FAFC]">
      <Loader2 className="animate-spin text-amber-500" size={32} />
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] p-4 md:p-8 pb-32 font-sans selection:bg-amber-100">
      <div className="max-w-xl mx-auto space-y-8">

        <div className="flex items-center justify-between px-2 mt-8 md:mt-0">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">My Wallet</h1>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1">
              <ShieldCheck size={12} className="text-emerald-500" /> Secure Payments Active
            </p>
          </div>
          <div className="flex items-center gap-3 bg-white p-3 rounded-2xl border border-slate-100 shadow-sm" onClick={() => Navigate("/rewallet")}  >
            <div className="bg-rose-50 p-2 rounded-full">
              <RotateCcw size={20} className="text-rose-500" />
            </div>
            <div>
              <p className="text-[11px] font-black uppercase tracking-widest text-slate-500">
                Refund
              </p>
              <p className="text-xs font-semibold text-slate-900">
                Request
              </p>
            </div>
          </div>

        </div>

        {/* THE DIGITAL CARD */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative h-56 rounded-[2.5rem] bg-slate-900 p-8 text-white overflow-hidden shadow-2xl shadow-slate-300"
        >
          {/* Animated Mesh Gradient Background */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_-20%,#fbbf24,transparent)] opacity-40" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_120%,#f59e0b,transparent)] opacity-20" />

          <div className="relative z-10 h-full flex flex-col justify-between">
            <div className="flex justify-between items-start">
              <div className="space-y-1">
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/50">Current Balance</p>
                <h2 className="text-5xl font-black tracking-tighter">
                  ₹{user?.walletBalance?.toLocaleString('en-IN') || 0}
                </h2>
              </div>
              <div className="w-12 h-8 bg-white/10 rounded-md backdrop-blur-md border border-white/20 flex items-center justify-center">
                <div className="w-8 h-6 bg-amber-400/20 rounded-sm" />
              </div>
            </div>

            <div className="flex items-end justify-between">
              <div className="text-[11px] font-medium tracking-wider uppercase opacity-60">
                {user?.fullName}
              </div>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setIsModalOpen(true)}
                className="bg-white text-slate-900 px-6 py-3 rounded-2xl text-xs font-black uppercase tracking-widest flex items-center gap-2 shadow-xl"
              >
                <Plus size={16} strokeWidth={3} /> Top Up
              </motion.button>
            </div>
          </div>

          {/* Glass Shine Effect */}
          <motion.div
            animate={{ x: [-500, 500] }}
            transition={{ duration: 3, repeat: Infinity, repeatDelay: 4 }}
            className="absolute top-0 w-32 h-full bg-white/5 skew-x-[30deg]"
          />
        </motion.div>

        {/* QUICK STATS - BENTO GRID */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white p-5 rounded-[2rem] border border-slate-100 shadow-sm">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
              <TrendingUp size={16} />
            </div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Credit</p>
            <p className="text-lg font-black text-slate-800">₹{stats.in}</p>
          </div>
          <div className="bg-white p-5 rounded-[2rem] border border-slate-100 shadow-sm">
            <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mb-3">
              <TrendingDown size={16} />
            </div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Spent</p>
            <p className="text-lg font-black text-slate-800">₹{stats.out}</p>
          </div>
        </div>

        {/* TRANSACTIONS SECTION */}
        <div className="space-y-6">
          <div className="flex items-center justify-between px-2">
            <h2 className="text-[11px] font-black uppercase tracking-[0.3em] text-slate-400">Activity History</h2>
            <Clock size={14} className="text-slate-300" />
          </div>

          <div className="bg-white rounded-[2.5rem] p-2 border border-slate-100 shadow-sm">
            {user?.walletTransactions?.length > 0 ? (
              <div className="flex flex-col">
                {[...user.walletTransactions].reverse().map((tx, i) => (
                  <motion.div
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    key={i}
                    className="p-5 flex items-center justify-between hover:bg-slate-50 rounded-[2rem] transition-colors group"
                  >
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-110 ${tx.type === 'credit' ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-500'}`}>
                        {tx.type === 'credit' ? <ArrowDownLeft size={20} /> : <ArrowUpRight size={20} />}
                      </div>
                      <div>
                        <p className="text-sm font-black text-slate-800">{tx.description}</p>
                        <p className="text-[10px] font-bold text-slate-400">
                          {new Date(tx.timestamp).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })} • {new Date(tx.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`font-black text-base ${tx.type === 'credit' ? 'text-emerald-600' : 'text-slate-900'}`}>
                        {tx.type === 'credit' ? '+' : '-'}₹{tx.amount}
                      </p>
                      <p className="text-[8px] font-black text-slate-300 uppercase">Success</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="py-20 text-center opacity-30 flex flex-col items-center">
                <Info size={40} className="mb-4 text-slate-300" />
                <p className="text-[10px] font-black uppercase tracking-widest">No activity found</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* TOP UP MODAL - TACTILE DESIGN */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-end md:items-center justify-center p-0 md:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-md"
            />

            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="relative bg-white w-full max-w-md rounded-t-[3rem] md:rounded-[3.5rem] p-10 shadow-2xl overflow-hidden"
            >
              <div className="flex justify-between items-center mb-10">
                <h2 className="text-3xl font-black text-slate-900 tracking-tighter">Add Funds</h2>
                <button onClick={() => setIsModalOpen(false)} className="bg-slate-50 p-3 rounded-full text-slate-400 hover:text-rose-500 transition-colors">
                  <X size={24} />
                </button>
              </div>

              <form onSubmit={handlePayment} className="space-y-8">
                <div className="space-y-4">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Choose or enter amount</p>
                  <div className="relative">
                    <span className="absolute left-6 top-1/2 -translate-y-1/2 font-black text-2xl text-slate-300">₹</span>
                    <input
                      type="number"
                      required
                      placeholder="0.00"
                      className="w-full pl-12 pr-6 py-6 bg-slate-50 border-none rounded-[2rem] focus:ring-4 focus:ring-amber-500/10 font-black text-4xl text-slate-900 transition-all"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                    />
                  </div>

                  <div className="flex gap-3">
                    {[100, 200, 500, 1000].map(val => (
                      <motion.button
                        key={val}
                        whileTap={{ scale: 0.9 }}
                        type="button"
                        onClick={() => setAmount(val)}
                        className={`flex-1 py-3 rounded-2xl text-xs font-black transition-all border ${amount == val ? 'bg-amber-500 text-white border-amber-500 shadow-lg shadow-amber-200' : 'bg-white text-slate-600 border-slate-100 hover:border-amber-200'}`}
                      >
                        ₹{val}
                      </motion.button>
                    ))}
                  </div>
                </div>

                <div className="bg-amber-50 p-5 rounded-3xl flex items-start gap-4 mb-4">
                  <Info size={18} className="text-amber-600 shrink-0 mt-0.5" />
                  <p className="text-[11px] leading-relaxed text-amber-700 font-medium">
                    Instant recharge via UPI, Debit Card or Netbanking. Funds are added immediately to your GoSafe wallet.
                  </p>
                </div>

                <motion.button
                  whileHover={{ y: -4 }}
                  whileTap={{ scale: 0.98 }}
                  disabled={loading || !amount}
                  className="w-full py-6 bg-slate-900 text-white rounded-[2rem] font-black text-sm uppercase tracking-[0.2em] shadow-2xl shadow-slate-300 flex items-center justify-center gap-3 disabled:opacity-50 disabled:y-0"
                >
                  {loading ? (
                    <Loader2 className="animate-spin" size={20} />
                  ) : (
                    <><ShieldCheck size={20} className="text-amber-400" /> Pay ₹{amount || '0'}</>
                  )}
                </motion.button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default UserWallet;