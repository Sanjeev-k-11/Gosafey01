import React, { useState, useEffect, useContext } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { 
  IndianRupee, CreditCard, Banknote, ShieldCheck, 
  Loader2, Lock, CheckCircle2, AlertCircle
} from "lucide-react"; 
import { AppContext } from "../../context/AppContext";
import toast from "react-hot-toast";

const PaymentSummary = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { authAxios, driver, setDriver } = useContext(AppContext);
  
  // Data from navigation state
  const ride = location.state?.ride;
  
  const [paymentMethod, setPaymentMethod] = useState("cash"); // 'cash' or 'online'
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPaid, setIsPaid] = useState(false);

  // Calculations from ride object
  const appliedRate = ride?.commissionRateApplied || 25; 
  const commission = ride?.adminCommissionEarned || 0;
  const driverNet = ride?.driverEarnings || 0;
  
  const walletBalance = driver?.walletBalance || 0;
  const canAffordCash = walletBalance >= commission;

  useEffect(() => {
    if (!ride) { 
      navigate("/driver/dashboard"); 
      return; 
    }

    // Razorpay Script load karna
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    document.body.appendChild(script);

    return () => {
      document.body.removeChild(script);
    };
  }, [ride, navigate]);

  // --- FLOW 1: CASH SETTLEMENT (Wallet Deduction) ---
  const handleCashPayment = async () => {
    if (!canAffordCash) return toast.error("Insufficient Wallet Balance!");
    setIsProcessing(true);
    try {
      const res = await authAxios.post("/payouts/finalize-payment", {
        rideId: ride._id,
        paymentMethod: "cash",
        amount: ride.fare
      });
      if (res.data.success) {
        setIsPaid(true);
        setDriver(prev => ({ ...prev, walletBalance: res.data.walletBalance }));
        toast.success("Settled via Wallet");
        setTimeout(() => navigate("/driver/dashboard"), 2000);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Settlement Failed");
    } finally {
      setIsProcessing(false);
    }
  };

  // --- FLOW 2: ONLINE COMMISSION PAYMENT (Direct Razorpay) ---
  const handleOnlineCommissionPayment = async () => {
    setIsProcessing(true);
    try {
      // 1. Create Razorpay Order for ONLY commission amount
      const orderRes = await authAxios.post("/payouts/commission/create-order", {
        rideId: ride._id
      });

      if (!orderRes.data.success) throw new Error("Could not create payment order");

      const { order } = orderRes.data;

      // 2. Razorpay Options
      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID, // Ensure this is in your .env
        amount: order.amount,
        currency: "INR",
        name: "Platform Fee Payment",
        description: `Fee for Ride #${ride._id.slice(-6)}`,
        order_id: order.id,
        handler: async (response) => {
          try {
            // 3. Verify Payment and Settle Ride
            const verifyRes = await authAxios.post("/payouts/commission/verify-payment", {
              ...response,
              rideId: ride._id
            });

            if (verifyRes.data.success) {
              setIsPaid(true);
              toast.success("Platform Fee Paid Online!");
              setTimeout(() => navigate("/driver/dashboard"), 2000);
            }
          } catch (err) {
            toast.error("Payment verification failed");
          }
        },
        prefill: {
          name: driver?.fullName,
          contact: driver?.phone
        },
        theme: { color: "#10b981" },
        modal: {
            ondismiss: function() {
                setIsProcessing(false);
            }
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.open();

    } catch (error) {
      console.error(error);
      toast.error(error.response?.data?.message || "Online payment failed");
      setIsProcessing(false);
    }
  };

  if (!ride) return null;

  return (
    <div className="min-h-screen bg-[#050505] text-white p-5 flex flex-col font-sans selection:bg-emerald-500/30">
      
      <AnimatePresence>
        {!isPaid && (
          <motion.div initial={{ y: -50 }} animate={{ y: 0 }}
            className="fixed top-0 left-0 w-full z-20 py-3 bg-amber-500/10 backdrop-blur-md border-b border-amber-500/20 text-amber-500 flex items-center justify-center gap-2 font-black text-[10px] uppercase tracking-widest"
          >
            <Lock size={12} /> Pending Settlement
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-14 flex-grow max-w-md mx-auto w-full">
        <motion.div layout 
          className={`rounded-[2.5rem] p-8 border transition-all duration-1000 ${isPaid ? 'bg-emerald-500 border-emerald-400 text-black shadow-[0_0_50px_rgba(16,185,129,0.2)]' : 'bg-[#0c0c0c] border-white/5 shadow-2xl'}`}
        >
          {isPaid ? (
            <div className="text-center py-4">
              <CheckCircle2 size={64} className="mx-auto mb-4 animate-bounce" />
              <h2 className="text-5xl font-black italic">SUCCESS</h2>
              <p className="text-[11px] font-black uppercase mt-2 opacity-80 tracking-widest">Fee Paid & Ride Settled</p>
            </div>
          ) : (
            <div className="space-y-6 text-center">
               <span className="text-[10px] font-black uppercase text-gray-500 tracking-widest block">Collection Amount</span>
               <h2 className="text-7xl font-black italic tracking-tighter flex items-center justify-center">
                 <IndianRupee size={42} strokeWidth={3} className="mr-1" />{ride.fare}
               </h2>
               <div className="bg-white/[0.03] rounded-3xl p-5 border border-white/5 space-y-3">
                  <div className="flex justify-between text-[11px] font-bold uppercase tracking-tight">
                    <span className="text-gray-400">Total Fare</span>
                    <span className="text-white font-black">₹{ride.fare}</span>
                  </div>
                  <div className="flex justify-between text-[11px] font-bold uppercase tracking-tight">
                    <span className="text-gray-400">Platform Fee ({appliedRate}%)</span>
                    <span className="text-red-400 font-black">- ₹{commission}</span>
                  </div>
                  <div className="pt-2 border-t border-white/5 flex justify-between text-[12px] font-black uppercase tracking-tight">
                    <span className="text-emerald-400">Your Net</span>
                    <span className="text-emerald-400">₹{driverNet}</span>
                  </div>
               </div>
            </div>
          )}
        </motion.div>

        {!isPaid && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mt-8">
            <h3 className="text-[10px] font-black uppercase text-gray-500 tracking-widest mb-4 ml-2">Choose Settlement Method</h3>
            
            <div className="grid grid-cols-2 gap-4">
                {/* Cash Method */}
                <button onClick={() => setPaymentMethod("cash")}
                  className={`p-6 rounded-[2rem] border-2 flex flex-col items-center gap-3 transition-all active:scale-95 ${paymentMethod === 'cash' ? 'border-emerald-500 bg-emerald-500/5' : 'border-white/5 bg-white/5 opacity-40'}`}>
                  <Banknote size={28} className={paymentMethod === 'cash' ? 'text-emerald-400' : 'text-gray-500'} />
                  <span className="text-[10px] font-black uppercase">Wallet Pay</span>
                </button>

                {/* Online Mode (Pay Only Commission) */}
                <button onClick={() => setPaymentMethod("online")}
                  className={`p-6 rounded-[2rem] border-2 flex flex-col items-center gap-3 transition-all active:scale-95 ${paymentMethod === 'online' ? 'border-emerald-500 bg-emerald-500/5' : 'border-white/5 bg-white/5 opacity-40'}`}>
                  <CreditCard size={28} className={paymentMethod === 'online' ? 'text-emerald-400' : 'text-gray-500'} />
                  <span className="text-[10px] font-black uppercase">Pay Fee Online</span>
                </button>
            </div>

            <div className="mt-6 p-6 rounded-[2.5rem] bg-white/[0.02] border border-white/5 text-center">
                {paymentMethod === 'cash' ? (
                  <p className="text-[11px] font-bold text-gray-400 uppercase leading-relaxed">
                    Collect <span className="text-white">₹{ride.fare}</span> from customer. <br/>
                    ₹{commission} will be cut from <span className="text-emerald-400">Wallet</span>.
                  </p>
                ) : (
                  <p className="text-[11px] font-bold text-gray-400 uppercase leading-relaxed">
                    Collect full cash from customer. <br/>
                    Pay <span className="text-emerald-400 font-black">₹{commission}</span> Platform Fee via UPI/Card.
                  </p>
                )}
            </div>

            {paymentMethod === 'cash' && !canAffordCash && (
              <div className="mt-4 p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 flex gap-3 items-center">
                <AlertCircle size={16} className="shrink-0" />
                <p className="text-[10px] font-bold uppercase leading-tight">Insufficient Wallet Balance! Use "Pay Fee Online" or recharge your wallet.</p>
              </div>
            )}

            <button 
                onClick={paymentMethod === 'cash' ? handleCashPayment : handleOnlineCommissionPayment} 
                disabled={isProcessing || (paymentMethod === 'cash' && !canAffordCash)}
                className="mt-8 w-full bg-white text-black py-7 rounded-[2.5rem] font-black uppercase text-xs tracking-widest active:scale-95 transition-all disabled:opacity-20 shadow-xl shadow-white/5">
              {isProcessing ? (
                <Loader2 className="animate-spin mx-auto" size={20} />
              ) : paymentMethod === 'cash' ? (
                `Settle with Wallet (₹${commission})`
              ) : (
                `Pay ₹${commission} Platform Fee`
              )}
            </button>
          </motion.div>
        )}
      </div>

      <div className="mt-auto py-8 text-center flex flex-col items-center gap-2 opacity-20">
          <ShieldCheck size={18} className="text-emerald-500" />
          <span className="text-[8px] font-black uppercase tracking-[0.4em]">Secured Platform Settlement</span>
      </div>
    </div>
  );
};

export default PaymentSummary;