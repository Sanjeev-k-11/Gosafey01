import React, { useState, useEffect, useContext, useRef } from 'react';
import { AppContext } from '../context/AppContext';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  MapPin, Bike, Car, Bus, Navigation, 
  Loader2, Heart, CheckCircle2, ArrowRight, Clock, Star, LocateFixed, Phone, Zap
} from 'lucide-react';

const Booktrip = () => {
  const { authAxios } = useContext(AppContext);
  const [loading, setLoading] = useState(true);
  const [activeRide, setActiveRide] = useState(null);
  const [showThankYou, setShowThankYou] = useState(false);
  const [completedData, setCompletedData] = useState(null);
  
  // Location States for the BUS
  const [busAddress, setBusAddress] = useState("");
  const [isAddressLoading, setIsAddressLoading] = useState(false);
  const lastCoordsRef = useRef({ lat: 0, lng: 0 });

  // 1. SYNC RIDE STATUS (Fetches Driver Coords from Backend)
  const syncRideStatus = async () => {
    try {
      const { data } = await authAxios.get('/ride/current-active');
      if (data.success && data.ride) {
        setActiveRide(data.ride);
        
        if (data.ride.status === 'completed') {
          setCompletedData(data.ride);
          setShowThankYou(true);
        }

        // Extract Driver's Live GPS (Strictly focusing on Bus Location)
        const driverCoords = data.ride.driver?.location?.coordinates;
        if (driverCoords && Array.isArray(driverCoords)) {
          // Mapbox uses [lng, lat], we convert to [lat, lng] for our geocoder
          getBusAreaName(driverCoords[1], driverCoords[0]); 
        }
      } else {
        // If no ride is found and we weren't just showing 'Thank You', clear state
        if (activeRide && !showThankYou) setActiveRide(null);
      }
    } catch (err) {
      console.error("Sync Error");
    } finally {
      setLoading(false);
    }
  };

  // 2. REVERSE GEOCODE BUS POSITION
  const getBusAreaName = async (lat, lng) => {
    // Only fetch if bus has moved significantly to optimize API usage
    const movement = Math.abs(lastCoordsRef.current.lat - lat) + Math.abs(lastCoordsRef.current.lng - lng);
    if (movement < 0.0001 && busAddress) return;

    try {
      setIsAddressLoading(true);
      const { data } = await authAxios.get(`/ride/reverse-geocode?lat=${lat}&lng=${lng}`);
      
      if (data.success) {
        const parts = data.place.split(',');
        const shortName = parts.length > 1 ? `${parts[0].trim()}, ${parts[1].trim()}` : data.place;
        setBusAddress(shortName);
        lastCoordsRef.current = { lat, lng };
      }
    } catch (err) {
      if (!busAddress) setBusAddress("On Route...");
    } finally {
      setIsAddressLoading(false);
    }
  };

  // 3. POLLING EFFECT
  useEffect(() => {
    syncRideStatus();
    const interval = setInterval(syncRideStatus, 5000); // Poll every 5s
    return () => clearInterval(interval);
  }, [showThankYou]);

  // --- UI CASE 1: LOADING ---
  if (loading && !activeRide && !showThankYou) {
    return (
      <div className="h-screen flex items-center justify-center bg-white">
        <div className="text-center">
            <Loader2 className="animate-spin text-[#00B761] mx-auto mb-4" size={40} />
            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400">Syncing Satellite</p>
        </div>
      </div>
    );
  }

  // --- UI CASE 2: THANK YOU (Trip Completed) ---
  if (showThankYou || activeRide?.status === 'completed') {
    const displayData = completedData || activeRide;
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="h-screen flex items-center justify-center bg-[#00B761] p-6">
        <motion.div initial={{ y: 50, scale: 0.9 }} animate={{ y: 0, scale: 1 }} className="bg-white p-10 rounded-[4rem] shadow-2xl text-center max-w-sm w-full">
          <div className="w-24 h-24 bg-emerald-50 text-[#00B761] rounded-full flex items-center justify-center mx-auto mb-6">
            <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ repeat: Infinity, duration: 2 }}>
                <Heart size={48} fill="currentColor" />
            </motion.div>
          </div>
          <h2 className="text-4xl font-black italic text-slate-900 uppercase tracking-tighter">Arrived!</h2>
          <div className="bg-slate-50 p-6 rounded-[2.5rem] my-8 border border-slate-100">
                <h3 className="text-5xl font-black text-slate-900 italic">₹{displayData?.fare}</h3>
                <p className="text-[10px] font-black text-slate-400 mt-2 uppercase tracking-widest">
                    {displayData?.drop?.address?.split(',')[0]}
                </p>
          </div>
          <button 
            onClick={() => { setShowThankYou(false); setActiveRide(null); window.location.href = "/ridetrip"; }} 
            className="w-full bg-slate-900 text-white py-6 rounded-3xl font-black uppercase text-xs tracking-widest shadow-xl active:scale-95 transition-transform"
          >
            Finish Journey
          </button>
        </motion.div>
      </motion.div>
    );
  }

  // --- UI CASE 3: NO ACTIVE RIDE (ANIMATED PREMIUM SCENE) ---
  if (!activeRide) {
    return (
      <div className="h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-8 overflow-hidden relative">
        {/* Ambient background glows */}
        <div className="absolute top-[-10%] left-[-10%] w-72 h-72 bg-emerald-100/50 rounded-full blur-3xl" />
        <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-blue-100/40 rounded-full blur-3xl" />

        <motion.div 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }}
          className="relative w-full max-w-md bg-white rounded-[4rem] shadow-[0_40px_100px_-20px_rgba(0,0,0,0.06)] border border-slate-100 p-10 text-center overflow-hidden"
        >
          {/* Animated Road Scene */}
          <div className="relative h-48 w-full flex items-center justify-center mb-8">
            {/* The Road Line */}
            <div className="absolute bottom-12 w-full h-[1.5px] bg-slate-100">
              <motion.div 
                animate={{ x: [-150, 450] }} 
                transition={{ repeat: Infinity, duration: 1.2, ease: "linear" }}
                className="w-24 h-full bg-gradient-to-r from-transparent via-emerald-300 to-transparent" 
              />
            </div>

            {/* Floating UI elements */}
            <motion.div animate={{ y: [0, -12, 0] }} transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }} className="absolute left-6 top-6 text-emerald-400 opacity-20"><MapPin size={32}/></motion.div>
            <motion.div animate={{ y: [0, -18, 0] }} transition={{ repeat: Infinity, duration: 4, ease: "easeInOut", delay: 1 }} className="absolute right-8 top-12 text-blue-400 opacity-20"><Clock size={24}/></motion.div>

            {/* Hero Bus Animation */}
            <motion.div 
              animate={{ y: [0, -3, 0], rotate: [0, -0.5, 0.5, 0] }} 
              transition={{ repeat: Infinity, duration: 0.4, ease: "linear" }}
              className="relative z-10 bg-emerald-50 p-9 rounded-[3rem] text-[#00B761] shadow-[inset_0_2px_10px_rgba(0,0,0,0.02)]"
            >
              <Bus size={72} strokeWidth={1.5} />
              {/* Engine Exhaust Circles */}
              <motion.div 
                animate={{ x: [-20, -50], opacity: [0, 0.5, 0], scale: [0.5, 1.5] }}
                transition={{ repeat: Infinity, duration: 1, delay: 0.2 }}
                className="absolute -left-1 bottom-8 w-4 h-4 bg-slate-100 rounded-full"
              />
            </motion.div>
          </div>

          <div className="space-y-3 mb-10">
            <h2 className="text-3xl font-black italic uppercase tracking-tighter text-slate-900 leading-none">
             No Ride

            </h2>
            <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.3em] max-w-[180px] mx-auto leading-relaxed">
              No active boarding signals detected
            </p>
          </div>

          <button 
            onClick={() => window.location.href = "/ridetrip"}
            className="group relative w-full bg-slate-900 hover:bg-[#00B761] text-white py-6 rounded-[2.5rem] font-black uppercase text-xs tracking-[0.2em] shadow-2xl transition-all duration-500 overflow-hidden active:scale-95"
          >
            <span className="relative z-10 flex items-center justify-center gap-2">
              Start New Journey
              <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
            </span>
          </button>

          <div className="mt-8 flex items-center justify-center gap-2 opacity-30">
             <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
             <span className="text-[8px] font-black uppercase tracking-widest text-slate-500">Global Registry Synced</span>
          </div>
        </motion.div>
      </div>
    );
  }

  // --- UI CASE 4: LIVE TRACKING (BUS FOCUSED) ---
  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 pb-24">
      {/* Dynamic Header */}
      <div className="bg-[#0F172A] text-white p-10 pt-16 rounded-b-[4rem] shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 blur-[100px] rounded-full" />
        <div className="relative flex items-center gap-6">
          <div className="p-6 bg-[#00B761] text-white rounded-[2.2rem] shadow-xl shadow-emerald-900/20">
             {activeRide.vehicleType === 'Bus' ? <Bus size={36}/> : <Car size={36}/>}
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
                <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
                <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400">Live Connection</span>
            </div>
            <h2 className="text-4xl font-black italic uppercase tracking-tighter leading-none">Trip Active</h2>
          </div>
        </div>
      </div>

      <div className="max-w-xl mx-auto px-6 -mt-10 relative z-10">
        <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="bg-white rounded-[3.5rem] shadow-[0_30px_60px_-15px_rgba(0,0,0,0.1)] overflow-hidden border border-slate-100">
          <div className="p-8 space-y-10">
            {/* Fare Reveal */}
            <div className="text-center bg-slate-50 py-12 rounded-[3.5rem] border border-slate-100">
               <span className="text-[10px] font-black text-slate-300 uppercase tracking-[0.3em]">Total Fare</span>
               <h1 className="text-7xl font-black text-slate-900 italic mt-1 leading-none">₹{activeRide.fare}</h1>
            </div>

            {/* Route Timeline */}
            <div className="space-y-12 px-4 relative">
               <div className="absolute left-[13px] top-6 bottom-6 w-0.5 border-l-2 border-dashed border-slate-100" />
               
               {/* Origin */}
               <div className="flex items-start gap-8 relative z-10">
                  <div className="mt-2 w-6 h-6 bg-white border-4 border-slate-200 rounded-full" />
                  <div>
                    <p className="text-[10px] font-black text-slate-400 mb-1 uppercase tracking-widest">Base Boarding</p>
                    <p className="font-bold text-sm text-slate-600 truncate max-w-[200px]">{activeRide.pickup.address}</p>
                  </div>
               </div>

               {/* ✅ REAL-TIME BUS POSITION */}
               <motion.div animate={{ opacity: [0.8, 1, 0.8] }} className="flex items-start gap-8 relative z-10">
                  <div className="mt-2 w-6 h-6 bg-[#00B761] border-4 border-emerald-100 rounded-full shadow-[0_0_25px_rgba(0,183,97,0.4)]" />
                  <div className="flex-1">
                    <p className="text-[10px] font-black text-[#00B761] mb-1 uppercase tracking-widest">Bus Crossing Now</p>
                    <div className="flex items-center gap-2">
                        {isAddressLoading ? <Loader2 size={14} className="animate-spin text-emerald-500" /> : <LocateFixed size={16} className="text-emerald-500" />}
                        <p className="font-black text-base text-slate-900 leading-tight">
                            {busAddress || "Synchronizing Signal..."}
                        </p>
                    </div>
                  </div>
               </motion.div>

               {/* Destination */}
               <div className="flex items-start gap-8 relative z-10">
                  <div className="mt-2 w-6 h-6 bg-slate-900 border-4 border-slate-200 rounded-full shadow-lg" />
                  <div>
                    <p className="text-[10px] font-black text-slate-900 mb-1 uppercase tracking-widest">Scheduled Drop</p>
                    <p className="font-black text-2xl text-slate-900 tracking-tighter italic">
                        {activeRide.drop.address.split(',')[0]}
                    </p>
                  </div>
               </div>
            </div>

            {/* Driver/Captain Card */}
            <div className="bg-slate-900 p-6 rounded-[3rem] flex items-center justify-between text-white shadow-2xl">
               <div className="flex items-center gap-5">
                  <div className="relative">
                    <img 
                        src={activeRide.driver?.profilePhoto?.url || "https://ui-avatars.com/api/?name=C&background=00B761&color=fff"} 
                        alt="C" 
                        className="w-16 h-16 rounded-[1.8rem] object-cover border-2 border-slate-700 shadow-xl" 
                    />
                    <div className="absolute -bottom-1 -right-1 bg-emerald-500 p-1.5 rounded-full border-2 border-slate-900">
                        <Zap size={10} fill="white" />
                    </div>
                  </div>
                  <div>
                    <p className="text-[9px] font-black text-emerald-400 uppercase tracking-widest mb-0.5">Fleet Captain</p>
                    <p className="font-black text-xl uppercase tracking-tight">{activeRide.driver?.fullName?.split(' ')[0]}</p>
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-tighter">{activeRide.driver?.vehicle?.plateNumber || "BUS-UNIT-01"}</p>
                  </div>
               </div>
               <div className="flex gap-2">
                   <a href={`tel:${activeRide.driver?.phone}`} className="p-4 bg-white/5 hover:bg-white/10 rounded-2xl transition-all">
                        <Phone size={20} className="text-white" />
                   </a>
                   <div className="p-4 bg-[#00B761] rounded-2xl shadow-lg shadow-emerald-500/20">
                        <Navigation size={20} className="text-white" />
                   </div>
               </div>
            </div>
          </div>

          {/* Satellite Status Bar */}
          <div className="bg-[#00B761] py-5 text-white flex items-center justify-center gap-4">
             <div className="flex gap-1.5">
                 <div className="w-1 h-3 bg-white/30 rounded-full animate-bounce" />
                 <div className="w-1 h-5 bg-white rounded-full animate-bounce [animation-delay:0.2s]" />
                 <div className="w-1 h-2 bg-white/50 rounded-full animate-bounce [animation-delay:0.4s]" />
             </div>
             <p className="text-[11px] font-black uppercase tracking-[0.25em]">Precision GPS Lock: Active</p>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Booktrip;