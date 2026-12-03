import React, { useState, useEffect, useContext, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  ArrowLeft, Bell, Volume2, VolumeX, Vibrate, 
  ShieldCheck, Play, Power, Loader2, Info, 
  AlertTriangle, Hammer, Gavel, Zap, Smartphone
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { AppContext } from "../../context/AppContext";
import assets from "../../assets/assets"; 
import toast from "react-hot-toast";
import { requestAndroidPermission } from "../../utils/androidPermissions";

const DriverNotifications = () => {
  const navigate = useNavigate();
  const { driverData, authAxios, setDriverData } = useContext(AppContext);
  
  const audioRef = useRef(new Audio(assets.sound));
  const [isAudioUnlocked, setIsAudioUnlocked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [settings, setSettings] = useState({
    audioAlerts: true,
    vibration: true,
    systemMaintenance: true,
    policyUpdates: true,
    accountWarnings: true
  });

  // 🔄 Load saved settings (Logic Untouched)
  useEffect(() => {
    if (driverData?.notificationPrefs) {
      setSettings(driverData.notificationPrefs);
    }
  }, [driverData]);

  // 🔑 Android Web Hardware Activation
  const unlockHardware = () => {
    setLoading(true);
    requestAndroidPermission("notifications");
    // Priming Audio
    audioRef.current.play()
      .then(() => {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
        
        // Priming Haptics (Vibration)
        if ("vibrate" in navigator) {
            navigator.vibrate([50, 30, 50]);
        }
        
        setIsAudioUnlocked(true);
        toast.success("Hardware Link Established", {
            style: { borderRadius: '20px', background: '#333', color: '#fff' }
        });
      })
      .catch(() => toast.error("Please allow sound in browser settings"))
      .finally(() => setLoading(false));
  };

  // 💾 Permanent Backend Sync
  const handleToggle = async (key, value) => {
    const newSettings = { ...settings, [key]: value };
    setSettings(newSettings); 

    try {
      const res = await authAxios.put("/driver/update-notification-prefs", {
        notificationPrefs: newSettings
      });
      if (res.data.success) {
        setDriverData(res.data.driver);
      }
    } catch (e) {
      toast.error("Failed to sync settings");
    }
  };

  const testHardware = () => {
    if (!isAudioUnlocked) return toast.error("Unlock Hardware first");
    
    if (settings.audioAlerts) audioRef.current.play();
    if (settings.vibration && "vibrate" in navigator) {
        navigator.vibrate([100, 50, 100]);
    }
    toast("Hardware Test Pulse Sent", { icon: '⚡' });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-20 overflow-x-hidden">
      
      {/* --- GLOSSY HEADER --- */}
      <header className="sticky top-0 z-50 bg-white/70 backdrop-blur-xl border-b border-slate-100 px-6 py-4">
        <div className="max-w-xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-4">
                <button onClick={() => navigate(-1)} className="p-2.5 bg-white shadow-sm border border-slate-100 rounded-2xl active:scale-90 transition-all">
                    <ArrowLeft size={20} className="text-slate-600" />
                </button>
                <h1 className="text-xl font-bold tracking-tight text-slate-800">Alert Center</h1>
            </div>
            {isAudioUnlocked && (
                <button 
                    onClick={testHardware}
                    className="p-2.5 bg-indigo-50 text-indigo-600 rounded-2xl border border-indigo-100 active:scale-95 transition-all"
                >
                    <Zap size={20} />
                </button>
            )}
        </div>
      </header>

      <div className="max-w-xl mx-auto p-5 space-y-8">

        {/* --- HARDWARE ACTIVATOR CARD --- */}
        <AnimatePresence mode="wait">
            {!isAudioUnlocked ? (
                <motion.div 
                    initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9 }}
                    className="bg-white border border-indigo-100 p-8 rounded-[3rem] text-center shadow-xl shadow-indigo-100 relative overflow-hidden"
                >
                    <div className="relative z-10">
                        <div className="w-20 h-20 bg-indigo-600 rounded-[2rem] flex items-center justify-center mx-auto mb-6 shadow-lg shadow-indigo-200">
                            <Smartphone size={36} className="text-white" />
                        </div>
                        <h2 className="text-xl font-black text-slate-800 uppercase tracking-tight italic">Initialize Hardware</h2>
                        <p className="text-[11px] text-slate-400 font-bold uppercase mt-2 tracking-wide">Link audio & haptic engines for real-time ride alerts.</p>
                        <button 
                            onClick={unlockHardware}
                            disabled={loading}
                            className="mt-8 w-full bg-indigo-600 text-white py-5 rounded-[1.5rem] font-bold uppercase text-xs tracking-widest active:scale-95 transition-all flex items-center justify-center gap-3 shadow-xl shadow-indigo-100"
                        >
                            {loading ? <Loader2 className="animate-spin" /> : <><Power size={18} /> Establish System Link</>}
                        </button>
                    </div>
                    <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50 blur-[60px] rounded-full -mr-16 -mt-16" />
                </motion.div>
            ) : (
                <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                    className="bg-emerald-500 rounded-[2.5rem] p-6 flex items-center justify-between text-white shadow-lg shadow-emerald-100"
                >
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-md border border-white/30 shadow-sm">
                            <ShieldCheck size={24}/>
                        </div>
                        <div>
                            <p className="text-[10px] font-black uppercase tracking-widest opacity-80">Device Status</p>
                            <p className="text-sm font-black uppercase italic">Hardware Optimized</p>
                        </div>
                    </div>
                    <Zap size={24} className="opacity-50 animate-pulse" />
                </motion.div>
            )}
        </AnimatePresence>

        {/* --- RIDE PREFERENCES --- */}
        <section className="space-y-4">
            <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest px-4 italic">Dispatch Alerts</h3>
            <div className="bg-white border border-slate-100 rounded-[2.5rem] overflow-hidden shadow-sm">
                <ToggleItem 
                    icon={<Volume2 size={20}/>} 
                    label="Audio Signal" 
                    desc="Play sound when new ride appears"
                    active={settings.audioAlerts} 
                    onClick={() => handleToggle("audioAlerts", !settings.audioAlerts)} 
                />
                <ToggleItem 
                    icon={<Vibrate size={20}/>} 
                    label="Haptic Pulse" 
                    desc="Vibrate device on notification"
                    active={settings.vibration} 
                    onClick={() => handleToggle("vibration", !settings.vibration)} 
                    noBorder
                />
            </div>
        </section>

        {/* --- SYSTEM BROADCASTS --- */}
        <section className="space-y-4">
            <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest px-4 italic">Broadcast Protocol</h3>
            <div className="bg-white border border-slate-100 rounded-[2.5rem] overflow-hidden shadow-sm">
                <ToggleItem 
                    icon={<Hammer size={18}/>} 
                    label="Maintenance" 
                    desc="Server downtime & cloud updates"
                    active={settings.systemMaintenance} 
                    onClick={() => handleToggle("systemMaintenance", !settings.systemMaintenance)} 
                />
                <ToggleItem 
                    icon={<Gavel size={18}/>} 
                    label="Policy Changes" 
                    desc="Fare updates & legal revisions"
                    active={settings.policyUpdates} 
                    onClick={() => handleToggle("policyUpdates", !settings.policyUpdates)} 
                />
                <ToggleItem 
                    icon={<AlertTriangle size={18} className="text-red-500" />} 
                    label="Security Warnings" 
                    desc="Account restrictions & audits"
                    active={settings.accountWarnings} 
                    onClick={() => handleToggle("accountWarnings", !settings.accountWarnings)} 
                    noBorder
                />
            </div>
        </section>

        {/* --- HARDWARE FOOTER --- */}
        <div className="bg-indigo-50/50 border border-indigo-100 p-6 rounded-[2.5rem] flex items-start gap-4">
            <Info size={20} className="text-indigo-600 mt-1 shrink-0" />
            <p className="text-[10px] text-indigo-900/60 font-bold uppercase leading-relaxed tracking-wider">
                We use the <span className="text-indigo-600">Android Web Vibrate API</span> and Audio Context. Ensure "Do Not Disturb" mode is OFF for the best experience.
            </p>
        </div>

      </div>
    </div>
  );
};

// --- PREMIUM TOGGLE COMPONENT ---
const ToggleItem = ({ icon, label, desc, active, onClick, noBorder }) => (
    <div className={`flex items-center justify-between p-6 transition-colors ${!noBorder ? 'border-b border-slate-50' : ''}`}>
        <div className="flex items-center gap-5">
            <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-400 border border-slate-100 shadow-sm">
                {icon}
            </div>
            <div>
                <p className="text-sm font-black text-slate-800 uppercase tracking-tight">{label}</p>
                {desc && <p className="text-[9px] text-slate-400 font-bold uppercase mt-1 tracking-wide">{desc}</p>}
            </div>
        </div>
        <button 
            onClick={onClick}
            className={`w-14 h-8 rounded-full relative p-1 transition-all duration-300 shadow-inner ${active ? 'bg-indigo-600' : 'bg-slate-200'}`}
        >
            <motion.div 
                animate={{ x: active ? 24 : 0 }}
                transition={{ type: "spring", stiffness: 500, damping: 30 }}
                className="w-6 h-6 bg-white rounded-full shadow-md"
            />
        </button>
    </div>
);

export default DriverNotifications;