import React, { useState, useContext } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Star, CheckCircle, Home, Navigation, Heart, ArrowRight, Loader2, XCircle, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { AppContext } from '../context/AppContext';
import toast from 'react-hot-toast';

const RideSummary = () => {
  const { state } = useLocation();
  const { authAxios } = useContext(AppContext);
  const navigate = useNavigate();
  const [rating, setRating] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const ride = state?.ride;
  // Check if ride was cancelled or completed
  const isCancelled = ride?.status === 'cancelled';

  const submitRating = async () => {
    if (rating === 0) return toast.error("Select star rating first");
    setIsSubmitting(true);
    try {
      await authAxios.post('/ride/rate', { rideId: ride._id, rating });
      toast.success("Thank you for your feedback!");
      navigate('/dashboard');
    } catch (e) { toast.error("Rating failed"); }
    finally { setIsSubmitting(false); }
  };

  if (!ride) return <div className="h-screen flex items-center justify-center font-black italic uppercase tracking-widest text-slate-400">Data Unavailable</div>;

  return (
    <div className="min-h-screen bg-[#FDFDFD] flex flex-col items-center p-6 font-sans">
      <motion.div initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="max-w-md w-full">
        
        {/* Header Section - Status Based logic */}
        <div className="text-center mt-12 mb-10">
            <div className={`inline-block p-6 rounded-full border-8 mb-6 ${isCancelled ? 'bg-rose-100 border-rose-50' : 'bg-emerald-100 border-emerald-50'}`}>
                {isCancelled ? (
                    <XCircle size={60} className="text-rose-500" />
                ) : (
                    <CheckCircle size={60} className="text-emerald-500" />
                )}
            </div>
            <h1 className={`text-4xl font-black italic tracking-tighter uppercase ${isCancelled ? 'text-rose-600' : 'text-slate-900'}`}>
                {isCancelled ? 'Ride Cancelled' : 'Ride Finished'}
            </h1>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em] mt-2">
                {isCancelled ? 'Cancellation Receipt' : 'Trip Receipt'}
            </p>
        </div>

        {/* Detailed Bill Card */}
        <div className="bg-white border-4 border-slate-50 rounded-[3rem] p-8 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.05)] mb-8">
            <div className="flex justify-between items-center border-b-2 border-dashed border-slate-100 pb-6 mb-6">
                <div>
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">
                      {isCancelled ? 'Penalty Paid' : 'Total Paid'}
                  </p>
                  <span className={`text-4xl font-black tracking-tighter italic ${isCancelled ? 'text-rose-600' : 'text-emerald-600'}`}>
                      ₹{ride.fare}
                  </span>
                </div>
                {!isCancelled && (
                    <div className="text-right">
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Distance</p>
                        <p className="text-xl font-black text-slate-800">{ride.distanceKm} <span className="text-xs">km</span></p>
                    </div>
                )}
                {isCancelled && (
                    <div className="text-right">
                        <AlertCircle className="text-rose-300 ml-auto" size={24} />
                    </div>
                )}
            </div>
            
            <div className="space-y-6">
                <div className="flex items-center gap-4 opacity-70">
                    <div className="w-2.5 h-2.5 rounded-full border-2 border-emerald-500 bg-white" />
                    <p className="text-[11px] font-bold text-slate-500 truncate uppercase">{ride.pickup?.address}</p>
                </div>
                <div className="flex items-center gap-4 opacity-70">
                    <div className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                    <p className="text-[11px] font-bold text-slate-500 truncate uppercase">{ride.drop?.address}</p>
                </div>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-50">
              <div className="flex justify-between items-center bg-slate-50 p-4 rounded-2xl">
                 <p className="text-[10px] font-black uppercase text-slate-400">Payment Mode</p>
                 <p className="text-[10px] font-black uppercase text-slate-900">{ride.paymentMethod || "CASH"}</p>
              </div>
            </div>
        </div>

        {/* Rating Section - Only show if user should rate (Optional: keep for both) */}
        <div className="text-center mb-10">
            <p className="font-black text-[11px] uppercase text-slate-400 mb-6 tracking-widest flex items-center justify-center gap-2">
                <Heart size={14} className="text-red-400" /> {isCancelled ? 'Rate Captain anyway?' : 'Rate your experience'}
            </p>
            <div className="flex justify-center gap-4">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star 
                  key={s} 
                  size={42} 
                  onClick={() => setRating(s)} 
                  fill={s <= rating ? "#FFC107" : "none"} 
                  className={`cursor-pointer transition-all duration-300 ${s <= rating ? "text-amber-400 scale-125 drop-shadow-lg" : "text-slate-200"}`} 
                />
              ))}
            </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-3">
            <button 
                onClick={submitRating} 
                disabled={isSubmitting} 
                className={`w-full py-6 rounded-[2.5rem] font-black uppercase text-[11px] tracking-widest shadow-xl flex items-center justify-center gap-3 transition-all ${isCancelled ? 'bg-rose-500 shadow-rose-100 text-white' : 'bg-emerald-500 shadow-emerald-100 text-white'}`}
            >
                {isSubmitting ? <Loader2 className="animate-spin"/> : (isCancelled ? "Submit & Go Back" : "Submit & Finish")}
            </button>
            <button onClick={() => navigate('/dashboard')} className="w-full bg-slate-900 text-white py-6 rounded-[2.5rem] font-black uppercase text-[11px] tracking-widest flex items-center justify-center gap-3 active:scale-95 transition-all">
                <Home size={18} /> Close
            </button>
        </div>
      </motion.div>
    </div>
  );
};

export default RideSummary;