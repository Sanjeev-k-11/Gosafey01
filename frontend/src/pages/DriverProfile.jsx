import React, { useEffect, useContext, useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AppContext } from '../context/AppContext';
import toast from 'react-hot-toast';
import { 
  User, Bike, Power, Star, LogOut, Edit3, Save, X, 
  RefreshCw, Zap, Fingerprint, Phone, Mail, 
  MapPin, ArrowLeft, Camera, ShieldCheck
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const MAPBOX_TOKEN =import.meta.env.VITE_MAPBOX_TOKEN;
const DriverProfile = () => {
  const navigate = useNavigate();
  const { driver, setDriver, authAxios, logout } = useContext(AppContext);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState({});
  const watchIdRef = useRef(null);
  const heartbeatRef = useRef(null); 
  const lastCoordsRef = useRef({ lat: 0, lng: 0 });

  // --- 1. CORE LOGIC (UNTOUCHED AS REQUESTED) ---
  const syncLocation = async (lat, lng, forceAddress = false) => {
    try {
      let address = driver?.currentAddress;
      const moved = Math.abs(lastCoordsRef.current.lat - lat) > 0.0005 || Math.abs(lastCoordsRef.current.lng - lng) > 0.0005;

      if (moved || forceAddress || !address) {
        const geoRes = await fetch(
          `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng},${lat}.json?access_token=${MAPBOX_TOKEN}`
        );
        const geoData = await geoRes.json();
        address = geoData.features[0]?.place_name || "Active Sector";
        lastCoordsRef.current = { lat, lng };
      }

      const { data } = await authAxios.post('/driver/update-live-location', { 
        coords: [lng, lat]
      });

      if (data.success) {
        setDriver(prev => ({
          ...prev,
          currentAddress: address,
          location: { type: "Point", coordinates: [lng, lat] }
        }));
      }
    } catch (err) {
      console.warn("Location Sync Interrupted");
    }
  };

  const startLiveTracking = () => {
    if (watchIdRef.current) return;
    
    // "Hardcoded" for fast response: maximumAge 0 forces fresh GPS pull
    const options = {
      enableHighAccuracy: true,
      maximumAge: 0, 
      timeout: 10000     
    };

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => syncLocation(pos.coords.latitude, pos.coords.longitude),
      (err) => console.error("GPS Error:", err.code),
      options
    );

    heartbeatRef.current = setInterval(() => {
        if (lastCoordsRef.current.lat !== 0) {
            syncLocation(lastCoordsRef.current.lat, lastCoordsRef.current.lng);
        }
    }, 30000); 
  };

  const stopLiveTracking = () => {
    if (watchIdRef.current) navigator.geolocation.clearWatch(watchIdRef.current);
    if (heartbeatRef.current) clearInterval(heartbeatRef.current);
    watchIdRef.current = null;
    heartbeatRef.current = null;
  };

  const handleToggleDuty = async () => {
    const nextStatus = !driver?.isOnline;
    const loadId = toast.loading(nextStatus ? "Going Online..." : "Going Offline...");

    try {
      const { data } = await authAxios.post(`/driver/toggle-status`, { isOnline: nextStatus });
      if (data.success) {
        setDriver(data.driver);
        if (nextStatus) {
          startLiveTracking();
          toast.success("SYSTEM ONLINE", { id: loadId });
        } else {
          stopLiveTracking();
          toast.success("SYSTEM STANDBY", { id: loadId });
        }
      }
    } catch (err) {
      toast.error("Sync Failed", { id: loadId });
    }
  };

  const handleUpdateProfile = async () => {
    setIsSaving(true);
    try {
      const { data } = await authAxios.put("/driver/update-profile", formData);
      if (data.success) {
        setDriver(data.driver);
        setIsEditing(false);
        toast.success("Profile Updated");
        
      }
    } catch (error) {
      console.error("Error details:", error.response?.data);
      toast.error("Update Failed");
    } finally {
      setIsSaving(false);
    }
  };

  useEffect(() => {
    if (driver?.isOnline) startLiveTracking();
    return () => stopLiveTracking();
  }, []);

  useEffect(() => {
    if (driver && !isEditing) {
      setFormData({
        fullName: driver.fullName || "",
        email: driver.email || "",
        vehicleModel: driver.vehicle?.model || "",
        vehicleColor: driver.vehicle?.color || "",
        emergencyPhone: driver.emergencyContact?.phone || "",
      });
    }
  }, [driver, isEditing]);

  const renderStars = (rating = 5) => (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <Star key={s} size={10} className={s <= Math.round(rating) ? "text-amber-400 fill-amber-400" : "text-slate-200"} />
      ))}
    </div>
  );

  if (!driver?.fullName) return (
    <div className="h-screen bg-white flex flex-col items-center justify-center">
        <Fingerprint className="text-indigo-600 animate-pulse mb-4" size={40} />
        <p className="text-slate-400 font-bold tracking-[0.3em] text-[10px] uppercase">Authenticating...</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20 font-sans relative overflow-x-hidden">
      
      {/* --- GLOSSY HEADER --- */}
      <header className="sticky top-0 z-20 bg-white/70 backdrop-blur-xl border-b border-slate-100 px-6 py-4">
        <div className="max-w-xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-4">
                <button onClick={() => navigate(-1)} className="p-2.5 bg-white shadow-sm border border-slate-100 rounded-2xl active:scale-90 transition-all">
                    <ArrowLeft size={20} className="text-slate-600" />
                </button>
                <h1 className="text-xl font-bold tracking-tight text-slate-800">Captain Profile</h1>
            </div>
            <button 
                onClick={() => setIsEditing(!isEditing)}
                className={`p-2.5 rounded-2xl transition-all ${isEditing ? 'bg-red-50 text-red-500' : 'bg-indigo-50 text-indigo-600'}`}
            >
                {isEditing ? <X size={20} /> : <Edit3 size={20} />}
            </button>
        </div>
      </header>

      <div className="max-w-xl mx-auto p-4 space-y-6">
        
        {/* --- MAIN PROFILE CARD --- */}
        <div className="bg-white/80 backdrop-blur-lg border border-white rounded-[3rem] p-8 shadow-xl shadow-slate-200/50 relative overflow-hidden">
            {/* Status Indicator */}
            <div className="absolute top-6 right-6 flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-full border border-slate-100">
                <div className={`w-2 h-2 rounded-full ${driver.isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`} />
                <span className="text-[9px] font-black uppercase tracking-widest text-slate-500">
                    {driver.isOnline ? "Live" : "Offline"}
                </span>
            </div>

            <div className="flex flex-col items-center">
                {/* Avatar */}
                <div className="relative mb-6">
                    <div className="w-32 h-32 rounded-[2.5rem] bg-slate-100 border-4 border-white shadow-lg overflow-hidden">
                        {driver.profilePhoto?.url ? (
                            <img src={driver.profilePhoto.url} className="w-full h-full object-cover" alt="p" />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center text-4xl font-black bg-indigo-600 text-white">{driver.fullName.charAt(0)}</div>
                        )}
                    </div>
                    <div className="absolute -bottom-2 -right-2 p-2 bg-white rounded-xl shadow-md border border-slate-100">
                        <Camera size={16} className="text-slate-400" />
                    </div>
                </div>

                {/* Name & Rating */}
                {isEditing ? (
                    <input 
                        type="text"
                        value={formData.fullName}
                        onChange={(e) => setFormData({...formData, fullName: e.target.value})}
                        className="bg-slate-50 border-2 border-indigo-100 rounded-2xl px-4 py-2 text-center text-2xl font-bold w-full outline-none focus:border-indigo-500"
                    />
                ) : (
                    <div className="text-center">
                        <div className="flex items-center justify-center gap-2 mb-1">
                            <h2 className="text-3xl font-black tracking-tight text-slate-800">{driver?.fullName}</h2>
                            <ShieldCheck size={20} className="text-indigo-500" />
                        </div>
                        <div className="flex items-center justify-center gap-3">
                            <div className="bg-amber-50 px-2 py-1 rounded-lg flex items-center gap-2 border border-amber-100">
                                {renderStars(driver?.rating?.average)}
                                <span className="text-[10px] font-bold text-amber-700">{driver?.rating?.average || "5.0"}</span>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* --- GPS PANEL --- */}
            <div className="mt-8">
                <AnimatePresence mode="wait">
                    {driver?.isOnline ? (
                        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-indigo-50/50 border border-indigo-100 rounded-[2rem] p-4 flex items-center gap-4">
                            <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-indigo-600 shadow-sm">
                                <MapPin size={22} className="animate-bounce" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-[9px] font-black text-indigo-400 uppercase tracking-widest">Active Transponder</p>
                                <p className="text-xs font-bold text-slate-700 truncate">{driver?.currentAddress || "Locating..."}</p>
                            </div>
                        </motion.div>
                    ) : (
                        <div className="py-5 border border-dashed border-slate-200 rounded-[2rem] text-center">
                           <p className="text-slate-400 text-[10px] uppercase font-bold tracking-widest">GPS Disconnected</p>
                        </div>
                    )}
                </AnimatePresence>
            </div>
        </div>

        {/* --- DUTY TOGGLE --- */}
        {!isEditing && (
            <button 
                onClick={handleToggleDuty}
                className={`w-full py-5 rounded-[2rem] flex items-center justify-center gap-3 font-bold uppercase text-xs tracking-widest transition-all active:scale-95 shadow-lg ${
                driver?.isOnline 
                ? 'bg-white border border-red-100 text-red-500 shadow-red-100' 
                : 'bg-indigo-600 text-white shadow-indigo-200'
                }`}
            >
                <Power size={18} /> {driver?.isOnline ? "End Shift" : "Start Shift"}
            </button>
        )}

        {/* --- DATA SECTIONS --- */}
        <div className="space-y-4">
            <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest px-4">Technical Details</h3>
            <div className="grid grid-cols-2 gap-4">
                <DataCard icon={Bike} label="Vehicle" value={formData.vehicleModel} isEditing={isEditing} onChange={(v) => setFormData({...formData, vehicleModel: v})} />
                <DataCard icon={Zap} label="Color" value={formData.vehicleColor} isEditing={isEditing} onChange={(v) => setFormData({...formData, vehicleColor: v})} />
            </div>

            <div className="bg-white border border-slate-100 rounded-[2.5rem] overflow-hidden shadow-sm">
                <ProtocolRow icon={Mail} label="Comms" value={formData.email} isEditing={isEditing} onChange={(v) => setFormData({...formData, email: v})} />
                <ProtocolRow icon={Phone} label="SOS Contact" value={formData.emergencyPhone} isEditing={isEditing} onChange={(v) => setFormData({...formData, emergencyPhone: v})} noBorder />
            </div>
        </div>

        {/* --- FOOTER ACTIONS --- */}
        <div className="pt-4 space-y-4">
            {isEditing ? (
                <button 
                    onClick={handleUpdateProfile}
                    disabled={isSaving}
                    className="w-full bg-emerald-500 text-white py-5 rounded-[2rem] font-bold flex items-center justify-center gap-3 shadow-lg shadow-emerald-100 active:scale-95 transition-all"
                >
                    {isSaving ? <RefreshCw className="animate-spin" /> : <><Save size={20}/> Save Changes</>}
                </button>
            ) : (
                <button 
                    onClick={() => logout("driver")}
                    className="w-full py-5 rounded-[2rem] flex items-center justify-center gap-3 text-slate-400 font-bold uppercase text-[10px] tracking-widest hover:bg-red-50 hover:text-red-500 transition-all"
                >
                    <LogOut size={16} /> Sign Out
                </button>
            )}
        </div>
      </div>
    </div>
  );
};

// --- SUB-COMPONENTS (STYLED) ---
const DataCard = ({ icon: Icon, label, value, isEditing, onChange }) => (
  <div className="bg-white border border-slate-100 p-5 rounded-[2rem] shadow-sm">
    <div className="flex items-center gap-2 mb-3">
        <div className="p-1.5 bg-indigo-50 rounded-lg text-indigo-500">
            <Icon size={12} />
        </div>
        <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400">{label}</p>
    </div>
    {isEditing ? (
      <input type="text" value={value} onChange={(e) => onChange(e.target.value)} className="bg-slate-50 border border-slate-100 rounded-xl px-3 py-2 w-full text-xs outline-none text-indigo-600 font-bold" />
    ) : (
      <p className="text-sm font-bold text-slate-700 truncate">{value || "---"}</p>
    )}
  </div>
);

const ProtocolRow = ({ icon: Icon, label, value, isEditing, onChange, noBorder }) => (
  <div className={`p-5 flex items-center gap-5 ${!noBorder ? 'border-b border-slate-50' : ''}`}>
    <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-slate-400">
        <Icon size={18} />
    </div>
    <div className="flex-1">
      <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-0.5">{label}</p>
      {isEditing ? (
        <input type="text" value={value} onChange={(e) => onChange(e.target.value)} className="bg-transparent border-b border-indigo-200 w-full text-sm py-0.5 outline-none text-indigo-600 font-bold" />
      ) : (
        <p className="text-sm font-bold text-slate-700 truncate">{value || "Not Set"}</p>
      )}
    </div>
  </div>
);

export default DriverProfile;