import React, { useState, useEffect, useContext, useRef } from 'react';
import { AppContext } from '../../context/AppContext';
import { motion, AnimatePresence, useAnimation } from 'framer-motion';
import { 
  ShieldAlert, Phone, Share2, Users, Mic, 
  Trash2, X, ShieldCheck, Loader2, Smartphone, 
  Plus, Play, Square, Volume2, Radio, ChevronDown, 
  HelpCircle, MapPin, Lock, Bell
} from 'lucide-react';
import toast from 'react-hot-toast';
import { saveAudioLocal, getAllLocalAudios, deleteLocalAudio } from '../../utils/audioStorage';

// --- FAQ DATA ---
const safetyFaqs = [
  {
    question: "What happens when I trigger SOS?",
    answer: "Our system immediately sends an emergency SMS with your live location to all your Trusted Contacts. Simultaneously, a secret 30-second audio recording starts and is saved to your Safety Vault.",
    icon: Bell, color: "text-red-500", bg: "bg-red-50"
  },
  {
    question: "Is the audio recording private?",
    answer: "Yes. All recordings in the 'Safety Vault' are stored locally on your device. They are encrypted and never uploaded to our servers unless you choose to share them for evidence.",
    icon: Lock, color: "text-blue-500", bg: "bg-blue-50"
  },
  {
    question: "How do I use the Panic Button?",
    answer: "Simply hold the large red Shield button for 3 seconds. The circular progress bar will fill up. Once full, the emergency protocol is activated instantly.",
    icon: Radio, color: "text-amber-500", bg: "bg-amber-50"
  },
  {
    question: "What is 'Auto-share Trip'?",
    answer: "When enabled, every time you start a ride, your Trusted Contacts receive a link to track your route in real-time until you reach your destination safely.",
    icon: MapPin, color: "text-emerald-500", bg: "bg-emerald-50"
  }
];

const Skycenter = () => {
  const { authAxios, isAuthLoading } = useContext(AppContext);
  
  // Data States
  const [contacts, setContacts] = useState([]);
  const [settings, setSettings] = useState({ audioRecordingEnabled: false, autoShareTrips: false });
  const [activeRide, setActiveRide] = useState(null);
  const [localRecordings, setLocalRecordings] = useState([]);
  const [openFaq, setOpenFaq] = useState(null); // Track open accordion
  
  // UI & Loading States
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [newContact, setNewContact] = useState({ name: '', phone: '', relation: 'Father' });
  const [btnLoading, setBtnLoading] = useState(false);

  // SOS & Audio Refs
  const [isSOSPressing, setIsSOSPressing] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const sosTimerRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const controls = useAnimation();

  // (Existing fetchData, startRecording, stopRecording, SOS handlers remain the same...)
  const fetchData = async () => {
    try {
      const [resC, resS, resR, resA] = await Promise.all([
        authAxios.get('/safety/contacts'),
        authAxios.get('/safety/settings'),
        authAxios.get('/ride/current-active-user'),
        getAllLocalAudios()
      ]);
      if (resC.data.success) setContacts(resC.data.contacts);
      if (resS.data.success) setSettings(resS.data.settings);
      if (resR.data.success) setActiveRide(resR.data.ride);
      setLocalRecordings(resA || []);
    } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  useEffect(() => { if (!isAuthLoading) fetchData(); }, [isAuthLoading]);

  const startRecording = async () => { /* ...existing code... */ };
  const stopRecording = () => { /* ...existing code... */ };
  
  const handleSOSStart = () => {
    setIsSOSPressing(true);
    controls.start({ scale: 0.9, transition: { duration: 3 } });
    sosTimerRef.current = setTimeout(async () => {
      setIsSOSPressing(false);
      const tid = toast.loading("SENDING SOS ALERTS...");
      navigator.geolocation.getCurrentPosition(async (pos) => {
        await authAxios.post('/safety/panic/trigger', { longitude: pos.coords.longitude, latitude: pos.coords.latitude });
        await startRecording();
        toast.error("SOS SENT! RECORDING ACTIVE.", { id: tid, duration: 5000 });
      });
    }, 3000);
  };

  const handleSOSEnd = () => {
    setIsSOSPressing(false);
    controls.stop();
    controls.set({ scale: 1 });
    clearTimeout(sosTimerRef.current);
  };

  const toggleSetting = async (field) => { /* ...existing toggle logic... */ };

  if (loading) return <div className="h-screen bg-white flex items-center justify-center"><Loader2 className="animate-spin text-red-500" /></div>;

  return (
    <div className="min-h-screen bg-[#FAFAFB] text-slate-900 pb-32 font-sans relative">
      
      {/* (Emergency Recording Glass Modal Omitted for brevity - same as yours) */}

      <div className="max-w-xl mx-auto p-6 space-y-10">
        
        {/* HEADER */}
        <header className="pt-8 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-black italic tracking-tighter uppercase">Safety Hub</h1>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mt-1">24/7 Shield Active</p>
          </div>
          <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-red-500 border border-slate-100 shadow-sm"><ShieldCheck size={24} /></div>
        </header>

        {/* SOS BUTTON & VAULT (Keep your existing code here) */}
        {/* <section className="bg-white p-10 rounded-[3.5rem] shadow-sm border border-slate-100 text-center relative overflow-hidden">
           <div className="relative w-32 h-32 mx-auto mb-6">
              <svg className="absolute inset-0 w-full h-full -rotate-90">
                  <circle cx="50%" cy="50%" r="45%" fill="none" stroke="#f1f5f9" strokeWidth="6" />
                  {isSOSPressing && <motion.circle cx="50%" cy="50%" r="45%" fill="none" stroke="#ef4444" strokeWidth="6" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 3, ease: "linear" }} />}
              </svg>
              <motion.button animate={controls} onMouseDown={handleSOSStart} onMouseUp={handleSOSEnd} onTouchStart={handleSOSStart} onTouchEnd={handleSOSEnd} className={`w-full h-full rounded-full flex items-center justify-center shadow-2xl relative z-10 transition-colors ${isSOSPressing ? 'bg-red-700' : 'bg-red-500'}`}><ShieldAlert size={48} className="text-white" /></motion.button>
           </div>
           <h2 className="text-xl font-black uppercase text-slate-900 tracking-tight">Panic Button</h2>
           <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-2">{isSOSPressing ? 'KEEP HOLDING...' : 'HOLD 3 SECONDS'}</p>
        </section> */}

        {/* --- DYNAMIC FAQ SECTION --- */}
        <section className="space-y-4">
           <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Security Protocols FAQ</h2>
           <div className="space-y-3">
              {safetyFaqs.map((faq, index) => (
                <motion.div 
                  key={index} 
                  onClick={() => setOpenFaq(openFaq === index ? null : index)}
                  className={`bg-white rounded-[2rem] border border-slate-100 shadow-sm overflow-hidden transition-all ${openFaq === index ? 'ring-2 ring-slate-900/5 shadow-lg' : ''}`}
                >
                  <div className="p-5 flex items-center justify-between cursor-pointer">
                    <div className="flex items-center gap-4">
                      <div className={`p-3 rounded-2xl ${faq.bg} ${faq.color}`}><faq.icon size={20}/></div>
                      <p className="text-xs font-black text-slate-800 uppercase tracking-tight">{faq.question}</p>
                    </div>
                    <motion.div animate={{ rotate: openFaq === index ? 180 : 0 }}><ChevronDown size={18} className="text-slate-300"/></motion.div>
                  </div>
                  
                  <AnimatePresence>
                    {openFaq === index && (
                      <motion.div 
                        initial={{ height: 0, opacity: 0 }} 
                        animate={{ height: 'auto', opacity: 1 }} 
                        exit={{ height: 0, opacity: 0 }}
                        className="px-6 pb-6"
                      >
                        <div className="h-px bg-slate-50 mb-4" />
                        <p className="text-[11px] font-bold text-slate-500 leading-relaxed uppercase tracking-wide">
                          {faq.answer}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              ))}
           </div>
        </section>

        {/* TRUSTED CONTACTS & TOGGLES (Keep your existing sections below) */}
        <section className="space-y-4">
           <div className="flex justify-between items-center px-4">
              <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Trusted Contacts ({contacts.length}/5)</h2>
              <button onClick={() => setShowModal(true)} className="p-2.5 bg-red-50 text-red-500 rounded-xl active:scale-90 border border-red-100"><Plus size={18}/></button>
           </div>
           {/* ...rest of contacts code... */}
        </section>

      </div>

      {/* (Modal Omitted - Same as your code) */}
    </div>
  );
};

export default Skycenter;