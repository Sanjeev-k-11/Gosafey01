import React, { useState, useEffect, useRef, useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ChevronLeft, Send, ShieldCheck, MoreVertical, 
  Phone, AlertOctagon, CreditCard, UserCircle, 
  HelpCircle, Loader2, MapPin, Wrench, History
} from 'lucide-react';
import { AppContext } from '../../context/AppContext';
import toast from 'react-hot-toast';

const DriverSupportChat = () => {
  const { driver, authAxios, isAuthLoading } = useContext(AppContext);
  const scrollRef = useRef(null);
  
  // States
  const [isTyping, setIsTyping] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);

  // Driver Specific Quick Queries
  const driverQueries = [
    { label: 'Earning Gap', icon: <CreditCard size={14}/>, dept: 'Finance' },
    { label: 'Pickup Issue', icon: <MapPin size={14}/>, dept: 'Trips' },
    { label: 'Vehicle Breakdown', icon: <Wrench size={14}/>, dept: 'Safety' },
    { label: 'Account Issue', icon: <UserCircle size={14}/>, dept: 'Account' },
    { label: 'Map Correction', icon: <History size={14}/>, dept: 'Technical' }
  ];

  const supportContacts = {
    Finance: { phone: "+91 1800-DRV-PAY", email: "finance@app.com", icon: <CreditCard size={16}/> },
    Safety: { phone: "112", email: "sos@app.com", icon: <AlertOctagon size={16}/> },
    Account: { phone: "+91 999-DRV-HELP", email: "partners@app.com", icon: <UserCircle size={16}/> },
    General: { phone: "+91 080-SUPPORT", email: "support@app.com", icon: <HelpCircle size={16}/> },
  };

  const syncMessages = async (showLoading = false) => {
    const token = localStorage.getItem("driverToken");
    if (!token) return;
    if (showLoading) setLoading(true);
    
    try {
      const res = await authAxios.get('/support/chat/history');
      if (res.data.success && res.data.chat) {
        const allMsgs = res.data.chat.messages || [];
        // Filter: Only last 3 days
        const threeDaysAgo = Date.now() - (3 * 24 * 60 * 60 * 1000);
        const filtered = allMsgs.filter(m => new Date(m.timestamp).getTime() > threeDaysAgo);
        setMessages(prev => {
  const localMsgs = prev.filter(m => m.isLocal);
  return [...filtered, ...localMsgs];
});

      }
    } catch (err) {
      console.error("Sync failure...");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isAuthLoading) {
      syncMessages(true);
      const interval = setInterval(() => syncMessages(false), 5000);
      return () => clearInterval(interval);
    }
  }, [isAuthLoading]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  const sendMessage = async (text, senderType = 'driver') => {
    if (!text.trim()) return;
    try {
      const res = await authAxios.post('/support/chat/send', { text, sender: senderType });
      if (res.data.success) syncMessages();
    } catch (err) {
      toast.error("Message not sent");
    }
  };

  const handleQuickAction = (q) => {
    sendMessage(`Issue: ${q.label}`);
    setIsTyping(true);
    
    // Simulated Bot Logic
    setTimeout(() => {
      setIsTyping(false);
      const dept = q.dept === 'Finance' || q.dept === 'Safety' ? q.dept : 'General';
      setMessages(prev => [...prev, {
        sender: 'support',
        text: `I've opened a priority ticket for your ${q.label}. You can also reach our ${q.dept} desk directly:`,
        type: 'contact_card',
        dept: q.dept,
        data: supportContacts[dept],
        timestamp: new Date(),
        isLocal: true  
      }]);
    }, 1500);
  };

  if (loading || isAuthLoading) return (
    <div className="h-screen bg-[#F8FAFC] flex flex-col items-center justify-center gap-4">
      <Loader2 className="animate-spin text-blue-600" size={32} />
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Securing Support Line...</p>
    </div>
  );

  return (
    <div className="h-screen bg-[#F8FAFC] flex flex-col font-sans text-slate-900 overflow-hidden">
      
      {/* --- HEADER --- */}
      <header className="p-6 bg-white/80 backdrop-blur-xl border-b border-slate-100 flex items-center justify-between shadow-sm sticky top-0 z-30">
        <div className="flex items-center gap-4">
           <button onClick={() => window.history.back()} className="p-2 hover:bg-slate-50 rounded-xl transition-all text-slate-400">
              <ChevronLeft size={24}/>
           </button>
           <div className="relative">
              <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-blue-200">
                <ShieldCheck size={26}/>
              </div>
              <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 border-[3px] border-white rounded-full animate-pulse"></div>
           </div>
           <div>
              <h2 className="text-sm font-black uppercase tracking-tight text-slate-800">Partner Support</h2>
              <p className="text-[10px] text-emerald-500 font-bold uppercase tracking-widest flex items-center gap-1">
                Live & Encrypted
              </p>
           </div>
        </div>
        <button className="p-2 text-slate-300"><MoreVertical size={20}/></button>
      </header>

      {/* --- CHAT AREA --- */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-gradient-to-b from-transparent to-white/50">
         
         <div className="text-center">
            <span className="text-[9px] font-bold uppercase bg-white/80 backdrop-blur-md border border-slate-100 text-slate-400 px-4 py-1.5 rounded-full shadow-sm">
                Chat History: 3 Days
            </span>
         </div>

         {messages.length === 0 && (
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="bg-white/80 backdrop-blur-xl p-7 rounded-[2.5rem] border border-white max-w-[90%] shadow-xl shadow-slate-200/50">
                <p className="text-xs font-bold leading-relaxed text-slate-600">
                    Welcome back, Captain {driver?.fullName?.split(' ')[0]}. Select an issue below or type a message to start a live session.
                </p>
            </motion.div>
         )}

         {messages.map((msg, i) => (
           <div key={i} className={`flex flex-col ${msg.sender === 'driver' ? 'items-end' : 'items-start'}`}>
              {msg.type === 'contact_card' ? (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-white border border-blue-50 rounded-[2.5rem] p-6 w-full max-w-[280px] shadow-2xl shadow-blue-500/5 space-y-4">
                   <div className="flex items-center gap-3 border-b border-slate-50 pb-3">
                      <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">{msg.data.icon}</div>
                      <h4 className="text-[10px] font-black uppercase text-slate-400">{msg.dept} Desk</h4>
                   </div>
                   <div className="space-y-2">
                      <a href={`tel:${msg.data.phone}`} className="flex items-center justify-center gap-3 p-4 bg-blue-600 rounded-2xl text-white font-black text-[10px] uppercase tracking-widest shadow-lg shadow-blue-200">
                        <Phone size={14} /> Dial Support
                      </a>
                   </div>
                </motion.div>
              ) : (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                  className={`max-w-[85%] p-5 rounded-[2.2rem] shadow-sm ${
                    msg.sender === 'driver' 
                    ? 'bg-slate-900 text-white rounded-tr-none shadow-xl shadow-slate-200' 
                    : 'bg-white/80 backdrop-blur-md text-slate-800 rounded-tl-none border border-white shadow-xl shadow-slate-100'
                  }`}
                >
                   <p className="text-xs font-semibold leading-relaxed">{msg.text}</p>
                   <div className={`text-[8px] mt-2 font-black uppercase flex justify-end opacity-30`}>
                      {msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Now'}
                   </div>
                </motion.div>
              )}
           </div>
         ))}

         {isTyping && (
           <div className="flex items-center gap-3">
             <div className="w-8 h-8 bg-blue-50 rounded-full flex items-center justify-center border border-blue-100">
                <Loader2 size={12} className="animate-spin text-blue-600" />
             </div>
             <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">Agent Syncing...</span>
           </div>
         )}
         <div ref={scrollRef} />
      </div>

      {/* --- QUICK ACTION CHIPS --- */}
      <div className="bg-white border-t border-slate-50 pt-4">
        <div className="flex gap-3 overflow-x-auto px-6 pb-2 no-scrollbar">
            {driverQueries.map((q) => (
                <button 
                    key={q.label}
                    onClick={() => handleQuickAction(q)}
                    className="flex items-center gap-2 whitespace-nowrap px-5 py-3 bg-slate-50 border border-slate-100 text-slate-600 rounded-full text-[10px] font-black uppercase tracking-tight hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-all active:scale-95"
                >
                    {q.icon} {q.label}
                </button>
            ))}
        </div>
      </div>

      {/* --- INPUT AREA --- */}
      <footer className="p-6 bg-white">
         <form 
           onSubmit={(e) => { e.preventDefault(); sendMessage(input); setInput(""); }} 
           className="relative max-w-3xl mx-auto flex items-center gap-3"
          >
            <div className="flex-1 relative">
                <input 
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Tell us about the issue..."
                  className="w-full bg-slate-50 border border-slate-100 rounded-[2rem] p-5 pr-14 font-bold text-xs outline-none focus:ring-4 focus:ring-blue-500/5 focus:bg-white transition-all shadow-inner"
                />
                <button 
                  type="submit"
                  disabled={!input.trim()}
                  className={`absolute right-2 top-2 p-3.5 rounded-full transition-all ${input.trim() ? 'bg-blue-600 text-white shadow-xl shadow-blue-200' : 'bg-slate-200 text-slate-400 cursor-not-allowed'}`}
                >
                   <Send size={20} />
                </button>
            </div>
         </form>
         <div className="flex justify-center items-center gap-2 mt-5 opacity-30">
            <ShieldCheck size={12} className="text-blue-600" />
            <p className="text-[8px] font-black uppercase tracking-[0.3em]">End-to-End Encrypted Partner Support</p>
         </div>
      </footer>
    </div>
  );
};

export default DriverSupportChat;