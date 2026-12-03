import React, { useState, useEffect, useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AppContext } from '../context/AppContext';
import { 
  Ticket, ChevronRight, Sparkles, X, Zap, 
  Gift, Percent, Loader2, Search, Info 
} from 'lucide-react';
import confetti from 'canvas-confetti';
import toast from 'react-hot-toast';

const PromoSheet = ({ currentFare, city, onApply, isOpen, onClose }) => {
  const { authAxios } = useContext(AppContext);
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [typedCode, setTypedCode] = useState("");

  useEffect(() => {
    if (isOpen) {
      fetchOffers();
    }
  }, [isOpen]);

  const fetchOffers = async () => {
    setLoading(true);
    try {
      const { data } = await authAxios.get(`/user/offers/available?city=${city || 'All'}`);
      if (data.success) setOffers(data.offers);
    } catch (error) {
      console.error("Error fetching rewards");
    } finally {
      setLoading(false);
    }
  };

  const handleApply = async (code) => {
    try {
      const { data } = await authAxios.post("/user/offers/validate", { 
        code: code.toUpperCase(), 
        fare: currentFare, 
        city 
      });
      if (data.success) {
        confetti({
          particleCount: 150,
          spread: 70,
          origin: { y: 0.8 },
          colors: ['#FF8C00', '#000000', '#FFFFFF']
        });
        toast.success(`Booster Activated! Saved ₹${data.discount}`);
        onApply(data);
        onClose();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Protocol Invalid");
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[1000] flex items-end justify-center px-4">
          {/* Backdrop Blur - Super Glossy */}
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-md"
          />

          {/* Premium Bottom Sheet */}
          <motion.div 
            initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="relative w-full max-w-lg bg-white/80 backdrop-blur-2xl rounded-t-[3rem] border-t border-white/50 shadow-[0_-20px_50px_rgba(0,0,0,0.15)] p-6 pb-12 overflow-hidden"
          >
            {/* Glossy Reflection Effect */}
            <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-b from-white/40 to-transparent pointer-events-none" />

            {/* Handle */}
            <div className="w-12 h-1.5 bg-slate-300/50 rounded-full mx-auto mb-8 shadow-inner" />

            <div className="flex justify-between items-center mb-8 px-2">
               <h2 className="text-2xl font-black text-slate-900 italic tracking-tighter flex items-center gap-2 uppercase">
                 <Sparkles className="text-orange-500 fill-orange-500" size={24} /> 
                 Special <span className="text-orange-600">Offers</span>
               </h2>
               <button onClick={onClose} className="p-2.5 bg-slate-200/50 hover:bg-slate-200 rounded-full transition-colors">
                 <X size={20} className="text-slate-600" />
               </button>
            </div>

            {/* Tactical Search Box */}
            <div className="relative mb-8 group">
               <input 
                 className="w-full bg-white/40 border-2 border-white rounded-3xl p-5 pl-14 pr-32 font-black text-slate-800 outline-none focus:border-orange-500 focus:bg-white/80 transition-all shadow-inner uppercase placeholder:normal-case placeholder:font-medium"
                 placeholder="Type Secret Code..."
                 value={typedCode} onChange={(e) => setTypedCode(e.target.value)}
               />
               <Ticket className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-orange-500 transition-colors" size={20} />
               <button 
                 onClick={() => handleApply(typedCode)}
                 className="absolute right-3 top-1/2 -translate-y-1/2 bg-slate-900 text-white px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-orange-600 active:scale-95 transition-all shadow-xl shadow-slate-900/20"
               >
                 Apply
               </button>
            </div>

            {/* Coupons List */}
            <div className="space-y-4 max-h-[50vh] overflow-y-auto no-scrollbar pb-4">
               {loading ? (
                 <div className="flex flex-col items-center justify-center py-20 text-orange-500">
                    <Loader2 className="animate-spin mb-4" size={40} />
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Scanning for rewards...</p>
                 </div>
               ) : offers.length === 0 ? (
                 <div className="text-center py-20 bg-slate-50/50 rounded-3xl border-2 border-dashed border-slate-200">
                    <p className="font-bold text-slate-400 italic">No rewards detected in this sector.</p>
                 </div>
               ) : (
                offers.map((offer, i) => (
                  <CouponItem key={offer._id} offer={offer} index={i} onApply={handleApply} />
                ))
               )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

// Physical Ticket Styled Component
const CouponItem = ({ offer, index, onApply }) => {
  return (
    <motion.div 
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.1 }}
      onClick={() => onApply(offer.code)}
      className="group relative flex items-center bg-white/60 border border-white rounded-3xl cursor-pointer hover:bg-white transition-all active:scale-95 overflow-hidden shadow-sm hover:shadow-md"
    >
      {/* Left Icon Section */}
      <div className="w-20 h-24 bg-gradient-to-br from-slate-900 to-slate-800 flex flex-col items-center justify-center text-white relative">
         {offer.discountType === 'percentage' ? <Percent size={24}/> : <Gift size={24}/>}
         <span className="text-[10px] font-black mt-1 uppercase tracking-tighter">Save</span>
         
         {/* Ticket Cutouts */}
         <div className="absolute -top-3 -right-3 w-6 h-6 bg-[#f8fafc] rounded-full border border-white" />
         <div className="absolute -bottom-3 -right-3 w-6 h-6 bg-[#f8fafc] rounded-full border border-white" />
      </div>

      {/* Center Dotted Line */}
      <div className="h-16 border-l-2 border-dotted border-slate-200 mx-1" />

      {/* Main Content */}
      <div className="flex-1 p-4 px-6">
         <div className="flex justify-between items-center mb-1">
            <h4 className="font-black text-slate-900 text-lg uppercase italic tracking-tighter">{offer.code}</h4>
            <div className="flex items-center gap-1 bg-emerald-500/10 text-emerald-600 px-2 py-0.5 rounded-md text-[8px] font-black uppercase">
               <Zap size={8} fill="currentColor" /> Active
            </div>
         </div>
         <p className="text-[10px] font-bold text-slate-500 uppercase leading-tight">{offer.description}</p>
         
         <div className="flex items-center gap-3 mt-3 text-slate-400">
            <div className="flex items-center gap-1 text-[8px] font-black uppercase">
               <Info size={10} /> Min: ₹{offer.minFare}
            </div>
            {offer.firstRideOnly && (
               <div className="bg-amber-100 text-amber-700 text-[8px] font-black px-2 py-0.5 rounded uppercase">First Ride</div>
            )}
         </div>
      </div>

      <ChevronRight size={20} className="mr-6 text-slate-300 group-hover:text-orange-500 transition-colors" />
    </motion.div>
  );
};

export default PromoSheet;