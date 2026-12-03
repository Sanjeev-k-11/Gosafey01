import React, { useState, useEffect, useContext, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AppContext } from '../../context/AppContext';
import toast from 'react-hot-toast';
import { 
  ShieldAlert, Plus, Trash2, Mic, Share2, 
  AlertOctagon, Bell, ShieldCheck, 
  Loader2, MapPin, ArrowLeft, X
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  isAndroidWebView,
  requestAndroidPermission,
  syncAndroidPermissionPref,
  checkAndroidPermission
} from '../../utils/androidPermissions';

const DriverSafety = () => {
  const navigate = useNavigate();
  const { authAxios } = useContext(AppContext);

  // --- STATE ---
  const [contacts, setContacts] = useState([]);
  const [settings, setSettings] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isPanicLoading, setIsPanicLoading] = useState(false);
  const [showAddContact, setShowAddContact] = useState(false);
  const [newContact, setNewContact] = useState({ name: '', phone: '', relation: '' });
  const [hwStatus, setHwStatus] = useState({ gps: false, mic: false });

  // --- HARDWARE DIAGNOSTIC ---
  const checkHardwarePermissions = useCallback(async () => {
    const status = { gps: false, mic: false };
    try {
      if (isAndroidWebView()) {
        const nativeGps = checkAndroidPermission('location');
        const nativeMic = checkAndroidPermission('microphone');
        if (nativeGps !== null) status.gps = nativeGps;
        if (nativeMic !== null) status.mic = nativeMic;
      }

      if (!status.gps || !status.mic) {
        if (navigator.permissions && navigator.permissions.query) {
          if (!status.gps) {
            const gpsRes = await navigator.permissions.query({ name: 'geolocation' }).catch(() => null);
            status.gps = gpsRes?.state === 'granted';
          }
          if (!status.mic) {
            const micRes = await navigator.permissions.query({ name: 'microphone' }).catch(() => null);
            status.mic = micRes?.state === 'granted';
          }
        } else if (!status.gps) {
          status.gps = !!navigator.geolocation;
        }
      }
    } catch (e) { 
        console.log("Permission API check bypassed"); 
    }
    setHwStatus(status);
  }, []);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [contactsRes, settingsRes] = await Promise.all([
        authAxios.get('/driver/contacts'),
        authAxios.get('/driver/settings')
      ]).catch(err => {
          console.error("Fetch error:", err);
          return [ {data: {contacts: []}}, {data: {settings: {}}} ];
      });

      if (contactsRes?.data?.success) setContacts(contactsRes.data.contacts);
      if (settingsRes?.data?.success) setSettings(settingsRes.data.settings);
      
      await checkHardwarePermissions();
    } catch (err) {
      toast.error("Connection error. Check internet.");
    } finally {
      setIsLoading(false);
    }
  }, [authAxios]);

  useEffect(() => { 
    fetchData(); 
    const prevCallback = window.onAndroidPermissionResult;
    window.onAndroidPermissionResult = (granted) => {
      checkHardwarePermissions();
      if (typeof prevCallback === 'function') prevCallback(granted);
    };
    const handleFocus = () => checkHardwarePermissions();
    window.addEventListener('focus', handleFocus);
    return () => {
      window.removeEventListener('focus', handleFocus);
      window.onAndroidPermissionResult = prevCallback;
    };
  }, [fetchData, checkHardwarePermissions]);

  // --- MIC PERMISSION ---
  const requestMicPermission = async () => {
    try {
      if (isAndroidWebView()) {
        const granted = checkAndroidPermission('microphone');
        if (!granted) {
          requestAndroidPermission('microphone');
        }
      }
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          toast.error("Mic hardware not detected");
          return false;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(track => track.stop());
      setHwStatus(prev => ({...prev, mic: true}));
      return true;
    } catch (err) {
      if (isAndroidWebView()) {
        requestAndroidPermission('microphone');
      }
      toast.error("Microphone access denied.");
      return false;
    }
  };

  // --- 🔥 ONE-CLICK SOS TRIGGER LOGIC ---
  const dispatchPanicCoords = async (latitude, longitude, loadId) => {
    try {
      if (latitude == null || longitude == null) {
        throw new Error("Precise location unavailable");
      }

      const { data } = await authAxios.post('/driver/panic/trigger', { 
          latitude: parseFloat(latitude), 
          longitude: parseFloat(longitude) 
      });

      if (data.success) {
          toast.success("SOS DISPATCHED TO ALL CONTACTS!", { id: loadId });
      }
    } catch (err) {
      const errMsg = err.response?.data?.message || err.message || "SOS Failed";
      toast.error(errMsg, { id: loadId });
    } finally {
      setIsPanicLoading(false);
    }
  };

  const handlePanicTrigger = async () => {
    if (isPanicLoading) return; // Prevent multiple clicks

    setIsPanicLoading(true);
    const loadId = toast.loading("Locating & Signaling Help...");

    if (!navigator.geolocation) {
        toast.error("GPS not supported on this device", { id: loadId });
        setIsPanicLoading(false);
        return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => dispatchPanicCoords(pos.coords.latitude, pos.coords.longitude, loadId), 
      (err) => {
        if (err.code === 1 && isAndroidWebView()) {
          requestAndroidPermission('location');
          toast.error("Location Permission Required. Please allow Gosafey.", { id: loadId });
          setIsPanicLoading(false);
          return;
        }
        // Fallback to network/cached location so SOS never fails indoors
        navigator.geolocation.getCurrentPosition(
          (fallbackPos) => dispatchPanicCoords(fallbackPos.coords.latitude, fallbackPos.coords.longitude, loadId),
          (fallbackErr) => {
            let msg = "GPS Required. Enable location.";
            if (fallbackErr.code === 1) msg = "Location Permission Denied";
            if (fallbackErr.code === 3) msg = "GPS Timeout. Try again.";
            toast.error(msg, { id: loadId });
            setIsPanicLoading(false);
          },
          { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
        );
      }, 
      { 
        enableHighAccuracy: true, 
        timeout: 10000,
        maximumAge: 0
      }
    );
  };

  // --- SETTINGS ---
  const toggleSafetySetting = async (field) => {
    if (!settings) return;
    const currentVal = settings[field];
    
    if (field === 'audioRecordingEnabled') {
      if (!currentVal) {
        const hasMic = await requestMicPermission();
        if (!hasMic) return;
      }
      syncAndroidPermissionPref('microphone', !currentVal);
    }

    try {
      setSettings(prev => ({ ...prev, [field]: !currentVal }));
      const { data } = await authAxios.patch('/driver/settings', { [field]: !currentVal });
      if (data.success) toast.success("Setting Updated");
    } catch (err) {
      setSettings(prev => ({ ...prev, [field]: currentVal }));
      toast.error("Sync failed");
    }
  };

  // --- CONTACTS ---
  const addContact = async (e) => {
    e.preventDefault();
    const loadId = toast.loading("Registering contact...");
    try {
      const { data } = await authAxios.post('/driver/contacts', newContact);
      if (data.success) {
        setContacts([...contacts, data.contact]);
        setNewContact({ name: '', phone: '', relation: '' });
        setShowAddContact(false);
        toast.success("Shield Contact Added", { id: loadId });
      }
    } catch (err) { 
        toast.error(err.response?.data?.message || "Failed to add", { id: loadId }); 
    }
  };

  const deleteContact = async (id) => {
    try {
      await authAxios.delete(`/driver/contacts/${id}`);
      setContacts(contacts.filter(c => c._id !== id));
      toast.success("Contact Removed");
    } catch (err) { toast.error("Delete failed"); }
  };

  if (isLoading) return (
    <div className="h-screen bg-white flex flex-col items-center justify-center gap-4">
        <Loader2 className="animate-spin text-red-500" size={40} />
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Verifying Security...</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-32 font-sans overflow-x-hidden">
      
      {/* --- HEADER --- */}
      <header className="sticky top-0 z-50 bg-white/70 backdrop-blur-xl border-b border-slate-100 px-6 py-4">
        <div className="max-w-xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-4">
                <button onClick={() => navigate(-1)} className="p-2.5 bg-white shadow-sm border border-slate-100 rounded-2xl">
                    <ArrowLeft size={20} className="text-slate-600" />
                </button>
                <h1 className="text-xl font-bold tracking-tight text-slate-800">Safety Center</h1>
            </div>
            <div className="p-2.5 bg-red-50 rounded-2xl border border-red-100 text-red-600">
                <ShieldAlert size={20} />
            </div>
        </div>
      </header>

      <div className="max-w-xl mx-auto p-5 space-y-6">

        {/* --- HARDWARE STATUS --- */}
        <div className="bg-white border border-slate-100 rounded-[2.5rem] p-6 shadow-sm">
            <div className="flex justify-between items-center mb-5 px-2">
                <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Hardware Link</h3>
                <button onClick={checkHardwarePermissions} className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-xl">
                    Refresh
                </button>
            </div>
            <div className="grid grid-cols-2 gap-4">
                <button
                    type="button"
                    onClick={() => {
                      if (isAndroidWebView()) requestAndroidPermission('location');
                      checkHardwarePermissions();
                    }}
                    className={`p-4 rounded-3xl border flex items-center gap-3 text-left transition active:scale-95 ${hwStatus.gps ? 'bg-emerald-50 border-emerald-100 text-emerald-600' : 'bg-red-50 border-red-100 text-red-600'}`}
                >
                    <MapPin size={18} />
                    <span className="text-[10px] font-black uppercase">{hwStatus.gps ? 'GPS ACTIVE' : 'GPS OFF'}</span>
                </button>
                <button
                    type="button"
                    onClick={requestMicPermission}
                    className={`p-4 rounded-3xl border flex items-center gap-3 text-left transition active:scale-95 ${hwStatus.mic ? 'bg-emerald-50 border-emerald-100 text-emerald-600' : 'bg-red-50 border-red-100 text-red-600'}`}
                >
                    <Mic size={18} />
                    <span className="text-[10px] font-black uppercase">{hwStatus.mic ? 'MIC READY' : 'MIC OFF'}</span>
                </button>
            </div>
        </div>

        {/* --- ONE-CLICK SOS BUTTON --- */}
        <section className="bg-white border border-slate-100 rounded-[3.5rem] p-10 text-center shadow-xl shadow-slate-200/50 relative">
            <div className="flex justify-center mb-8">
                <motion.button
                    whileTap={{ scale: 0.92 }}
                    onClick={handlePanicTrigger}
                    disabled={isPanicLoading}
                    className="relative w-48 h-48 rounded-full p-2 bg-slate-50 shadow-inner flex items-center justify-center"
                >
                    <div className={`w-full h-full rounded-full transition-all duration-300 flex flex-col items-center justify-center text-white border-4 border-white/20 
                        ${isPanicLoading ? 'bg-red-900 animate-pulse' : 'bg-gradient-to-br from-red-600 to-red-700 shadow-2xl shadow-red-200'}`}>
                        
                        {isPanicLoading ? (
                            <Loader2 className="animate-spin" size={52} />
                        ) : (
                            <AlertOctagon size={52} />
                        )}
                        
                        <span className="font-black text-[10px] tracking-[0.2em] uppercase mt-2">
                            {isPanicLoading ? 'SIGNALING...' : 'SOS PANIC'}
                        </span>
                    </div>
                    
                    {!isPanicLoading && (
                        <div className="absolute inset-0 rounded-full animate-ping bg-red-100 -z-10" />
                    )}
                </motion.button>
            </div>
            
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest px-8 leading-relaxed">
                {isPanicLoading 
                  ? "Alerting emergency services and contacts..." 
                  : "Tap once to trigger emergency signal and share location."}
            </p>
        </section>

        {/* --- SETTINGS --- */}
        <div className="space-y-4">
            <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest px-4">Safety Protocols</h3>
            <div className="bg-white border border-slate-100 rounded-[2.5rem] overflow-hidden shadow-sm">
                <SafetyToggle 
                    icon={Mic} label="Audio Security" 
                    isActive={settings?.audioRecordingEnabled}
                    onToggle={() => toggleSafetySetting('audioRecordingEnabled')}
                />
                <SafetyToggle 
                    icon={Share2} label="Auto-Share Trips" 
                    isActive={settings?.autoShareTrips}
                    onToggle={() => toggleSafetySetting('autoShareTrips')}
                />
                <SafetyToggle 
                    icon={Bell} label="Push Notifications" 
                    isActive={isAndroidWebView() ? Boolean(checkAndroidPermission('notifications')) : (typeof Notification !== 'undefined' && Notification.permission === 'granted')}
                    onToggle={() => {
                      if (isAndroidWebView()) {
                        requestAndroidPermission('notifications');
                      } else if (typeof Notification !== 'undefined') {
                        Notification.requestPermission();
                      }
                    }}
                    noBorder
                />
            </div>
        </div>

        {/* --- CONTACTS --- */}
        <section className="space-y-4">
            <div className="flex items-center justify-between px-4">
                <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Shield Contacts</h3>
                <span className="text-[10px] font-black text-red-600 bg-red-50 px-3 py-1 rounded-xl">{contacts.length}/5</span>
            </div>

            <div className="space-y-3">
                {contacts.map((contact) => (
                    <div key={contact._id} className="bg-white border border-slate-100 p-5 rounded-[2rem] flex items-center justify-between shadow-sm">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-2xl bg-red-50 flex items-center justify-center text-red-600 font-black border border-red-100 uppercase">
                                {contact.name.charAt(0)}
                            </div>
                            <div>
                                <p className="font-black text-sm text-slate-800 uppercase tracking-tight">{contact.name}</p>
                                <p className="text-[10px] text-slate-400 font-bold uppercase">{contact.phone} • {contact.relation}</p>
                            </div>
                        </div>
                        <button onClick={() => deleteContact(contact._id)} className="p-2.5 bg-slate-50 text-slate-300 hover:text-red-500 rounded-xl">
                            <Trash2 size={18} />
                        </button>
                    </div>
                ))}

                <AnimatePresence>
                    {showAddContact ? (
                        <motion.form 
                            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} 
                            onSubmit={addContact} 
                            className="bg-white p-8 rounded-[3rem] border border-indigo-100 shadow-xl space-y-4"
                        >
                            <input required placeholder="FULL NAME" className="w-full bg-slate-50 border border-slate-100 p-4 rounded-2xl text-xs font-bold outline-none uppercase" value={newContact.name} onChange={e => setNewContact({...newContact, name: e.target.value})} />
                            <input required type="tel" placeholder="PHONE NUMBER (10 DIGITS)" className="w-full bg-slate-50 border border-slate-100 p-4 rounded-2xl text-xs font-bold outline-none" value={newContact.phone} onChange={e => setNewContact({...newContact, phone: e.target.value})} />
                            <select required className="w-full bg-slate-50 border border-slate-100 p-4 rounded-2xl text-xs font-bold outline-none" value={newContact.relation} onChange={(e) => setNewContact({ ...newContact, relation: e.target.value })}>
                                <option value="">SELECT RELATION</option>
                                <option value="Father">Father</option>
                                <option value="Mother">Mother</option>
                                <option value="Spouse">Spouse</option>
                                <option value="Brother">Brother</option>
                                <option value="Sister">Sister</option>
                                <option value="Friend">Friend</option>
                            </select>                        
                            <div className="flex gap-3 pt-2">
                                <button type="submit" className="flex-1 bg-indigo-600 text-white py-4 rounded-2xl font-bold text-[11px] uppercase">Save</button>
                                <button type="button" onClick={() => setShowAddContact(false)} className="px-6 bg-slate-100 rounded-2xl text-[11px] font-bold text-slate-500 uppercase">Cancel</button>
                            </div>
                        </motion.form>
                    ) : (
                        contacts.length < 5 && (
                            <button onClick={() => setShowAddContact(true)} className="w-full py-5 bg-white border-2 border-dashed border-slate-200 rounded-[2.5rem] flex items-center justify-center gap-2 text-slate-400 hover:text-indigo-600 transition-all">
                                <Plus size={18} />
                                <span className="font-bold text-[11px] uppercase tracking-widest">Register Shield Contact</span>
                            </button>
                        )
                    )}
                </AnimatePresence>
            </div>
        </section>

        <div className="pt-12 text-center opacity-30">
            <ShieldCheck className="mx-auto mb-2 text-indigo-600" size={24} />
            <p className="text-[10px] font-black uppercase tracking-[0.4em] text-slate-400">Secure Protocol Active</p>
        </div>
      </div>
    </div>
  );
};

const SafetyToggle = ({ icon: Icon, label, isActive, onToggle, noBorder }) => (
    <div className={`p-6 flex items-center justify-between ${!noBorder ? 'border-b border-slate-50' : ''}`}>
        <div className="flex items-center gap-5">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center border ${isActive ? 'bg-indigo-50 border-indigo-100 text-indigo-600' : 'bg-slate-50 border-slate-100 text-slate-400'}`}>
                <Icon size={20} />
            </div>
            <p className="text-sm font-black text-slate-800 uppercase tracking-tight">{label}</p>
        </div>
        <button onClick={onToggle} className={`w-14 h-8 rounded-full relative p-1 transition-all duration-300 ${isActive ? 'bg-indigo-600' : 'bg-slate-200'}`}>
            <motion.div animate={{ x: isActive ? 24 : 0 }} className="w-6 h-6 bg-white rounded-full shadow-md" />
        </button>
    </div>
);

export default DriverSafety;