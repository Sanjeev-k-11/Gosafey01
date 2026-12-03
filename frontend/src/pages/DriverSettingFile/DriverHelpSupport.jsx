import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom"; // ✅ Added navigation
import { 
  Search, MessageCircle, Phone, Mail, LifeBuoy, 
  ChevronDown, ExternalLink, AlertTriangle, MessageSquare, 
  Clock, CheckCircle2, ChevronRight, ArrowRight, Shield
} from "lucide-react";

const DriverHelpSupport = () => {
  const navigate = useNavigate(); // ✅ Hook for navigation
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFaq, setActiveFaq] = useState(null);
  const [selectedContact, setSelectedContact] = useState(null);

  // --- DATA CONFIG ---
  const faqs = [
    { q: "How do I withdraw my earnings?", a: "Go to the 'Earnings' tab and click 'Settle to Bank'. Settlements usually reflect in 2-4 hours.", cat: "Payments" },
    { q: "What to do in case of a vehicle breakdown?", a: "Press the SOS button or contact roadside assistance via the 'Emergency' card below.", cat: "Safety" },
    { q: "How is the 'Private Rate' calculated?", a: "Your base rate per KM is multiplied by the distance, plus any platform service fees.", cat: "Earnings" },
    { q: "Customer is not appearing at pickup?", a: "Wait for 5 minutes at the location. You can then cancel using the 'No-show' reason to get a fee.", cat: "Trips" }
  ].filter(f => f.q.toLowerCase().includes(searchQuery.toLowerCase()));

  const contactOptions = [
    { 
      id: 'chat', 
      label: "Live Chat", 
      icon: <MessageSquare />, 
      color: "text-blue-500", 
      bg: "bg-blue-50", 
      desc: "Average wait: 2 mins",
      path: "/driver/chat" // Internal route
    },
    { 
      id: 'call', 
      label: "Call Us", 
      icon: <Phone />, 
      color: "text-emerald-500", 
      bg: "bg-emerald-50", 
      desc: "Available 24/7",
      phone: "9534757076" // External dialer
    },
    { 
      id: 'email', 
      label: "Email", 
      icon: <Mail />, 
      color: "text-purple-500", 
      bg: "bg-purple-50", 
      desc: "Response in 24h",
      email: "dev606733@gmail.com" // External mail
    },
    { 
      id: 'sos', 
      label: "SOS", 
      icon: <AlertTriangle />, 
      color: "text-white", 
      bg: "bg-red-500", 
      desc: "Emergency only", 
      variant: 'emergency',
      path: "/driver/safety" // Internal SOS route
    },
  ];

  // --- LOGIC HANDLER ---
  const handleStartConnection = () => {
    if (!selectedContact) return;

    // 1. SOS & CHAT (Internal Navigation)
    if (selectedContact.path) {
      navigate(selectedContact.path);
    } 
    // 2. PHONE CALL
    else if (selectedContact.phone) {
      window.location.href = `tel:${selectedContact.phone}`;
    } 
    // 3. EMAIL
    else if (selectedContact.email) {
      window.location.href = `mailto:${selectedContact.email}?subject=Driver Support Request&body=Driver ID: 001%0D%0AIssue: `;
    }

    setSelectedContact(null); // Close modal after action
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 p-6 md:p-10 font-sans pb-32 relative overflow-hidden">
      
      {/* Background Accents */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] right-[-5%] w-[500px] h-[500px] bg-blue-400/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] left-[-5%] w-[400px] h-[400px] bg-emerald-400/10 blur-[100px] rounded-full" />
      </div>

      <div className="max-w-4xl mx-auto space-y-12 relative z-10">
        
        {/* --- HEADER --- */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
                <div className="flex items-center gap-2 mb-1">
                   <div className="h-[2px] w-8 bg-blue-600 rounded-full" />
                   <span className="text-[10px] font-black uppercase tracking-[0.3em] text-blue-600">Concierge Service</span>
                </div>
                <h1 className="text-5xl font-black tracking-tighter text-slate-900">
                    Help <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">Hub</span>
                </h1>
            </motion.div>
            
            <div className="flex items-center gap-4 bg-white/60 backdrop-blur-2xl border border-white shadow-xl shadow-blue-500/10 px-6 py-3 rounded-[2rem]">
                <div className="relative">
                  <div className="w-3 h-3 bg-emerald-500 rounded-full animate-ping absolute inset-0" />
                  <div className="w-3 h-3 bg-emerald-500 rounded-full relative" />
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] font-black uppercase tracking-widest text-emerald-600">Support Active</span>
                  <span className="text-[9px] text-slate-400 font-bold">In-app Help Desk</span>
                </div>
            </div>
        </header>

        {/* --- SEARCH --- */}
        <div className="relative group max-w-2xl">
            <div className="absolute -inset-1 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-[2.2rem] blur opacity-10 group-focus-within:opacity-25 transition duration-500" />
            <div className="relative flex items-center bg-white border border-slate-100 rounded-[2rem] shadow-sm">
                <Search className="ml-8 text-slate-400 group-focus-within:text-blue-600 transition-colors" size={22} />
                <input 
                    type="text"
                    placeholder="Describe your issue..."
                    className="w-full bg-transparent p-7 pl-6 outline-none text-md font-medium"
                    onChange={(e) => setSearchQuery(e.target.value)}
                />
            </div>
        </div>

        {/* --- CONTACT GRID --- */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            {contactOptions.map((opt) => (
              <ContactCard key={opt.id} {...opt} onClick={() => setSelectedContact(opt)} />
            ))}
        </div>

        {/* --- CONTENT AREA --- */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
            <div className="lg:col-span-2 space-y-6">
                <div className="flex items-center gap-3 px-2">
                    <LifeBuoy size={20} className="text-blue-500" />
                    <h3 className="text-sm font-black uppercase tracking-widest text-slate-400">Knowledge Base</h3>
                </div>
                <div className="space-y-4">
                    {faqs.map((faq, idx) => (
                        <div key={idx} className="bg-white/80 backdrop-blur-xl border border-white rounded-[2rem] shadow-sm overflow-hidden">
                            <button onClick={() => setActiveFaq(activeFaq === idx ? null : idx)} className="w-full flex items-center justify-between p-7 text-left">
                                <div className="flex flex-col gap-1">
                                    <span className="text-[9px] font-black text-blue-500 uppercase tracking-tighter">{faq.cat}</span>
                                    <span className="text-sm font-bold text-slate-700">{faq.q}</span>
                                </div>
                                <ChevronDown size={16} className={`transition-transform ${activeFaq === idx ? 'rotate-180' : ''}`} />
                            </button>
                            {activeFaq === idx && <div className="px-7 pb-7 text-xs text-slate-500 leading-relaxed font-medium">{faq.a}</div>}
                        </div>
                    ))}
                </div>
            </div>

            <div className="space-y-6">
                <div className="bg-white/40 border border-white p-6 rounded-[2.5rem] shadow-inner space-y-5">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-700">Withdrawal Log</span>
                        <span className="text-[8px] font-black uppercase text-emerald-600 bg-emerald-50 px-2 py-1 rounded">Resolved</span>
                    </div>
                    <button className="w-full py-4 rounded-2xl bg-slate-900 text-white text-[10px] font-black uppercase tracking-[0.2em]">Open Ticket</button>
                </div>
                <div className="p-6 bg-blue-600 rounded-[2.5rem] text-white shadow-xl shadow-blue-200 text-center gap-3 flex flex-col items-center">
                    <Shield size={32} />
                    <h4 className="font-bold text-sm">Driver Safety First</h4>
                    <p className="text-[10px] opacity-80 leading-relaxed">SOS calls include live GPS tracking for our response team.</p>
                </div>
            </div>
        </div>
      </div>

      {/* --- INTERACTION MODAL --- */}
      <AnimatePresence>
        {selectedContact && (
          <div className="fixed inset-0 z-[100] flex items-end md:items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSelectedContact(null)} className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" />
            <motion.div initial={{ y: 100, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 100, opacity: 0 }} className="relative w-full max-w-md bg-white rounded-[3rem] shadow-2xl overflow-hidden">
              <div className={`h-32 flex items-center justify-center ${selectedContact.variant === 'emergency' ? 'bg-red-500' : 'bg-blue-600'}`}>
                <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center text-white backdrop-blur-md">
                   {React.cloneElement(selectedContact.icon, { size: 32 })}
                </div>
              </div>
              <div className="p-10 text-center space-y-6">
                <div>
                  <h3 className="text-2xl font-black text-slate-800">Connect via {selectedContact.label}</h3>
                  <p className="text-slate-400 text-sm mt-2">{selectedContact.desc}</p>
                </div>
                <div className="space-y-3">
                   <button 
                     onClick={handleStartConnection}
                     className="w-full py-5 rounded-2xl bg-slate-900 text-white font-bold flex items-center justify-center gap-3 hover:bg-blue-600 transition-colors shadow-xl"
                   >
                     {selectedContact.id === 'sos' ? 'Trigger SOS' : 'Start Connection'} <ArrowRight size={18}/>
                   </button>
                   <button onClick={() => setSelectedContact(null)} className="w-full py-5 text-slate-400 font-bold">Cancel</button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

/* --- MINI COMPONENTS --- */

const ContactCard = ({ icon, label, desc, color, bg, variant, onClick }) => (
    <motion.button 
        whileHover={{ scale: 1.05, y: -5 }} whileTap={{ scale: 0.95 }}
        onClick={onClick}
        className={`flex flex-col items-start p-7 rounded-[2.5rem] border transition-all text-left group h-full ${
            variant === 'emergency' 
            ? 'bg-red-500 shadow-2xl shadow-red-200 border-red-400 text-white' 
            : 'bg-white shadow-xl shadow-slate-200/40 border-white text-slate-700 hover:border-blue-100'
        }`}
    >
        <div className={`p-4 rounded-2xl mb-5 ${variant === 'emergency' ? 'bg-white/20 backdrop-blur-md' : bg}`}>
            {React.cloneElement(icon, { size: 24, className: variant === 'emergency' ? 'text-white' : color })}
        </div>
        <div className="space-y-1">
            <span className="text-[11px] font-black uppercase tracking-widest">{label}</span>
            <p className={`text-[10px] font-medium leading-none ${variant === 'emergency' ? 'text-white/70' : 'text-slate-400'}`}>{desc}</p>
        </div>
    </motion.button>
);

export default DriverHelpSupport;