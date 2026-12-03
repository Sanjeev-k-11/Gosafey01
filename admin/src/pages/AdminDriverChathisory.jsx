import React, { useState, useEffect, useContext, useRef, useMemo } from 'react';
import { AppContext } from '../context/AppContext';
import { 
  User, Send, Search, MessageSquare, Loader2, 
  History, Phone, AlertCircle, Clock, Shield
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';

const AdminDriverChatHistory = () => {
  const { authAxios } = useContext(AppContext);
  const [chats, setChats] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [reply, setReply] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const scrollRef = useRef(null);

  // 1. FETCH ONLY RESOLVED DRIVER CHATS
  const fetchHistory = async () => {
    setLoading(true);
    try {
      // Calls the driver-specific resolved endpoint
      const res = await authAxios.get('/support/resolved-chats');
      
      if (res.data.success) {
        setChats(res.data.chats);
      }
    } catch (err) {
      console.error("Fetch History Error:", err.response?.data || err.message);
      toast.error("Failed to load history");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [selectedChat?.messages]);

  // 2. SEND REPLY (To reopen or follow up)
  const sendReply = async (e) => {
    e.preventDefault();
    if (!reply.trim() || !selectedChat || isSending) return;
    
    setIsSending(true);
    const textToSend = reply;
    setReply(""); 

    try {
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
        toast.success("Follow-up sent. Ticket moved to Active.");
        // Refresh history to remove this chat from the "Resolved" list as it is now active
        fetchHistory();
        setSelectedChat(null);
      }
    } catch (err) {
      toast.error("Failed to send reply");
      setReply(textToSend);
    } finally {
      setIsSending(false);
    }
  };

  const filteredChats = useMemo(() => {
    return chats.filter(c => {
        const name = c.userId?.fullName || "";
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
                <div className="p-2 bg-slate-900 rounded-xl text-white">
                    <History size={20}/>
                </div>
                <div>
                    <h1 className="font-black text-lg tracking-tighter uppercase text-slate-800 italic leading-none">Driver History</h1>
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">Resolved Tickets</p>
                </div>
            </div>
            <div className="bg-emerald-50 text-emerald-600 px-2 py-1 rounded text-[10px] font-black uppercase">
                {chats.length} Total
            </div>
          </div>

          <div className="relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-blue-500 transition-colors" size={16} />
            <input 
              placeholder="Search Partner Name..." 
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
                  <p className="text-[10px] font-black uppercase tracking-widest">No Driver History Found</p>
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
                     <div className="w-12 h-12 bg-slate-200 rounded-2xl flex items-center justify-center text-slate-600 font-black text-lg">
                        {chat.userId?.fullName?.[0] || "D"}
                     </div>
                     <div className="overflow-hidden flex-1">
                        <div className="flex justify-between items-center mb-1">
                           <p className="font-black text-xs uppercase text-slate-700 truncate">
                              {chat.userId?.fullName || "Partner"}
                           </p>
                           <p className="text-[9px] font-bold text-slate-300">
                              {new Date(chat.updatedAt).toLocaleDateString()}
                           </p>
                        </div>
                        <p className="text-[11px] text-slate-400 truncate font-medium italic">
                          Closed: {chat.messages[chat.messages.length - 1]?.text || "No content"}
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

      {/* --- LOG VIEW --- */}
      <div className="flex-1 flex flex-col bg-[#F8FAFC]">
        {selectedChat ? (
          <>
            <header className="p-6 bg-white/80 backdrop-blur-xl border-b border-slate-100 flex justify-between items-center shadow-sm z-10">
               <div className="flex items-center gap-5">
                  <div className="w-14 h-14 bg-slate-900 text-white rounded-[1.5rem] flex items-center justify-center">
                    <Shield size={28}/>
                  </div>
                  <div>
                    <h2 className="font-black text-lg uppercase tracking-tight text-slate-800 italic">
                        {selectedChat.userId?.fullName}
                    </h2>
                    <div className="flex gap-4">
                        <p className="text-[10px] text-slate-400 font-bold uppercase flex items-center gap-1.5">
                            <Phone size={10} className="text-blue-500" /> {selectedChat.userId?.phone}
                        </p>
                        <span className="text-[9px] bg-emerald-100 px-2 py-0.5 rounded-lg text-emerald-600 font-black uppercase tracking-tighter flex items-center gap-1">
                           <Clock size={8} /> Resolved on {new Date(selectedChat.updatedAt).toLocaleDateString()}
                        </span>
                    </div>
                  </div>
               </div>
            </header>

            <div className="flex-1 p-10 overflow-y-auto space-y-8 bg-gradient-to-b from-white to-transparent">
               {selectedChat.messages.map((m, i) => (
                 <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} key={i} className={`flex ${m.sender === 'admin' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-lg p-6 rounded-[2.2rem] shadow-sm ${
                      m.sender === 'admin' ? 'bg-blue-600 text-white rounded-tr-none' : 'bg-white text-slate-800 rounded-tl-none border border-slate-100'
                    }`}>
                        <p className="text-sm font-semibold leading-relaxed">{m.text}</p>
                        <p className={`text-[8px] mt-2 opacity-50 font-bold ${m.sender === 'admin' ? 'text-right' : 'text-left'}`}>
                            {new Date(m.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                        </p>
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
                        placeholder="Type follow-up to reopen this ticket..."
                        className="flex-1 bg-slate-50 border border-slate-100 p-6 px-8 rounded-3xl outline-none font-bold text-sm"
                    />
                    <button disabled={!reply.trim() || isSending} className="bg-slate-900 p-6 rounded-3xl text-white shadow-xl">
                      {isSending ? <Loader2 className="animate-spin" /> : <Send size={24} />}
                    </button>
                </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-300">
            <div className="w-24 h-24 bg-slate-100 rounded-full flex items-center justify-center mb-6">
                <History size={40} className="opacity-20" />
            </div>
            <p className="font-black uppercase tracking-[0.5em] text-[10px]">Select Log to View Details</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDriverChatHistory;