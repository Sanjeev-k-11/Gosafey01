import React, { useState, useEffect, useContext, useRef, useMemo } from 'react';
import { AppContext } from '../context/AppContext';
import { 
  User, Send, CheckCircle, Search, 
  MessageSquare, Loader2, ShieldCheck, 
  Phone, Clock, AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';

const AdminDriverChatPanel = () => {
  const { authAxios } = useContext(AppContext);
  const [chats, setChats] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [reply, setReply] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const scrollRef = useRef(null);

  // 1. FETCH ALL ACTIVE DRIVER CHATS
  const fetchAllChats = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      // Backend must handle the role=driver filter and .populate('userId')
      const res = await authAxios.get('/support/driver-chats?role=driver');
      
      if (res.data.success) {
        setChats(res.data.chats);
        
        // SYNC OPEN CHAT
        if (selectedChat) {
          const freshData = res.data.chats.find(c => c._id === selectedChat._id);
          if (freshData) setSelectedChat(freshData);
        }
      }
    } catch (err) {
      console.error("Fetch Error:", err.response?.data || err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [selectedChat?.messages]);

  useEffect(() => {
    fetchAllChats();
    const interval = setInterval(() => fetchAllChats(true), 5000);
    return () => clearInterval(interval);
  }, [selectedChat?._id]);

  // 2. SEND REPLY
  const sendReply = async (e) => {
    e.preventDefault();
    if (!reply.trim() || !selectedChat || isSending) return;
    
    setIsSending(true);
    const textToSend = reply;
    setReply(""); 

    try {
      // Note: userId here is selectedChat.userId._id (the driver's id)
      const targetId = typeof selectedChat.userId === 'object' ? selectedChat.userId._id : selectedChat.userId;
      
      const res = await authAxios.post('/support/chat/sends', { 
        text: textToSend, 
        sender: 'admin', 
        userId: targetId
      });

      if (res.data.success) {
        setSelectedChat(prev => ({
          ...prev,
          messages: [...prev.messages, { sender: 'admin', text: textToSend, timestamp: new Date() }]
        }));
      }
    } catch (err) {
      toast.error("Failed to send reply");
      setReply(textToSend);
    } finally {
      setIsSending(false);
    }
  };

  // 3. RESOLVE
  const handleResolve = async () => {
    if (!selectedChat) return;
    const tid = toast.loading("Resolving Ticket...");
    try {
      const res = await authAxios.patch(`/support/resolve/${selectedChat._id}`);
      if (res.data.success) {
        toast.success("Resolved", { id: tid });
        setSelectedChat(null);
        fetchAllChats(true);
      }
    } catch (err) {
      toast.error("Error", { id: tid });
    }
  };

  const filteredChats = useMemo(() => {
    return chats.filter(c => {
        const name = c.userId?.fullName || "Unknown Driver";
        return name.toLowerCase().includes(searchTerm.toLowerCase());
    });
  }, [chats, searchTerm]);

  return (
    <div className="flex h-screen bg-[#F8FAFC] font-sans text-slate-900 overflow-hidden">
      
      {/* --- SIDEBAR --- */}
      <div className="w-80 md:w-[400px] bg-white border-r border-slate-100 flex flex-col shadow-xl z-20">
        <div className="p-8 border-b border-slate-50 space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-600 rounded-xl text-white shadow-lg shadow-blue-200">
                    <ShieldCheck size={20}/>
                </div>
                <h1 className="font-black text-xl tracking-tighter uppercase text-slate-800 italic">Partner Ops</h1>
            </div>
            <div className="px-3 py-1 bg-emerald-50 text-emerald-600 rounded-lg text-[9px] font-black uppercase tracking-widest">
                {chats.length} Active
            </div>
          </div>

          <div className="relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-blue-500 transition-colors" size={16} />
            <input 
              placeholder="Search Partner..." 
              className="w-full bg-slate-50 border border-transparent rounded-2xl p-4 pl-12 text-xs font-bold outline-none focus:bg-white focus:border-blue-100 transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar">
          {loading ? (
             <div className="p-20 text-center"><Loader2 className="animate-spin mx-auto text-blue-600" /></div>
          ) : (
            <AnimatePresence>
            {filteredChats.length === 0 ? (
               <div className="p-20 text-center space-y-3 opacity-30">
                  <AlertCircle className="mx-auto" size={40} />
                  <p className="text-[10px] font-black uppercase tracking-widest">No Active Tickets</p>
               </div>
            ) : (
              filteredChats.map(chat => (
                <motion.div 
                  layout
                  key={chat._id} 
                  onClick={() => setSelectedChat(chat)}
                  className={`p-6 cursor-pointer border-b border-slate-50 transition-all relative group ${
                    selectedChat?._id === chat._id ? 'bg-blue-50/50' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-4">
                     <div className="w-12 h-12 bg-slate-900 rounded-2xl flex items-center justify-center text-blue-400 font-black">
                        {chat.userId?.fullName?.[0] || "?"}
                     </div>
                     <div className="overflow-hidden flex-1">
                        <div className="flex justify-between items-center mb-1">
                           <p className="font-black text-xs uppercase text-slate-700 truncate">
                              {chat.userId?.fullName || "ID: ..." + (chat.userId?._id || chat.userId || "").toString().slice(-4)}
                           </p>
                           <p className="text-[9px] font-bold text-slate-300">
                              {new Date(chat.lastMessageAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                           </p>
                        </div>
                        <p className="text-[11px] text-slate-400 truncate font-medium">
                          {chat.messages[chat.messages.length - 1]?.text || "New ticket"}
                        </p>
                     </div>
                  </div>
                </motion.div>
              ))
            )}
            </AnimatePresence>
          )}
        </div>
      </div>

      {/* --- CHAT VIEW --- */}
      <div className="flex-1 flex flex-col bg-[#F8FAFC]">
        {selectedChat ? (
          <>
            <header className="p-6 bg-white/80 backdrop-blur-xl border-b border-slate-100 flex justify-between items-center shadow-sm z-10">
               <div className="flex items-center gap-5">
                  <div className="w-14 h-14 bg-blue-600 text-white rounded-[1.5rem] flex items-center justify-center">
                    <User size={28}/>
                  </div>
                  <div>
                    <h2 className="font-black text-lg uppercase tracking-tight text-slate-800 italic">
                        {selectedChat.userId?.fullName || "Partner Agent"}
                    </h2>
                    <p className="text-[10px] text-slate-400 font-bold uppercase flex items-center gap-1.5">
                       <Phone size={10} className="text-blue-500" /> {selectedChat.userId?.phone || "Phone Hidden"}
                    </p>
                  </div>
               </div>
               <button onClick={handleResolve} className="bg-slate-900 text-white px-8 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-emerald-600 transition-all">
                 Resolve Issue
               </button>
            </header>

            <div className="flex-1 p-10 overflow-y-auto space-y-8 bg-gradient-to-b from-white to-transparent">
               {selectedChat.messages.map((m, i) => (
                 <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} key={i} className={`flex ${m.sender === 'admin' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-lg p-6 rounded-[2.2rem] shadow-sm ${
                      m.sender === 'admin' ? 'bg-blue-600 text-white rounded-tr-none' : 'bg-white text-slate-800 rounded-tl-none border border-slate-100'
                    }`}>
                        <p className="text-sm font-semibold leading-relaxed">{m.text}</p>
                    </div>
                 </motion.div>
               ))}
               <div ref={scrollRef} />
            </div>

            <div className="p-8 bg-white border-t border-slate-100">
                <form onSubmit={sendReply} className="flex gap-4 items-center max-w-5xl mx-auto">
                    <input 
                        value={reply} 
                        onChange={e => setReply(e.target.value)}
                        placeholder="Type a secure response..."
                        className="flex-1 bg-slate-50 border border-slate-100 p-6 px-8 rounded-3xl outline-none font-bold text-sm"
                    />
                    <button disabled={!reply.trim() || isSending} className="bg-blue-600 p-6 rounded-3xl text-white shadow-xl shadow-blue-200">
                      {isSending ? <Loader2 className="animate-spin" /> : <Send size={24} />}
                    </button>
                </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-300">
            <MessageSquare size={60} className="opacity-10 mb-4" />
            <p className="font-black uppercase tracking-[0.5em] text-[10px]">Select Partner to Start</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDriverChatPanel;