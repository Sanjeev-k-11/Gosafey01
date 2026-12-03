import React, { useEffect, useState, useContext, useCallback, useRef } from 'react';
import { AppContext } from '../context/AppContext';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ShieldAlert, MapPin, Phone, User, CheckCircle, 
  ChevronDown, ChevronUp, AlertCircle, RefreshCcw, 
  Clock, Volume2, VolumeX, Radio
} from 'lucide-react';
import { toast } from 'react-toastify';
import assets from '../assets/assets';

const AdminPanicMonitor = () => {
  const { authAxios } = useContext(AppContext);
  
  // --- PERSISTENT STATES (LocalStorage) ---
  // Mute state is remembered even after refresh
  const [isMuted, setIsMuted] = useState(() => {
    return localStorage.getItem('panic_muted') === 'true';
  });

  // --- SESSION STATES ---
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [prevAlertCount, setPrevAlertCount] = useState(0);
  
  // Browsers block audio on fresh load; this must be toggled per session
  const [isAudioEnabled, setIsAudioEnabled] = useState(false);
  
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [expandedId, setExpandedId] = useState(null);

  const audioRef = useRef(new Audio(assets.sound));

  // --- SAVE PREFERENCES ---
  useEffect(() => {
    localStorage.setItem('panic_muted', isMuted);
  }, [isMuted]);

  // --- ALERT TRIGGER (SOUND + VIBRATION) ---
  const triggerEmergencyAlert = useCallback(() => {
    // If user muted the system OR hasn't clicked "Enable Audio" yet, don't play
    if (isMuted || !isAudioEnabled) return;

    // 1. Play Sound
    audioRef.current.currentTime = 0;
    audioRef.current.play().catch(e => console.log("Audio play blocked by browser. Click 'Enable Audio'."));

    // 2. Vibrate Device
    if (navigator.vibrate) {
      navigator.vibrate([500, 200, 500, 200, 500]);
    }

    toast.error("🚨 NEW EMERGENCY DETECTED!", { 
        position: "top-center",
        autoClose: 5000,
        icon: "⚠️" 
    });
  }, [isMuted, isAudioEnabled]);

  // --- FETCH LOGIC ---
  const fetchPanicAlerts = useCallback(async (page = 1, isSilent = false) => {
    if (!authAxios) return;
    
    if (!isSilent) setLoading(true);
    setIsRefreshing(true);

    try {
      const { data } = await authAxios.get(`/admin/panic/active?page=${page}`);
      if (data.success) {
        // Trigger alert if new alerts are found during auto-refresh
        if (data.alerts.length > prevAlertCount && isSilent) {
           triggerEmergencyAlert();
        }
        
        setAlerts(data.alerts);
        setPrevAlertCount(data.alerts.length);
        setTotalPages(data.totalPages);
        setCurrentPage(data.currentPage);
        setLastUpdated(new Date());
      }
    } catch (err) {
      console.error("Fetch Panic Error:", err);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, [authAxios, prevAlertCount, triggerEmergencyAlert]);

  useEffect(() => {
    fetchPanicAlerts(currentPage);
    const intervalId = setInterval(() => {
      fetchPanicAlerts(currentPage, true);
    }, 10000); 
    return () => clearInterval(intervalId);
  }, [fetchPanicAlerts, currentPage]);

  const toggleExpand = (id) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const resolveAlert = async (e, alertId) => {
    e.stopPropagation();
    if (!window.confirm("Confirm: Resolve this emergency?")) return;
    try {
      const { data } = await authAxios.patch(`/admin/panic/resolve/${alertId}`);
      if (data.success) {
        toast.success("Incident Resolved");
        fetchPanicAlerts(currentPage);
      }
    } catch (err) {
      toast.error("Failed to resolve");
    }
  };

  const handleEnableAudio = () => {
    setIsAudioEnabled(true);
    // Mandatory browser "unlock" interaction
    audioRef.current.play().then(() => {
        audioRef.current.pause();
        toast.info(isMuted ? "Audio Unlocked (Currently Muted)" : "Audio Monitoring Active");
    });
  };

  if (loading && alerts.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F9FA]">
        <RefreshCcw className="animate-spin text-red-600" size={32} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F9FA] pb-20 font-sans">
      
      {/* --- AUDIO ACTIVATION BAR (Required by Browsers) --- */}
      {!isAudioEnabled && (
        <div className="bg-amber-500 text-white py-2 px-4 flex items-center justify-center gap-3 sticky top-0 z-[60] shadow-md">
            <AlertCircle size={16} />
            <p className="text-[10px] font-black uppercase tracking-widest">Click to enable SOS siren & vibration</p>
            <button 
                onClick={handleEnableAudio}
                className="bg-white text-amber-600 px-4 py-1 rounded-full text-[10px] font-black uppercase shadow-sm active:scale-95 transition-all"
            >
                Enable Monitoring
            </button>
        </div>
      )}

      {/* --- NAVBAR --- */}
      <nav className="sticky top-0 z-20 bg-white border-b border-slate-100 px-4 py-3 shadow-sm">
        <div className="max-w-4xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="bg-red-600 p-1.5 rounded-lg shadow-lg">
              <ShieldAlert className="text-white" size={20} />
            </div>
            <div>
              <h1 className="text-lg font-black italic uppercase tracking-tighter leading-none">Panic Center</h1>
              <div className="flex items-center gap-1.5 mt-1">
                <span className={`w-1.5 h-1.5 rounded-full ${isRefreshing ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'}`}></span>
                <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Syncing Live</p>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            {/* Mute/Unmute Toggle - State is saved in LocalStorage */}
            {isAudioEnabled && (
                <button 
                    onClick={() => setIsMuted(!isMuted)}
                    className={`p-2 rounded-xl transition-all shadow-sm ${isMuted ? 'bg-red-100 text-red-600 border border-red-200' : 'bg-slate-100 text-slate-500'}`}
                >
                    {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
                </button>
            )}
            
            <button 
              onClick={() => fetchPanicAlerts(currentPage)} 
              className="p-2 text-slate-400 hover:bg-slate-50 rounded-xl transition-all"
            >
              <RefreshCcw size={18} className={isRefreshing ? 'animate-spin text-red-600' : ''} />
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto p-4 space-y-4">
        {/* --- STATS SUMMARY --- */}
        <div className="grid grid-cols-2 gap-3 mb-6">
           <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex justify-between items-center">
              <div>
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Active SOS</p>
                <span className="text-2xl font-black text-red-600 italic leading-none">{alerts.length}</span>
              </div>
              <Radio className={alerts.length > 0 ? "text-red-500 animate-pulse" : "text-slate-200"} size={24} />
           </div>
           <div className="bg-slate-900 p-4 rounded-2xl flex justify-between items-center shadow-lg">
              <div>
                <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">System Mode</p>
                <span className={`text-sm font-black uppercase italic leading-none ${isMuted ? 'text-red-400' : 'text-emerald-400'}`}>
                    {isMuted ? 'Silent Monitor' : 'Full Alert Mode'}
                </span>
              </div>
              <Clock className="text-slate-700" size={24} />
           </div>
        </div>

        {/* --- LIST --- */}
        <div className="space-y-3">
          <AnimatePresence mode='popLayout'>
            {alerts.map((alert) => (
              <motion.div 
                key={alert._id}
                layout
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className={`bg-white rounded-2xl border-2 transition-all overflow-hidden cursor-pointer ${expandedId === alert._id ? 'border-red-500 shadow-xl' : 'border-white shadow-sm'}`}
                onClick={() => toggleExpand(alert._id)}
              >
                <div className="bg-red-600 text-white px-4 py-1.5 flex justify-between items-center text-[9px] font-black uppercase tracking-widest italic">
                  <div className="flex items-center gap-1">
                    <AlertCircle size={10} className="animate-pulse" /> Emergency Incident
                  </div>
                  <span>{new Date(alert.createdAt).toLocaleTimeString()}</span>
                </div>

                <div className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center text-slate-500 relative">
                      <User size={20} />
                      <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-600 border-2 border-white rounded-full animate-ping"></span>
                    </div>
                    <div>
                      <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Rider</p>
                      <h3 className="font-black text-slate-800 uppercase tracking-tight text-sm leading-none">{alert.userId?.fullName}</h3>
                    </div>
                  </div>
                  <a href={`tel:${alert.userId?.phone}`} onClick={(e) => e.stopPropagation()} className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl shadow-sm active:scale-90 transition-all">
                      <Phone size={18} />
                  </a>
                </div>

                {expandedId === alert._id && (
                  <div className="px-4 pb-4 space-y-4">
                    <hr className="border-slate-50" />
                    <a href={`https://www.google.com/maps?q=${alert.location?.coordinates[1]},${alert.location?.coordinates[0]}`} target="_blank" rel="noreferrer" className="w-full flex items-center justify-center gap-2 bg-amber-400 text-slate-900 py-3 rounded-xl font-black uppercase text-[10px] tracking-widest shadow-md active:scale-95 transition-all">
                      <MapPin size={16} fill="currentColor" /> Open Tracking Map
                    </a>
                    <button onClick={(e) => resolveAlert(e, alert._id)} className="w-full bg-emerald-500 text-white py-3 font-black uppercase text-[10px] tracking-[0.2em] rounded-xl active:scale-95 transition-all shadow-md">
                      <CheckCircle size={16} /> Resolve Case
                    </button>
                  </div>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default AdminPanicMonitor;