import React, { useState, useEffect, useContext } from 'react';
import { AppContext } from '../../context/AppContext';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Bike, Car, Truck, Wind, VolumeX, Shield, 
  ChevronLeft, Loader2, CheckCircle2, Info
} from 'lucide-react';
import toast from 'react-hot-toast';

const RidePreferences = () => {
  const { authAxios, isAuthLoading } = useContext(AppContext);
  const [prefs, setPrefs] = useState(null);
  const [loading, setLoading] = useState(true);

  // 1. FETCH PREFERENCES
  useEffect(() => {
    const fetchPrefs = async () => {
      try {
        const res = await authAxios.get('/ride/ridess');
        if (res.data.success) setPrefs(res.data.preferences);
      } catch (err) {
        toast.error("Could not load preferences");
      } finally {
        setLoading(false);
      }
    };
    if (!isAuthLoading) fetchPrefs();
  }, [isAuthLoading, authAxios]);

  // 2. UPDATE HANDLER (PATCH)
  const updatePref = async (updateData) => {
    // Optimistic Update for smooth UI
    const previousPrefs = { ...prefs };
    setPrefs(prev => ({ ...prev, ...updateData }));

    try {
      await authAxios.patch('/ride/ridess', updateData);
      toast.success("Preference Saved", { 
        duration: 1000,
        style: { borderRadius: '20px', fontSize: '12px', fontWeight: 'bold' } 
      });
    } catch (err) {
      setPrefs(previousPrefs); // Revert on failure
      toast.error("Failed to sync with server");
    }
  };

  if (loading) return (
    <div className="h-screen bg-white flex items-center justify-center">
      <Loader2 className="animate-spin text-amber-500" />
    </div>
  );

  const vehicleOptions = [
    { id: "Bike", label: "Moto", icon: Bike, desc: "Fast & solo" },
    { id: "Auto", label: "Auto", icon: Truck, desc: "Affordable" },
    { id: "Cab", label: "Cab", icon: Car, desc: "AC Comfort" },
  ];

  return (
    <div className="min-h-screen bg-[#FAFAFB] text-slate-900 pb-32 font-sans">
      <div className="max-w-xl mx-auto p-6 space-y-8">
        
        {/* --- HEADER --- */}
        <header className="flex items-center gap-4 pt-8">
          <button onClick={() => window.history.back()} className="p-3 bg-white rounded-2xl shadow-sm border border-slate-100 active:scale-90 transition-all">
            <ChevronLeft size={20}/>
          </button>
          <div>
            <h1 className="text-3xl font-black italic uppercase tracking-tighter text-slate-900">Ride Prefs</h1>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Personalize your journey</p>
          </div>
        </header>

        {/* --- VEHICLE PREFERENCE --- */}
        <section className="space-y-4">
          <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-4">Preferred Vehicle</h2>
          <div className="grid grid-cols-3 gap-3">
            {vehicleOptions.map((v) => (
              <button
                key={v.id}
                onClick={() => updatePref({ preferredVehicle: v.id })}
                className={`p-5 rounded-[2.5rem] border-2 transition-all flex flex-col items-center gap-2 relative overflow-hidden ${
                  prefs?.preferredVehicle === v.id 
                  ? "border-amber-400 bg-white shadow-xl shadow-amber-100" 
                  : "border-transparent bg-white shadow-sm grayscale opacity-60"
                }`}
              >
                {prefs?.preferredVehicle === v.id && (
                    <motion.div layoutId="check" className="absolute top-2 right-2 text-amber-500">
                        <CheckCircle2 size={14} />
                    </motion.div>
                )}
                <v.icon size={28} className={prefs?.preferredVehicle === v.id ? "text-amber-500" : "text-slate-400"} />
                <span className="text-[10px] font-black uppercase tracking-tight">{v.label}</span>
              </button>
            ))}
          </div>
        </section>

        {/* --- COMFORT SETTINGS --- */}
        <section className="space-y-4">
          <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-4">Journey Comfort</h2>
          <div className="bg-white rounded-[3rem] shadow-[0_20px_50px_rgba(0,0,0,0.02)] border border-slate-100 overflow-hidden divide-y divide-slate-50">
            
            <PreferenceToggle 
              icon={Wind} 
              label="AC Preference" 
              sub="Applies to Cab bookings" 
              enabled={prefs.acPreference}
              onToggle={() => updatePref({ acPreference: !prefs.acPreference })}
            />

            <PreferenceToggle 
              icon={VolumeX} 
              label="Silent Ride" 
              sub="Captain will avoid conversation" 
              enabled={prefs.silentRide}
              onToggle={() => updatePref({ silentRide: !prefs.silentRide })}
            />

            <PreferenceToggle 
              icon={Shield} 
              label="Helmet Required" 
              sub="Captain will bring a helmet" 
              enabled={prefs.helmetRequired}
              onToggle={() => updatePref({ helmetRequired: !prefs.helmetRequired })}
            />

          </div>
        </section>

        {/* --- PRO TIP --- */}
        <div className="p-6 bg-slate-900 rounded-[2.5rem] flex items-start gap-4 shadow-2xl">
           <div className="p-3 bg-white/10 rounded-2xl text-amber-400">
              <Info size={20} />
           </div>
           <div>
              <p className="text-[10px] font-black text-amber-400 uppercase tracking-widest">Pro Tip</p>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                These settings are automatically shared with your Captain as soon as they accept your request. AC Preference currently Not
              </p>
           </div>
        </div>

      </div>
    </div>
  );
};

// --- SUB-COMPONENT: TOGGLE ROW ---
const PreferenceToggle = ({ icon: Icon, label, sub, enabled, onToggle }) => (
  <div className="p-7 flex items-center justify-between group hover:bg-slate-50 transition-colors">
    <div className="flex items-center gap-5">
      <div className={`p-4 rounded-2xl shadow-inner transition-all ${enabled ? 'bg-amber-50 text-amber-500' : 'bg-slate-50 text-slate-300'}`}>
        <Icon size={22} />
      </div>
      <div>
        <p className="text-sm font-black text-slate-800 uppercase tracking-tight">{label}</p>
        <p className="text-[10px] text-slate-400 font-medium uppercase tracking-widest mt-0.5">{sub}</p>
      </div>
    </div>
    <button 
      onClick={onToggle} 
      className={`w-14 h-7 rounded-full relative transition-all duration-500 ${enabled ? 'bg-emerald-500 shadow-lg shadow-emerald-100' : 'bg-slate-200'}`}
    >
       <motion.div 
         animate={{ x: enabled ? 28 : 4 }}
         className="absolute top-1 w-5 h-5 bg-white rounded-full shadow-md"
         transition={{ type: "spring", stiffness: 500, damping: 30 }}
       />
    </button>
  </div>
);

export default RidePreferences;