import React, { useState, useEffect, useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Sparkles, ArrowRight } from 'lucide-react';
import { AppContext } from '../../context/AppContext';

const LoginAdOverlay = ({ onComplete = () => {} }) => {
  const { authAxios } = useContext(AppContext);
  const [adImage, setAdImage] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAd = async () => {
      try {
        const res = await authAxios.get('/user/login-ad'); 
        if (res.data.success && res.data.imageUrl) {
          setAdImage(res.data.imageUrl);
        } else {
          onComplete(); // Agar ad nahi hai toh band kardo
        }
      } catch (err) {
        onComplete(); 
      } finally {
        setLoading(false);
      }
    };
    fetchAd();
  }, [authAxios]);

  // 3 Second Auto-Close
  useEffect(() => {
    if (adImage) {
      const timer = setTimeout(() => {
        onComplete();
      }, 3500); // 3.5s (0.5s entry + 3s display)
      return () => clearTimeout(timer);
    }
  }, [adImage, onComplete]);

  if (loading || !adImage) return null;

  return (
    <AnimatePresence>
      <motion.div 
        initial={{ opacity: 0 }} 
        animate={{ opacity: 1 }} 
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[9999] bg-black"
      >
        <motion.div 
          initial={{ scale: 1.1, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ opacity: 0, scale: 1.05 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="relative w-full h-[100dvh] flex flex-col overflow-hidden"
        >
          {/* BACKGROUND IMAGE */}
          <div className="absolute inset-0">
            <img src={adImage} className="w-full h-full object-cover" alt="Banner" />
            <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black" />
          </div>

          {/* PROGRESS BAR */}
          <div className="absolute top-0 left-0 w-full h-1.5 z-50 bg-white/10">
            <motion.div 
              initial={{ width: "100%" }}
              animate={{ width: "0%" }}
              transition={{ duration: 3.5, ease: "linear" }}
              className="h-full bg-emerald-400 shadow-[0_0_15px_rgba(52,211,153,1)]"
            />
          </div>

          {/* TOP CONTROLS */}
          <div className="relative z-10 flex justify-between items-start p-8 pt-12">
            <div className="px-4 py-2 bg-black/40 backdrop-blur-md border border-white/10 rounded-2xl flex items-center gap-2">
              <Sparkles size={14} className="text-emerald-400 animate-pulse" />
              <span className="text-[10px] font-black uppercase tracking-widest text-white">Featured</span>
            </div>
            
            <button 
              onClick={onComplete}
              className="w-12 h-12 bg-white/10 backdrop-blur-md border border-white/20 text-white rounded-full flex items-center justify-center active:scale-75 transition-all"
            >
              <X size={24} />
            </button>
          </div>

          {/* BOTTOM CONTENT */}
          <div className="mt-auto relative z-10 p-10 pb-20 text-center">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
               
            </motion.div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default LoginAdOverlay;