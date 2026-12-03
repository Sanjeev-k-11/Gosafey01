import React, { useState, useEffect, useRef, useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ChevronLeft, Send, ShieldCheck, MoreVertical, 
  Phone, Mail, AlertOctagon, CreditCard, UserCircle, 
  HelpCircle, Loader2, Sparkles
} from 'lucide-react';
import { AppContext } from '../../context/AppContext';
import toast from 'react-hot-toast';

const SupportChat = () => {
  const { user, authAxios, isAuthLoading } = useContext(AppContext);
  const scrollRef = useRef(null);
  
  // UI States
  const [isTyping, setIsTyping] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);

  const queries = [
    { label: 'Payment Issue', icon: <CreditCard size={14}/> },
    { label: 'Safety & SOS', icon: <AlertOctagon size={14}/> },
    { label: 'Ride Delayed', icon: <HelpCircle size={14}/> },
    { label: 'Driver Behavior', icon: <UserCircle size={14}/> },
    { label: 'App Crash', icon: <ShieldCheck size={14}/> }
  ];

  const contacts = {
    Safety: { phone: "+91 112-SAFE-00", email: "emergency@rapido.com", icon: <AlertOctagon size={16}/> },
    Payments: { phone: "+91 1800-PAY-99", email: "finance@rapido.com", icon: <CreditCard size={16}/> },
    Account: { phone: "+91 999-USER-11", email: "accounts@rapido.com", icon: <UserCircle size={16}/> },
    General: { phone: "+91 080-HELP-55", email: "support@rapido.com", icon: <HelpCircle size={16}/> },
  };

  // 1. SYNC & FILTER LOGIC (Hides messages older than 3 days)
  const syncMessages = async (showLoading = false) => {
    const token = localStorage.getItem("userToken") || localStorage.getItem("driverToken");
    if (!token) return;
    if (showLoading) setLoading(true);
    
    try {
      const res = await authAxios.get('/support/chat/history', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success && res.data.chat) {
        const allMsgs = res.data.chat.messages || [];
        
        // --- FRONTEND FILTER: 3 DAYS (259,200,000 ms) ---
        const threeDaysAgo = Date.now() - (3 * 24 * 60 * 60 * 1000);
        const filtered = allMsgs.filter(m => new Date(m.timestamp).getTime() > threeDaysAgo);
        
        setMessages(filtered);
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
      const interval = setInterval(() => syncMessages(false), 4000);
      return () => clearInterval(interval);
    }
  }, [isAuthLoading]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  // 2. SEND MESSAGE
  const sendMessage = async (text, senderType = 'user') => {
    const token = localStorage.getItem("userToken") || localStorage.getItem("driverToken");
    if (!text.trim()) return;

    try {
      const res = await authAxios.post('/support/chat/send', 
        { text, sender: senderType },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data.success) syncMessages();
    } catch (err) {
      toast.error("Network Error");
    }
  };

  const handleOptionClick = (option) => {
    sendMessage(`Inquiry: ${option}`);
    setIsTyping(true);
    setTimeout(() => {
      setIsTyping(false);
      let dept = "General";
      if (option.includes('Payment')) dept = "Payments";
      if (option.includes('Safety')) dept = "Safety";
      
      setMessages(prev => [...prev, {
        sender: 'bot',
        text: `Logged your request for ${option}. Contact ${dept} directly if urgent:`,
        type: 'contact_card',
        dept: dept,
        data: contacts[dept],
        timestamp: new Date()
      }]);
    }, 1000);
  };

  const onTextSubmit = (e) => {
    e.preventDefault();
    sendMessage(input);
    setInput("");
  };

  if (loading || isAuthLoading) return (
    <div className="h-screen bg-white flex flex-col items-center justify-center gap-4">
      <Loader2 className="animate-spin text-amber-500" size={32} />
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Establishing Secure Line...</p>
    </div>
  );

  return (
    <div className="h-screen bg-[#FDFDFD] flex flex-col font-sans text-slate-900">
      
      {/* HEADER */}
      <header className="p-6 bg-white border-b border-slate-100 flex items-center justify-between shadow-sm sticky top-0 z-20">
        <div className="flex items-center gap-4">
           <button onClick={() => window.history.back()} className="p-2 hover:bg-slate-50 rounded-xl transition-all text-slate-400">
              <ChevronLeft size={24}/>
           </button>
           <div className="relative">
              <div className="w-12 h-12 bg-slate-900 rounded-[1.2rem] flex items-center justify-center text-amber-500 shadow-xl">
                <ShieldCheck size={26}/>
              </div>
              <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 border-4 border-white rounded-full"></div>
           </div>
           <div>
              <h2 className="text-sm font-black uppercase tracking-tight text-slate-800">Safety Desk</h2>
              <p className="text-[10px] text-emerald-500 font-bold uppercase tracking-widest flex items-center gap-1">
                <div className="w-1 h-1 bg-emerald-500 rounded-full animate-pulse"/> Live
              </p>
           </div>
        </div>
        <button className="p-2 text-slate-200"><MoreVertical size={20}/></button>
      </header>

      {/* CHAT AREA */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
         {/* System Note */}
         <div className="text-center">
            <span className="text-[8px] font-black uppercase bg-slate-100 text-slate-400 px-3 py-1 rounded-full tracking-widest">
                Messages older than 3 days are auto-deleted
            </span>
         </div>

         {messages.length === 0 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-white p-6 rounded-[2rem] border border-slate-100 max-w-[85%] shadow-sm">
                <p className="text-xs font-semibold leading-relaxed text-slate-500">
                    Hello {user?.fullName?.split(' ')[0]}! How can we help you today? Select a query below or type your issue.
                </p>
            </motion.div>
         )}

         {messages.map((msg, i) => (
           <div key={i} className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}>
              {msg.type === 'contact_card' ? (
                <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="bg-white border border-slate-100 rounded-[2.5rem] p-6 w-full max-w-[280px] shadow-xl space-y-4">
                   <div className="flex items-center gap-3 border-b border-slate-50 pb-3">
                      <div className="p-2 bg-slate-900 text-amber-500 rounded-xl">{msg.data.icon}</div>
                      <h4 className="text-[10px] font-black uppercase text-slate-400">{msg.dept} Help</h4>
                   </div>
                   <div className="space-y-2">
                      <a href={`tel:${msg.data.phone}`} className="flex items-center justify-center gap-3 p-4 bg-emerald-50 rounded-2xl text-emerald-700 font-black text-[10px] uppercase tracking-widest"><Phone size={14} /> Call Now</a>
                   </div>
                </motion.div>
              ) : (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                  className={`max-w-[85%] p-5 rounded-[2rem] shadow-sm ${
                    msg.sender === 'user' 
                    ? 'bg-slate-900 text-white rounded-tr-none shadow-slate-200' 
                    : 'bg-white text-slate-800 rounded-tl-none border border-slate-100 shadow-slate-50'
                  }`}
                >
                   <p className="text-xs font-semibold leading-relaxed">{msg.text}</p>
                   <p className={`text-[7px] mt-2 font-black uppercase opacity-30`}>
                      {msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now'}
                   </p>
                </motion.div>
              )}
           </div>
         ))}

         {isTyping && (
           <div className="flex items-center gap-2 text-slate-300">
             <div className="w-8 h-8 bg-white border border-slate-100 rounded-full flex items-center justify-center">
                <Loader2 size={12} className="animate-spin text-amber-500" />
             </div>
             <span className="text-[9px] font-black uppercase tracking-widest">Bot Syncing...</span>
           </div>
         )}
         <div ref={scrollRef} />
      </div>

      {/* --- PERMANENT QUERY BAR --- */}
      <div className="bg-white border-t border-slate-100 pt-4">
        <div className="flex gap-2 overflow-x-auto px-6 pb-2 no-scrollbar">
            {queries.map((q) => (
                <button 
                    key={q.label}
                    onClick={() => handleOptionClick(q.label)}
                    className="flex items-center gap-2 whitespace-nowrap px-4 py-2.5 bg-slate-50 border border-slate-100 text-slate-600 rounded-full text-[10px] font-black uppercase tracking-tight hover:bg-amber-500 hover:text-white hover:border-amber-500 transition-all active:scale-95 shadow-sm"
                >
                    {q.icon} {q.label}
                </button>
            ))}
        </div>
      </div>

      {/* --- INPUT AREA --- */}
      <footer className="p-6 bg-white sticky bottom-0">
         <form onSubmit={onTextSubmit} className="relative max-w-2xl mx-auto">
            <input 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Describe your problem here..."
              className="w-full bg-slate-50 border-none rounded-[1.8rem] p-5 pr-16 font-bold text-xs outline-none focus:ring-2 focus:ring-amber-400 transition-all shadow-inner"
            />
            <button 
              type="submit"
              disabled={!input.trim()}
              className={`absolute right-2 top-2 p-3.5 rounded-full shadow-lg transition-all active:scale-90 ${input.trim() ? 'bg-amber-500 text-slate-900 shadow-amber-200' : 'bg-slate-100 text-slate-300 cursor-not-allowed shadow-none'}`}
            >
               <Send size={20} fill="currentColor" />
            </button>
         </form>
         <div className="flex justify-center items-center gap-2 mt-4 opacity-30">
            <ShieldCheck size={10} />
            <p className="text-[8px] font-black uppercase tracking-[0.3em]">End-to-End Encrypted Support</p>
         </div>
      </footer>
    </div>
  );
};

export default SupportChat;