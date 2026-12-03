import React, { useState, useEffect, useContext } from 'react';
import { AppContext } from '../../context/AppContext';
import { motion } from 'framer-motion';
import { ChevronLeft, MessageCircle, Clock, CheckCircle2, History } from 'lucide-react';

const SupportHistory = () => {
  const { authAxios } = useContext(AppContext);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await authAxios.get('/support/my-history');
        if (res.data.success) setTickets(res.data.tickets);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    fetchHistory();
  }, []);

  const getStatusColor = (status) => {
    switch(status) {
      case 'resolved': return 'text-emerald-500 bg-emerald-50';
      case 'pending': return 'text-amber-500 bg-amber-50';
      default: return 'text-blue-500 bg-blue-50';
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFB] text-slate-900 pb-32">
      <div className="max-w-xl mx-auto p-6 space-y-8">
        <header className="flex items-center gap-4 pt-8">
          <button onClick={() => window.history.back()} className="p-3 bg-white rounded-2xl shadow-sm border border-slate-100"><ChevronLeft size={20}/></button>
          <h1 className="text-2xl font-black italic uppercase">Ticket History</h1>
        </header>

        <div className="space-y-4">
           {tickets.length === 0 ? (
             <div className="p-20 text-center opacity-20"><History size={48} className="mx-auto mb-2"/><p className="text-xs font-black uppercase">No tickets found</p></div>
           ) : (
             tickets.map((t) => (
               <div key={t._id} className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-100 space-y-4">
                  <div className="flex justify-between items-start">
                     <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{t.category}</p>
                        <h4 className="font-bold text-slate-800 mt-1">{t.subject}</h4>
                     </div>
                     <span className={`text-[8px] font-black uppercase px-3 py-1 rounded-full ${getStatusColor(t.status)}`}>
                        {t.status}
                     </span>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed italic">"{t.description}"</p>
                  {t.adminNotes && (
                    <div className="bg-slate-50 p-4 rounded-2xl border-l-4 border-emerald-500">
                       <p className="text-[10px] font-black text-emerald-600 uppercase">Support Response:</p>
                       <p className="text-[10px] text-slate-600 font-bold mt-1">{t.adminNotes}</p>
                    </div>
                  )}
               </div>
             ))
           )}
        </div>
      </div>
    </div>
  );
};

export default SupportHistory;