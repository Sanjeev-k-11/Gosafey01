import React, { useState, useEffect, useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AppContext } from '../context/AppContext';
import {
  Ticket, ChevronRight, Sparkles, Zap, Gift,
  Percent, Loader2, Info, ArrowLeft, Copy, Star, CheckCircle2
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

const OffersPage = () => {
  const { authAxios, user } = useContext(AppContext);
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchOffers();
  }, []);

  const fetchOffers = async () => {
    setLoading(true);
    try {
      const city = user?.currentAddress || 'All';
      const res = await authAxios.get(`/user/offers/available?city=${city}`);
      if (res.data.success) {
        setOffers(res.data.offers);
      }
    } catch (error) {
      console.error("Rewards fetch error");
    } finally {
      setLoading(false);
    }
  };

  const copyCode = (code) => {
    navigator.clipboard.writeText(code);
    toast.success(`Code ${code} Copied!`, {
      icon: '🚀',
      style: { 
        borderRadius: '20px', 
        background: '#0F172A', 
        color: '#fff', 
        fontSize: '12px', 
        fontWeight: '900',
        padding: '16px'
      }
    });
  };

  return (
    <div className="min-h-screen pb-32 mt-9 md:mt-0 bg-[#FDFDFD] text-slate-900 overflow-hidden relative font-sans">
      
      {/* Dynamic Background Light */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute top-[-10%] right-[-10%] w-[80%] h-[60%] bg-orange-100/40 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] left-[-10%] w-[60%] h-[50%] bg-slate-100 blur-[120px] rounded-full" />
      </div>

      {/* Header */}
      <div className="sticky top-0 z-30 bg-white/70 backdrop-blur-2xl border-b border-slate-100 px-6 py-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <motion.button 
            whileTap={{ scale: 0.9 }}
            onClick={() => navigate(-1)} 
            className="p-3 bg-white border border-slate-200 rounded-2xl shadow-sm active:bg-orange-500 active:text-white transition-all"
          >
            <ArrowLeft size={20} />
          </motion.button>
          <div>
            <h1 className="text-2xl font-black italic uppercase tracking-tighter leading-none">
                GoSafey <span className="text-orange-600">Rewards</span>
            </h1>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mt-1">Status: High Efficiency</p>
          </div>
        </div>
        <div className="bg-slate-900 p-2.5 rounded-2xl shadow-lg shadow-slate-200">
           <Zap size={22} className="text-orange-500 fill-orange-500" />
        </div>
      </div>

      <div className="relative z-10 p-6 space-y-10 max-w-2xl mx-auto">
        
        {/* Banner Card - Futuristic Mesh */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative h-56 rounded-[3.5rem] overflow-hidden shadow-2xl shadow-orange-100 border border-white"
        >
          <div className="absolute inset-0 bg-slate-950">
             <div className="absolute inset-0 bg-gradient-to-br from-orange-600/40 via-transparent to-slate-900/50" />
             <div className="absolute -top-24 -right-24 w-64 h-64 bg-orange-500/20 blur-[80px] rounded-full" />
          </div>

          <div className="relative h-full flex flex-col justify-center px-10">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="text-orange-500" size={16} fill="currentColor" />
              <span className="text-[10px] font-black text-orange-500 uppercase tracking-[0.4em]">Booster Protocol</span>
            </div>
            <h2 className="text-4xl font-black text-white italic tracking-tighter leading-[0.9] uppercase">
                Redeem Your <br/> <span className="text-orange-500">Privileges.</span>
            </h2>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-4 flex items-center gap-2">
                <CheckCircle2 size={12} className="text-emerald-500" /> All assets verified
            </p>
          </div>
        </motion.div>

        {/* Section List */}
        <div className="space-y-6">
          <div className="flex items-center justify-between px-2">
             <div className="flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-orange-600 animate-ping" />
                <h3 className="text-xs font-black uppercase tracking-widest text-slate-800">Available Coupons</h3>
             </div>
             <span className="text-[10px] font-black bg-slate-100 px-3 py-1 rounded-full text-slate-500 uppercase">{offers.length} Assets</span>
          </div>

          <AnimatePresence mode='popLayout'>
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20">
              <Loader2 className="animate-spin text-orange-600 mb-4" size={40} strokeWidth={3} />
              <p className="text-[11px] font-black text-slate-300 uppercase tracking-[0.4em]">Syncing Database...</p>
            </div>
          ) : offers.length === 0 ? (
            <motion.div 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="text-center py-28 bg-white rounded-[4rem] border-2 border-dashed border-slate-100"
            >
              <Ticket size={56} className="mx-auto text-slate-100 mb-6" />
              <p className="text-slate-400 font-black italic text-lg uppercase tracking-tighter">Sector Cleared</p>
              <p className="text-[10px] text-slate-300 font-bold uppercase tracking-widest mt-1">All coupons have been used</p>
            </motion.div>
          ) : (
            <div className="grid grid-cols-1 gap-6">
                {offers.map((offer, i) => (
                    <CouponCard key={offer._id} offer={offer} index={i} onCopy={copyCode} />
                ))}
            </div>
          )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

const CouponCard = ({ offer, index, onCopy }) => {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -30 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.1 }}
      className="group relative flex items-center bg-white border border-slate-100 rounded-[3rem] overflow-hidden shadow-sm hover:shadow-2xl hover:-translate-y-1 transition-all duration-500"
    >
      {/* Glossy Sheen Overlay */}
      <motion.div 
        animate={{ x: ['-100%', '200%'] }}
        transition={{ duration: 3, repeat: Infinity, ease: "linear", repeatDelay: 5 }}
        className="absolute top-0 bottom-0 w-32 bg-gradient-to-r from-transparent via-orange-100/20 to-transparent skew-x-[35deg] pointer-events-none"
      />

      {/* Left Value Zone */}
      <div className="w-28 h-36 bg-slate-950 flex flex-col items-center justify-center text-white relative flex-shrink-0">
        <div className="relative z-10 flex flex-col items-center">
            {offer.discountType === 'percentage' ? 
                <div className="text-3xl font-black italic tracking-tighter leading-none">{offer.discountValue}<span className="text-xs">%</span></div> : 
                <div className="text-2xl font-black italic tracking-tighter leading-none">₹{offer.discountValue}</div>
            }
            <span className="text-[8px] font-black uppercase tracking-[0.3em] text-orange-500 mt-2">Discount</span>
        </div>

        {/* Tactical Ticket Notches */}
        <div className="absolute -top-5 -right-5 w-10 h-10 bg-[#FDFDFD] rounded-full border border-slate-100" />
        <div className="absolute -bottom-5 -right-5 w-10 h-10 bg-[#FDFDFD] rounded-full border border-slate-100" />
        
        {/* Glow behind icon */}
        <div className="absolute inset-0 bg-orange-600/5 blur-xl group-hover:bg-orange-600/20 transition-all" />
      </div>

      {/* Perforation Line */}
      <div className="h-20 border-l-[3px] border-dotted border-slate-100 mx-1" />

      {/* Detail Zone */}
      <div className="flex-1 p-6 px-8">
        <div className="flex justify-between items-start mb-2">
          <div>
            <h4 className="font-black text-slate-950 text-2xl uppercase italic tracking-tighter leading-none group-hover:text-orange-600 transition-colors">
                {offer.code}
            </h4>
            <div className="flex items-center gap-1.5 mt-2 text-[9px] font-black text-emerald-600 uppercase tracking-widest">
                <Zap size={10} fill="currentColor" /> Verified Asset
            </div>
          </div>
          <motion.button 
            whileTap={{ scale: 0.9 }}
            onClick={() => onCopy(offer.code)} 
            className="p-3 bg-slate-50 border border-slate-100 rounded-2xl text-slate-400 hover:text-orange-600 hover:bg-orange-50 transition-all shadow-sm"
          >
            <Copy size={16} />
          </motion.button>
        </div>

        <p className="text-[11px] font-bold text-slate-400 uppercase leading-relaxed tracking-tight line-clamp-2 pr-4">
          {offer.description}
        </p>

        <div className="flex items-center gap-5 mt-5">
          <div className="flex items-center gap-1.5 text-[9px] font-black text-slate-400 uppercase tracking-widest">
            <Info size={12} className="text-orange-500" /> Min Fare: ₹{offer.minFare}
          </div>
          {offer.firstRideOnly && (
             <div className="bg-slate-950 text-white text-[8px] font-black px-2.5 py-1 rounded-xl uppercase tracking-widest shadow-lg shadow-slate-200">
                New User Only
             </div>
          )}
        </div>
      </div>

      <div className="pr-8">
         <ChevronRight size={24} className="text-slate-100 group-hover:text-orange-600 group-hover:translate-x-1 transition-all" />
      </div>
    </motion.div>
  );
};

export default OffersPage;