import React, { useState, useEffect, useContext, useRef } from 'react';
import { AppContext } from '../../context/AppContext';
import { motion, AnimatePresence, useAnimation } from 'framer-motion';
import {
  ShieldAlert, Share2, Users, Mic, MicOff,
  Trash2, X, ShieldCheck, Loader2,
  Plus, Square, Volume2, Download, Share, Play, Activity, Clock
} from 'lucide-react';
import toast from 'react-hot-toast';

// Utility Imports
import {
  saveAudioLocal,
  getAllLocalAudios,
  deleteLocalAudio,
  decryptAudio
} from '../../utils/audioStorage';
import {
  requestAndroidPermission,
  openAndroidAppSettings,
  syncAndroidPermissionPref
} from '../../utils/androidPermissions';

const SafetyCenter = () => {
  // 1. Safety Guard for Context
  const context = useContext(AppContext); 
  const authAxios = context?.authAxios;
  const isAuthLoading = context?.isAuthLoading;

  // Data States
  const [contacts, setContacts] = useState([]);
  const [settings, setSettings] = useState({ audioRecordingEnabled: false, autoShareTrips: false });
  const [activeRide, setActiveRide] = useState(null);
  const [localRecordings, setLocalRecordings] = useState([]);

  // UI States
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [newContact, setNewContact] = useState({ name: '', phone: '', relation: 'Father' });
  const [btnLoading, setBtnLoading] = useState(false);
  const [micPermission, setMicPermission] = useState('unknown');

  // Refs
  const [isSOSPressing, setIsSOSPressing] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const sosTimerRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const controls = useAnimation();

  const fetchData = async () => {
    if (!authAxios) return;
    try {
      const [resC, resS, resR, resA] = await Promise.all([
        authAxios.get('/safety/contacts').catch(() => ({ data: { success: false } })),
        authAxios.get('/safety/settings').catch(() => ({ data: { success: false } })),
        authAxios.get('/ride/current-active-user').catch(() => ({ data: { success: false } })),
        getAllLocalAudios().catch(() => [])
      ]);

      if (resC?.data?.success) setContacts(resC.data.contacts || []);
      if (resS?.data?.success) setSettings(resS.data.settings || { audioRecordingEnabled: false, autoShareTrips: false });
      if (resR?.data?.success) setActiveRide(resR.data.ride || null);
      setLocalRecordings(resA || []);

      // Feature Detection for Permissions API
      if (navigator?.permissions?.query) {
        try {
          const result = await navigator.permissions.query({ name: 'microphone' });
          setMicPermission(result.state);
          result.onchange = () => setMicPermission(result.state);
        } catch (e) { console.warn("Permissions API not supported for Mic"); }
      }
    } catch (err) {
      console.error("Fetch Data Crash:", err);
    } finally {
      setLoading(false);
    }
  };
  const toggleAudioSetting = async () => {
    const nextValue = !settings.audioRecordingEnabled;

    if (nextValue) {
      requestAndroidPermission("microphone");
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

        stream.getTracks().forEach(track => track.stop());

        setMicPermission('granted');
        syncAndroidPermissionPref("microphone", true);
        toast.success("Hardware Armed: Mic Ready");
      } catch (err) {
        setMicPermission('denied');
        const opened = openAndroidAppSettings();
        toast.error(opened ? "Enable Microphone in Android App Settings" : "Permission Denied. Enable Microphone in Browser Settings.");
        return;
      }
    } else {
      killMicHardware();
      syncAndroidPermissionPref("microphone", false);
      toast("Hardware Restricted");
    }

    try {
      setSettings(prev => ({ ...prev, audioRecordingEnabled: nextValue }));
      if (authAxios) {
        await authAxios.patch('/safety/settings', { audioRecordingEnabled: nextValue });
      }
    } catch (e) {
      toast.error("Sync Failed");
    }
  };

  useEffect(() => {
    if (!isAuthLoading) fetchData();
    // Cleanup hardware on unmount
    return () => killMicHardware();
  }, [isAuthLoading]);

  const killMicHardware = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }
  };

  // --- ACTIONS ---
  const handlePlay = async (record) => {
    if (processingId || !record) return;
    setProcessingId(record.id);
    const tid = toast.loading("Decrypting...");
    try {
      const blob = await decryptAudio(record);
      if (!blob) throw new Error("Decryption failed");
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      await audio.play();
      toast.success("Playing", { id: tid });
      audio.onended = () => {
        URL.revokeObjectURL(url);
        setProcessingId(null);
      };
    } catch (e) {
      toast.error("Playback failed", { id: tid });
      setProcessingId(null);
    }
  };

  const handleShare = async (record) => {
    if (processingId || !record) return;
    setProcessingId(record.id);
    try {
      const blob = await decryptAudio(record);
      const file = new File([blob], "SOS_AUDIO.webm", { type: "audio/webm" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: "SOS", text: "Emergency Audio" });
      } else {
        handleDownload(record); // Fallback to download
      }
    } catch (e) {
      if (e.name !== 'AbortError') toast.error("Share blocked");
    } finally { setProcessingId(null); }
  };

  const handleDownload = async (record) => {
    try {
      const blob = await decryptAudio(record);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `SOS_Audio_${Date.now()}.webm`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) { toast.error("Download failed"); }
  };

  // --- RECORDING ---
  const startRecording = async () => {
    try {
      requestAndroidPermission("microphone");
      if (!navigator.mediaDevices) throw new Error("MediaDevices not supported");
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];
      mediaRecorderRef.current.ondataavailable = (e) => audioChunksRef.current.push(e.data);
      mediaRecorderRef.current.onstop = async () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        await saveAudioLocal(blob, activeRide?._id || `EMG-${Date.now()}`);
        killMicHardware();
        fetchData();
        setIsRecording(false);
      };
      mediaRecorderRef.current.start();
      setIsRecording(true);
    } catch (err) {
      openAndroidAppSettings();
      toast.error("Mic Access Denied");
    }
  };

  const handleSOSStart = () => {
    setIsSOSPressing(true);
    controls.start({ scale: 0.95 });
    requestAndroidPermission("location");
    requestAndroidPermission("microphone");
    sosTimerRef.current = setTimeout(async () => {
      setIsSOSPressing(false);
      const tid = toast.loading("ALERTING...");
      navigator.geolocation.getCurrentPosition(async (pos) => {
        try {
          await authAxios.post('/safety/panic/trigger', {
            longitude: pos.coords.longitude,
            latitude: pos.coords.latitude
          });
          await startRecording();
          toast.success("SOS DISPATCHED", { id: tid });
        } catch (e) { toast.error("Failed to send SOS", { id: tid }); }
      }, () => {
        openAndroidAppSettings();
        toast.error("Location Required", { id: tid });
      });
    }, 2000);
  };

  if (loading || isAuthLoading) return (
    <div className="h-screen bg-white flex items-center justify-center">
      <Loader2 className="animate-spin text-red-500" size={40} />
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-slate-900 pb-32 font-sans relative">
      <AnimatePresence>
        {isRecording && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[1000] bg-red-600 flex flex-col items-center justify-center p-10 text-white">
            <Mic size={64} className="animate-pulse mb-8" />
            <h2 className="text-4xl font-black uppercase italic italic tracking-tighter">Recording SOS</h2>
            <button onClick={() => mediaRecorderRef.current?.stop()} className="mt-16 bg-white text-red-600 px-12 py-5 rounded-full font-black uppercase flex items-center gap-3 shadow-2xl">
              <Square size={20} fill="currentColor" /> Terminate
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="max-w-xl mx-auto p-6 space-y-10 relative z-10">
        <header className="pt-8 flex justify-between items-end">
          <div>
            <h1 className="text-5xl font-black italic tracking-tighter uppercase leading-none">Safety<br /><span className="text-slate-300">Hub</span></h1>
            <div className="flex items-center gap-2 mt-2">
              <div className={`w-2 h-2 rounded-full ${micPermission === 'granted' ? 'bg-emerald-500' : 'bg-red-500'} animate-pulse`} />
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Hardware: {micPermission === 'granted' ? 'Verified' : 'Locked'}</p>
            </div>
          </div>
          <div className="w-16 h-16 bg-white border border-slate-100 rounded-[2rem] flex items-center justify-center text-red-500 shadow-xl"><ShieldCheck size={32} /></div>
        </header>

        <section className="bg-white p-10 rounded-[3.5rem] text-center shadow-xl shadow-slate-200/50 border border-slate-50 overflow-hidden">
          <div className="relative w-40 h-40 mx-auto mb-8">
            <svg className="absolute inset-0 w-full h-full -rotate-90">
              <circle cx="50%" cy="50%" r="46%" fill="none" stroke="#F1F5F9" strokeWidth="10" />
              {isSOSPressing && <motion.circle cx="50%" cy="50%" r="46%" fill="none" stroke="#EF4444" strokeWidth="10" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2, ease: "linear" }} />}
            </svg>
            <motion.button animate={controls} onMouseDown={handleSOSStart} onMouseUp={() => { setIsSOSPressing(false); clearTimeout(sosTimerRef.current) }} onTouchStart={handleSOSStart} onTouchEnd={() => { setIsSOSPressing(false); clearTimeout(sosTimerRef.current) }} className="w-full h-full rounded-full flex items-center justify-center shadow-2xl relative z-10 bg-red-500">
              <ShieldAlert size={60} className="text-white" />
            </motion.button>
          </div>
          <h2 className="text-2xl font-black uppercase tracking-tight">SOS Dispatch</h2>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mt-2">Hold 2 Seconds to Alert</p>
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between px-4">
            <h2 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em]">Secure Archives</h2>
            <span className="text-[10px] bg-slate-100 px-3 py-1 rounded-full text-slate-500 font-bold">{localRecordings?.length || 0} Logged</span>
          </div>
          <div className="space-y-3">
            {(!localRecordings || localRecordings.length === 0) ? (
              <div className="bg-white rounded-[2.5rem] p-16 text-center border border-slate-100 shadow-sm">
                <Volume2 size={40} className="mx-auto mb-2 opacity-10" />
                <p className="text-[10px] font-black uppercase text-slate-300">Empty Vault</p>
              </div>
            ) : localRecordings.map(rec => (
              <motion.div key={rec.id} className="bg-white p-5 rounded-[2.2rem] border border-slate-100 flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-red-50 text-red-500 rounded-2xl flex items-center justify-center"><Mic size={20} /></div>
                  <div>
                    <p className="text-sm font-black uppercase tracking-tight">SOS Audio</p>
                    <p className="text-[10px] text-slate-400 font-bold">
                      <Clock size={12} className="inline mr-1" />
                      {rec.timestamp ? new Date(rec.timestamp).toLocaleTimeString() : 'Unknown'}
                    </p>
                  </div>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => handlePlay(rec)} className="p-3 bg-slate-50 rounded-xl hover:text-emerald-500"><Play size={18} /></button>
                  <button onClick={() => handleShare(rec)} className="p-3 bg-slate-50 rounded-xl hover:text-blue-500"><Share2 size={18} /></button>
                  <button onClick={() => handleDownload(rec)} className="p-3 bg-slate-50 rounded-xl hover:text-amber-500"><Download size={18} /></button>
                  <button onClick={async () => { await deleteLocalAudio(rec.id); fetchData(); }} className="p-3 bg-slate-50 rounded-xl hover:text-red-500"><Trash2 size={18} /></button>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        <section className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden divide-y divide-slate-50">
          <SafetyToggle
            icon={settings.audioRecordingEnabled ? Mic : MicOff}
            label="Mic Arming"
            sub={settings.audioRecordingEnabled ? "Hardware Armed & Ready" : "Hardware Access Restricted"}
            enabled={settings.audioRecordingEnabled}

            onToggle={toggleAudioSetting}
          />
          <SafetyToggle
            icon={Share2} label="Ghost Share" sub="Stealth location broadcast"
            enabled={settings.autoShareTrips} onToggle={() => {
              const next = !settings.autoShareTrips;
              setSettings({ ...settings, autoShareTrips: next });
              authAxios?.patch('/safety/settings', { autoShareTrips: next });
            }}
          />
        </section>

        <section className="space-y-4">
          <div className="flex justify-between items-center px-4">
            <h2 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em]">Guardians</h2>
            <button onClick={() => setShowModal(true)} className="w-12 h-12 bg-red-500 text-white rounded-2xl shadow-lg flex items-center justify-center active:scale-90"><Plus size={24} /></button>
          </div>
          <div className="grid gap-3">
            {contacts.map(c => (
              <div key={c._id} className="bg-white border border-slate-100 p-6 rounded-[2.2rem] flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-5">
                  <div className="w-12 h-12 bg-slate-50 text-slate-300 rounded-2xl flex items-center justify-center"><Users size={24} /></div>
                  <div><p className="text-sm font-black uppercase leading-none">{c.name}</p><p className="text-[10px] font-bold text-slate-400 mt-2">+{c.phone} • {c.relation}</p></div>
                </div>
                <button onClick={async () => { await authAxios?.delete(`/safety/contacts/${c._id}`); fetchData(); }} className="p-3 text-slate-200 hover:text-red-500"><Trash2 size={20} /></button>
              </div>
            ))}
          </div>
        </section>
      </div>

      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-[1100] flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-sm">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white w-full max-w-sm rounded-[3rem] p-10 shadow-2xl relative">
              <div className="flex justify-between items-center mb-8"><h3 className="text-2xl font-black uppercase tracking-tighter">New Guardian</h3><button onClick={() => setShowModal(false)}><X /></button></div>
              <div className="space-y-4">
                <input placeholder="Name" className="w-full bg-slate-50 rounded-2xl p-5 font-bold outline-none" value={newContact.name} onChange={e => setNewContact({ ...newContact, name: e.target.value })} />
                <input placeholder="Phone" className="w-full bg-slate-50 rounded-2xl p-5 font-bold outline-none" value={newContact.phone} onChange={e => setNewContact({ ...newContact, phone: e.target.value })} />
                <select className="w-full bg-slate-50 rounded-2xl p-5 font-bold outline-none" value={newContact.relation} onChange={e => setNewContact({ ...newContact, relation: e.target.value })}>
                  <option value="Father">Father</option><option value="Mother">Mother</option><option value="Brother">Brother</option><option value="Sister">Sister</option><option value="Other">Other</option>
                </select>
                <button onClick={async () => {
                  setBtnLoading(true);
                  try {
                    const res = await authAxios.post('/safety/contacts', newContact);
                    if (res.data.success) { setShowModal(false); fetchData(); }
                  } catch (e) { toast.error("Failed to add"); } finally { setBtnLoading(false); }
                }} disabled={btnLoading} className="w-full bg-red-500 text-white py-6 rounded-3xl font-black uppercase text-xs tracking-[0.2em] shadow-xl shadow-red-200 mt-4">
                  {btnLoading ? "Processing..." : "Authorize Guardian"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

const SafetyToggle = ({ icon: Icon, label, sub, enabled, onToggle }) => (
  <div className="p-8 flex items-center justify-between">
    <div className="flex items-center gap-5">
      <div className={`p-4 rounded-2xl ${enabled ? 'bg-red-500 text-white' : 'bg-slate-50 text-slate-300'}`}><Icon size={24} /></div>
      <div><p className="text-sm font-black uppercase tracking-tight">{label}</p><p className="text-[10px] text-slate-400 font-bold uppercase mt-1">{sub}</p></div>
    </div>
    <button onClick={onToggle} className={`w-16 h-8 rounded-full relative transition-all ${enabled ? 'bg-emerald-500' : 'bg-slate-200'}`}>
      <motion.div animate={{ x: enabled ? 34 : 4 }} className="absolute top-1.5 w-5 h-5 bg-white rounded-full shadow-md" />
    </button>
  </div>
);

export default SafetyCenter;