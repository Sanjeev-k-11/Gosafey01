import React, { useState, useEffect, useContext, useMemo } from 'react';
import { AppContext } from '../context/AppContext';
import { 
  User, History, Search, ChevronRight, 
  CheckCircle2, Clock, Calendar, Smartphone, 
  Wallet, MessageSquare, ArrowLeft, Lock,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const AdminHistoryPanel = () => {
  const { authAxios } = useContext(AppContext);
  const [resolvedChats, setResolvedChats] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  const fetchHistory = async () => {
    try {
      const res = await authAxios.get('/support/admin/resolved-history');
      if (res.data.success) {
        setResolvedChats(res.data.chats);
      }
    } catch (err) {
      console.error("History Load Error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const filteredHistory = useMemo(() => {
    return resolvedChats.filter(c => 
      c.userId?.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.userId?.phone?.includes(searchTerm)
    );
  }, [resolvedChats, searchTerm]);

  if (loading) return (
    <div className="h-screen bg-white flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
    </div>
  );

  return (
    <div className="flex h-screen bg-[#FDFDFD] font-sans text-slate-900 overflow-hidden relative">
      
      {/* --- SIDEBAR: RESOLVED LIST --- */}
      {/* Hidden on mobile when a chat is selected */}
      <div className={`
        ${selectedChat ? 'hidden md:flex' : 'flex'} 
        w-full md:w-80 lg:w-96 bg-white border-r border-slate-100 flex-col z-20 shadow-sm
      `}>
        <div className="p-6 md:p-8 border-b border-slate-50 space-y-4">
          <div className="flex items-center gap-3">
             <div className="p-2 bg-emerald-500 text-white rounded-xl shadow-lg shadow-emerald-100">
                <CheckCircle2 size={20}/>
             </div>
             <h1 className="font-black text-lg md:text-xl italic uppercase tracking-tighter">Resolved Logs</h1>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-3 text-slate-300" size={16} />
            <input 
              placeholder="Search past users..." 
              className="w-full bg-slate-50 border-none rounded-xl p-3 pl-10 text-[11px] font-bold outline-none focus:ring-2 focus:ring-emerald-400 transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {filteredHistory.length === 0 ? (
            <div className="p-20 text-center opacity-20">
               <History size={40} className="mx-auto mb-2"/>
               <p className="text-[10px] font-black uppercase">No records</p>
            </div>
          ) : (
            filteredHistory.map(chat => (
              <div 
                key={chat._id} 
                onClick={() => setSelectedChat(chat)}
                className={`p-5 md:p-6 cursor-pointer border-b border-slate-50 transition-all ${
                  selectedChat?._id === chat._id ? 'bg-emerald-50/30 border-l-4 border-emerald-500' : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex justify-between items-start mb-1">
                   <p className="font-black text-xs uppercase text-slate-700">{chat.userId?.fullName}</p>
                   <p className="text-[8px] font-black text-slate-300 uppercase">
                      {new Date(chat.updatedAt).toLocaleDateString()}
                   </p>
                </div>
                <p className="text-[10px] text-slate-400 truncate">
                  Final: {chat.messages[chat.messages.length - 1]?.text}
                </p>
              </div>
            ))
          )}
        </div>
      </div>

      {/* --- MAIN CONTENT: READ-ONLY CHAT VIEW --- */}
      {/* Hidden on mobile if no chat is selected */}
      <div className={`
        ${!selectedChat ? 'hidden md:flex' : 'flex'} 
        flex-1 flex flex-col bg-white w-full
      `}>
        {selectedChat ? (
          <>
            <header className="p-4 md:p-8 bg-white border-b border-slate-100 flex justify-between items-center z-10 shadow-sm">
               <div className="flex items-center gap-3 md:gap-5">
                  {/* Back button for mobile */}
                  <button 
                    onClick={() => setSelectedChat(null)}
                    className="md:hidden p-2 -ml-2 hover:bg-slate-50 rounded-full"
                  >
                    <ArrowLeft size={20} />
                  </button>
                  
                  <div className="w-10 h-10 md:w-14 md:h-14 bg-slate-900 rounded-xl md:rounded-2xl flex items-center justify-center text-emerald-500 shadow-xl">
                    <User size={20} className="md:w-7 md:h-7"/>
                  </div>
                  <div>
                    <h2 className="font-black text-sm md:text-xl uppercase tracking-tight text-slate-800 truncate max-w-[150px] md:max-w-none">
                        {selectedChat.userId?.fullName}
                    </h2>
                    <p className="text-[8px] md:text-[10px] text-slate-400 font-bold uppercase tracking-widest flex items-center gap-2">
                        <Smartphone size={10}/> +91 {selectedChat.userId?.phone}
                    </p>
                  </div>
               </div>
               <div className="px-3 py-1.5 md:px-4 md:py-2 bg-emerald-500 text-white rounded-full text-[8px] md:text-[10px] font-black uppercase tracking-widest shadow-lg shadow-emerald-100">
                  <span className="hidden sm:inline">Case </span>Resolved
               </div>
            </header>

            <div className="flex-1 p-4 md:p-10 overflow-y-auto bg-[#FAFAFB] shadow-inner">
               <div className="max-w-3xl mx-auto space-y-6">
                  {selectedChat.messages.map((m, i) => (
                    <div key={i} className={`flex flex-col ${m.sender === 'admin' ? 'items-end' : 'items-start'}`}>
                       <p className="text-[8px] font-black text-slate-300 uppercase mb-2 px-2">
                          {m.sender === 'admin' ? 'Support Agent' : 'User'} • {new Date(m.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                       </p>
                       <div className={`p-4 md:p-6 rounded-2xl md:rounded-[2rem] shadow-sm max-w-[85%] md:max-w-lg ${
                         m.sender === 'admin' 
                         ? 'bg-slate-900 text-white rounded-tr-none' 
                         : 'bg-white text-slate-800 rounded-tl-none border border-slate-100'
                       }`}>
                           <p className="text-xs font-semibold leading-relaxed">{m.text}</p>
                       </div>
                    </div>
                  ))}
               </div>
            </div>

            <footer className="p-6 md:p-8 bg-white border-t border-slate-100 text-center">
               <div className="inline-flex items-center gap-3 px-4 py-2 md:px-6 md:py-3 bg-slate-50 rounded-2xl text-slate-400">
                  <Lock size={12} />
                  <p className="text-[8px] md:text-[10px] font-black uppercase tracking-widest">Archived & Locked</p>
               </div>
            </footer>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-200 bg-[#FAFAFB]">
             <div className="w-20 h-20 bg-white rounded-[2.5rem] flex items-center justify-center shadow-sm border border-slate-100 mb-6">
                <History size={40} className="opacity-10" />
             </div>
             <p className="font-black uppercase tracking-[0.4em] text-[10px] text-slate-300">Select records to view</p>
          </div>
        )}
      </div>

      {/* --- RIGHT SIDE: QUICK STATS --- */}
      {/* Hidden on mobile and tablets, only shows on large screens */}
      {selectedChat && (
        <div className="hidden lg:block w-72 bg-white border-l border-slate-100 p-8 space-y-8 z-20">
           <h3 className="font-black text-[10px] uppercase tracking-widest text-slate-400">User Summary</h3>
           
           <div className="space-y-4">
              <StatItem icon={Wallet} label="Wallet" value={`₹${selectedChat.userId?.walletBalance}`} />
              <StatItem icon={Calendar} label="Member" value={new Date(selectedChat.userId?.createdAt).getFullYear()} />
           </div>

           <div className="pt-8 border-t border-slate-50">
              <p className="text-[9px] font-black uppercase text-slate-400 tracking-widest mb-4">Internal Notes</p>
              <div className="p-4 bg-slate-50 rounded-2xl text-[10px] font-medium text-slate-500 italic leading-relaxed">
                 Ticket was automatically closed after 3 days of user inactivity. Verified resolution.
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

const StatItem = ({ icon: Icon, label, value }) => (
    <div className="flex items-center gap-4">
        <div className="p-3 bg-slate-50 rounded-xl text-slate-400">
            <Icon size={18} />
        </div>
        <div>
            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">{label}</p>
            <p className="text-xs font-bold text-slate-800 uppercase">{value}</p>
        </div>
    </div>
);

export default AdminHistoryPanel;