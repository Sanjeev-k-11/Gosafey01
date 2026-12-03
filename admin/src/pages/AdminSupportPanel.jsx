import React, { useState, useEffect, useContext } from 'react';
import { AppContext } from '../context/AppContext';
import { 
  AlertCircle, CheckCircle, Car, User, 
  ChevronRight, X, Loader2, Calendar, Mail, 
  ChevronLeft, MessageSquare 
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';

const AdminSupportPanel = () => {
  const { authAxios } = useContext(AppContext);
  const [tickets, setTickets] = useState([]);
  const [filter, setFilter] = useState('open');
  const [loading, setLoading] = useState(true);
  
  // Pagination States
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 1, total: 0 });

  // Modal State
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [adminNote, setAdminNote] = useState("");
  const [resolving, setResolving] = useState(false);

  const fetchTickets = async () => {
    setLoading(true);
    try {
      const res = await authAxios.get(`/support/admin/all?status=${filter}&page=${page}&limit=6`);
      if (res.data.success) {
        setTickets(res.data.tickets);
        setPagination(res.data.pagination);
      }
    } catch (e) { toast.error("Sync Error"); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchTickets(); }, [filter, page]);

  const handleResolve = async () => {
    if (!adminNote) return toast.error("Write a response first");
    setResolving(true);
    try {
      const res = await authAxios.patch(`/support/admin/resolve/${selectedTicket._id}`, { notes: adminNote });
      if (res.data.success) {
        toast.success("Resolved Successfully");
        setSelectedTicket(null);
        setAdminNote("");
        fetchTickets();
      }
    } catch (e) { toast.error("Failed to resolve"); }
    finally { setResolving(false); }
  };

  return (
    <div className="min-h-screen bg-[#FDFDFD] text-slate-900 pb-32 font-sans overflow-x-hidden">
      <div className="max-w-5xl mx-auto p-6 space-y-8">
        
        {/* HEADER */}
        <header className="pt-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
           <div className="space-y-1">
              <h1 className="text-3xl font-black italic tracking-tighter uppercase">Support Inbox</h1>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{pagination.total} Total Issues</p>
           </div>
           <div className="bg-slate-100 p-1 rounded-2xl flex border border-slate-200">
              {['open', 'resolved'].map(t => (
                <button 
                  key={t} onClick={() => { setFilter(t); setPage(1); }}
                  className={`px-6 py-2 rounded-xl text-[10px] font-black uppercase transition-all ${filter === t ? 'bg-white text-slate-900 shadow-md' : 'text-slate-400 hover:bg-slate-50'}`}
                >
                  {t}
                </button>
              ))}
           </div>
        </header>

        {/* COMPACT TICKETS LIST */}
        <div className="bg-white rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.02)] border border-slate-100 overflow-hidden divide-y divide-slate-50">
           {loading ? (
             <div className="p-20 text-center"><Loader2 className="animate-spin text-amber-500 mx-auto" /></div>
           ) : tickets.length === 0 ? (
             <div className="p-20 text-center opacity-30 text-xs font-black uppercase tracking-widest">No results</div>
           ) : (
             tickets.map(ticket => (
               <motion.div 
                layout initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                key={ticket._id} 
                onClick={() => setSelectedTicket(ticket)}
                className="p-5 flex items-center justify-between hover:bg-slate-50 cursor-pointer transition-colors group"
               >
                  <div className="flex items-center gap-5 flex-1 overflow-hidden">
                     <div className={`p-3 rounded-2xl ${ticket.status === 'open' ? 'bg-amber-50 text-amber-500' : 'bg-emerald-50 text-emerald-500'}`}>
                        {ticket.status === 'open' ? <AlertCircle size={18}/> : <CheckCircle size={18}/>}
                     </div>
                     <div className="overflow-hidden">
                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">{ticket.category}</p>
                        <h4 className="font-bold text-sm text-slate-800 truncate uppercase tracking-tight">{ticket.subject}</h4>
                     </div>
                  </div>

                  <div className="hidden md:flex items-center gap-10 flex-1 justify-center">
                    <div className="flex items-center gap-2">
                       <User size={14} className="text-slate-300"/>
                       <p className="text-[10px] font-black uppercase text-slate-500 truncate w-32">{ticket.userId?.fullName}</p>
                    </div>
                    <div className="flex items-center gap-2">
                       <Calendar size={14} className="text-slate-300"/>
                       <p className="text-[10px] font-black uppercase text-slate-500">{new Date(ticket.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>

                  <ChevronRight size={18} className="text-slate-200 group-hover:text-amber-500 transition-all group-hover:translate-x-1" />
               </motion.div>
             ))
           )}
        </div>

        {/* PAGINATION BAR */}
        {!loading && pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-6">
                <button 
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                  className="px-4 py-2 bg-white border border-slate-100 rounded-xl text-xs font-bold text-slate-400 hover:bg-slate-50 disabled:opacity-50 transition-all"
                >
                    <ChevronLeft size={16}/>
                </button>
                
                {[...Array(pagination.totalPages)].map((_, i) => (
                    <button 
                        key={i}
                        onClick={() => setPage(i + 1)}
                        className={`w-10 h-10 rounded-xl text-xs font-black transition-all ${page === i + 1 ? 'bg-amber-500 text-white shadow-lg shadow-amber-100' : 'bg-white border border-slate-100 text-slate-400 hover:bg-slate-50'}`}
                    >
                        {i + 1}
                    </button>
                ))}

                <button 
                  disabled={page === pagination.totalPages}
                  onClick={() => setPage(page + 1)}
                  className="px-4 py-2 bg-white border border-slate-100 rounded-xl text-xs font-bold text-slate-400 hover:bg-slate-50 disabled:opacity-50 transition-all"
                >
                    <ChevronRight size={16}/>
                </button>
            </div>
        )}
      </div>

      {/* RESOLUTION MODAL (FULL DETAILS HERE) */}
      <AnimatePresence>
        {selectedTicket && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSelectedTicket(null)} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" />
            <motion.div initial={{ scale: 0.9, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.9, opacity: 0, y: 20 }} className="bg-white w-full max-w-lg rounded-[3rem] p-10 relative z-10 shadow-2xl overflow-y-auto max-h-[90vh]">
               <div className="flex justify-between items-center mb-8 border-b border-slate-50 pb-6">
                  <div>
                    <p className="text-[10px] font-black text-amber-500 uppercase tracking-[0.2em]">{selectedTicket.category}</p>
                    <h3 className="text-xl font-black uppercase text-slate-900">{selectedTicket.subject}</h3>
                  </div>
                  <button onClick={() => setSelectedTicket(null)} className="p-2 bg-slate-50 rounded-full text-slate-400 active:scale-90"><X size={20}/></button>
               </div>

               <div className="space-y-6">
                  <div className="space-y-2">
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Issue Description</p>
                    <div className="bg-slate-50 p-6 rounded-[2rem] border border-slate-100">
                        <p className="text-xs text-slate-600 font-medium leading-relaxed italic">"{selectedTicket.description}"</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                     <div className="p-4 bg-slate-50 rounded-2xl flex items-center gap-3 border border-slate-100">
                        <User size={16} className="text-slate-400"/>
                        <div><p className="text-[8px] font-black uppercase text-slate-400">User</p><p className="text-[10px] font-bold truncate">{selectedTicket.userId?.fullName}</p></div>
                     </div>
                     <div className="p-4 bg-slate-50 rounded-2xl flex items-center gap-3 border border-slate-100">
                        <Car size={16} className="text-slate-400"/>
                        <div><p className="text-[8px] font-black uppercase text-slate-400">Ride Ref</p><p className="text-[10px] font-bold">#{selectedTicket.rideId?._id?.slice(-6) || 'N/A'}</p></div>
                     </div>
                  </div>


                  <div className="grid grid-cols-2 gap-3">
                     <div className="p-4 bg-slate-50 rounded-2xl flex items-center gap-3 border border-slate-100">
                        <User size={16} className="text-slate-400"/>
                        <div><p className="text-[8px] font-black uppercase text-slate-400">Driver</p><p className="text-[10px] font-bold truncate">{selectedTicket.rideId?.driver?.fullName || "Driver"}</p></div>
                     </div>
                     <div className="p-4 bg-slate-50 rounded-2xl flex items-center gap-3 border border-slate-100">
                        <Car size={16} className="text-slate-400"/>
                        <div><p className="text-[8px] font-black uppercase text-slate-400">Driver Phone</p><p className="text-[10px] font-bold"> {selectedTicket.rideId?.driver?.phone || "N/A"}</p></div>
                     </div>
                  </div>

                  {selectedTicket.status === 'open' ? (
                    <div className="space-y-4">
                        <div>
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 mb-2 block">Your Resolution Note</label>
                            <textarea 
                                placeholder="Explain the action taken..." 
                                className="w-full bg-slate-50 border-none rounded-2xl p-5 font-bold text-sm h-32 outline-none focus:ring-2 focus:ring-emerald-400 transition-all resize-none"
                                value={adminNote}
                                onChange={(e) => setAdminNote(e.target.value)}
                            />
                        </div>
                        <button 
                            disabled={resolving}
                            onClick={handleResolve}
                            className="w-full bg-slate-900 text-amber-400 py-5 rounded-[2rem] font-black uppercase text-xs flex items-center justify-center gap-3 active:scale-95 transition-all shadow-xl"
                        >
                            {resolving ? <Loader2 className="animate-spin" /> : <><CheckCircle size={18}/> Resolve Issue</>}
                        </button>
                    </div>
                  ) : (
                    <div className="bg-emerald-50 p-6 rounded-[2rem] border border-emerald-100">
                        <p className="text-[9px] font-black text-emerald-600 uppercase mb-2">Internal Note / Response:</p>
                        <p className="text-xs text-emerald-800 font-bold leading-relaxed italic">"{selectedTicket.adminNotes}"</p>
                    </div>
                  )}
               </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AdminSupportPanel;