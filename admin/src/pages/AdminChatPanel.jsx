import React, { useState, useEffect, useContext, useRef, useMemo } from 'react';
import { AppContext } from '../context/AppContext';
import { User, Send, CheckCircle, Clock, Search, MoreVertical, MessageCircle } from 'lucide-react';
import toast from 'react-hot-toast';

const AdminChatPanel = () => {
  const { authAxios } = useContext(AppContext);
  const [chats, setChats] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [reply, setReply] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [isSending, setIsSending] = useState(false);
  const scrollRef = useRef(null);

  // 1. FETCH ALL ACTIVE CHATS
  const fetchAllChats = async () => {
    try {
      const res = await authAxios.get('/support/active-chats');
      if (res.data.success) {
        setChats(res.data.chats);
        
        // SYNC ACTIVE WINDOW: If an admin has a chat open, 
        // find that same chat in the new list and update the messages state
        if (selectedChat) {
          const freshData = res.data.chats.find(c => c._id === selectedChat._id);
          if (freshData) {
            setSelectedChat(freshData);
          }
        }
      }
    } catch (err) {
      console.error("Polling Error:", err);
    }
  };

  // Auto-scroll to bottom
  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [selectedChat?.messages]);

  // Polling logic: Refresh list every 5 seconds
  useEffect(() => {
    fetchAllChats();
    const interval = setInterval(fetchAllChats, 5000);
    return () => clearInterval(interval);
  }, [selectedChat?._id]); // Reset interval if user changes

  // 2. SEND REPLY
  const sendReply = async (e) => {
    e.preventDefault();
    if (!reply.trim() || !selectedChat || isSending) return;
    
    setIsSending(true);
    const textToSend = reply;
    setReply(""); // Clear input immediately for better UX

    try {
      const res = await authAxios.post('/support/chat/sends', { 
        text: textToSend, 
        sender: 'admin', 
        userId: selectedChat.userId._id 
      });

      if (res.data.success) {
        // Optimistic Update: Add message to UI instantly
        setSelectedChat(prev => ({
          ...prev,
          messages: [...prev.messages, { sender: 'admin', text: textToSend, timestamp: new Date() }]
        }));
      }
    } catch (err) {
      toast.error("Failed to send message");
      setReply(textToSend); // Restore text on failure
    } finally {
      setIsSending(false);
    }
  };

  // 3. RESOLVE CHAT (Close the ticket)
  const handleResolve = async () => {
    if (!selectedChat) return;
    const tid = toast.loading("Closing ticket...");
    try {
      const res = await authAxios.patch(`/support/resolve/${selectedChat._id}`);
      if (res.data.success) {
        toast.success("Chat Resolved & Closed", { id: tid });
        setSelectedChat(null);
        fetchAllChats();
      }
    } catch (err) {
      toast.error("Error resolving chat", { id: tid });
    }
  };

  // Memoized filter for performance
  const filteredChats = useMemo(() => {
    return chats.filter(c => 
      c.userId?.fullName?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [chats, searchTerm]);

  return (
    <div className="flex h-screen bg-[#F8F9FA] font-sans text-slate-900 overflow-hidden">
      
      {/* --- SIDEBAR --- */}
      <div className="w-80 md:w-96 bg-white border-r border-slate-200 flex flex-col">
        <div className="p-6 border-b border-slate-50 space-y-4">
          <div className="flex items-center gap-2 text-amber-500">
            <MessageCircle size={24} fill="currentColor" className="opacity-20" />
            <h1 className="font-black text-xl italic tracking-tighter uppercase text-slate-900">Support Inbox</h1>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-3.5 text-slate-300" size={16} />
            <input 
              placeholder="Search by name..." 
              className="w-full bg-slate-50 border-none rounded-xl p-3.5 pl-10 text-xs font-bold outline-none focus:ring-2 focus:ring-amber-400 transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {filteredChats.length === 0 ? (
             <div className="p-10 text-center text-slate-300 text-[10px] font-black uppercase tracking-widest">No active requests</div>
          ) : (
            filteredChats.map(chat => (
              <div 
                key={chat._id} 
                onClick={() => setSelectedChat(chat)}
                className={`p-6 cursor-pointer border-b border-slate-50 transition-all relative ${
                  selectedChat?._id === chat._id ? 'bg-amber-50/50 border-l-4 border-amber-500' : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-4">
                   <div className="w-10 h-10 bg-slate-900 rounded-xl flex items-center justify-center text-amber-500 font-black">
                      {chat.userId?.fullName?.[0]}
                   </div>
                   <div className="overflow-hidden flex-1">
                      <div className="flex justify-between items-center">
                         <p className="font-black text-xs uppercase truncate text-slate-700">{chat.userId?.fullName}</p>
                         <p className="text-[8px] font-black text-slate-300">{new Date(chat.lastMessageAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                      </div>
                      <p className="text-[10px] text-slate-400 truncate mt-1">
                        {chat.messages[chat.messages.length - 1]?.text || "New Request"}
                      </p>
                   </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* --- MAIN CHAT WINDOW --- */}
      <div className="flex-1 flex flex-col bg-white">
        {selectedChat ? (
          <>
            <header className="p-6 bg-white border-b border-slate-100 flex justify-between items-center shadow-sm z-10">
               <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-amber-500 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-amber-100">
                    <User size={24}/>
                  </div>
                  <div>
                    <h2 className="font-black uppercase tracking-tight text-slate-800">{selectedChat.userId?.fullName}</h2>
                    <p className="text-[10px] text-emerald-500 font-bold uppercase tracking-widest flex items-center gap-1">
                        <div className="w-1 h-1 bg-emerald-500 rounded-full animate-pulse" /> +91 {selectedChat.userId?.phone}
                    </p>
                  </div>
               </div>
               <button 
                  onClick={handleResolve}
                  className="bg-slate-900 text-white px-6 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl active:scale-95 transition-all flex items-center gap-2"
                >
                  <CheckCircle size={16} className="text-emerald-400"/> Resolve Chat
               </button>
            </header>

            <div className="flex-1 p-8 overflow-y-auto space-y-6 bg-[#FAFAFB] shadow-inner">
               {selectedChat.messages.map((m, i) => (
                 <div key={i} className={`flex ${m.sender === 'admin' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-md p-5 rounded-[2rem] shadow-sm ${
                      m.sender === 'admin' 
                      ? 'bg-slate-900 text-white rounded-tr-none' 
                      : 'bg-white text-slate-800 rounded-tl-none border border-slate-100'
                    }`}>
                        <p className="text-xs font-semibold leading-relaxed">{m.text}</p>
                        <p className={`text-[7px] mt-2 font-black uppercase ${m.sender === 'admin' ? 'text-slate-400' : 'text-slate-300'}`}>
                           {new Date(m.timestamp).toLocaleTimeString()}
                        </p>
                    </div>
                 </div>
               ))}
               <div ref={scrollRef} />
            </div>

            <form onSubmit={sendReply} className="p-6 bg-white border-t border-slate-100 flex gap-4 items-center">
               <input 
                value={reply} 
                onChange={e => setReply(e.target.value)}
                placeholder="Write your response..."
                className="flex-1 bg-slate-50 p-5 rounded-2xl outline-none font-bold text-xs focus:ring-2 focus:ring-amber-400 transition-all border-none"
               />
               <button 
                disabled={!reply.trim()}
                className="bg-amber-500 p-5 rounded-2xl text-slate-900 shadow-xl shadow-amber-100 active:scale-90 transition-all disabled:opacity-50 disabled:grayscale"
               >
                  <Send size={20} fill="currentColor"/>
               </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-200 bg-[#FAFAFB]">
            <div className="w-24 h-24 bg-white rounded-[2.5rem] flex items-center justify-center shadow-sm border border-slate-100 mb-4">
               <MessageCircle size={40} className="opacity-10"/>
            </div>
            <p className="font-black uppercase tracking-[0.4em] text-[10px]">Select a user to chat</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminChatPanel;