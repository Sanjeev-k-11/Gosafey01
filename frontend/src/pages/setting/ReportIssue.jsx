import React, { useState, useContext } from 'react';
import { AppContext } from '../../context/AppContext';
import { motion } from 'framer-motion';
import { ChevronLeft, Send, AlertCircle, FileText, Smartphone } from 'lucide-react';
import toast from 'react-hot-toast';

const ReportIssue = () => {
  const { authAxios } = useContext(AppContext);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ category: 'App Issue', subject: '', description: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.subject || !form.description) return toast.error("Please fill all fields");
    setLoading(true);
    try {
      const res = await authAxios.post('/support/ticket', form);
      if (res.data.success) {
        toast.success("Ticket Created! Admin will reply soon.");
        window.history.back();
      }
    } catch (err) { toast.error("Submission failed"); }
    finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFB] text-slate-900 pb-32 font-sans">
      <div className="max-w-xl mx-auto p-6 space-y-8">
        <header className="flex items-center gap-4 pt-8">
          <button onClick={() => window.history.back()} className="p-3 bg-white rounded-2xl shadow-sm border border-slate-100"><ChevronLeft size={20}/></button>
          <h1 className="text-2xl font-black italic uppercase">Report Issue</h1>
        </header>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100 space-y-6">
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 block mb-2">Category</label>
              <select 
                className="w-full bg-slate-50 border-none rounded-2xl p-5 font-bold text-sm outline-none focus:ring-2 focus:ring-amber-400"
                value={form.category}
                onChange={(e) => setForm({...form, category: e.target.value})}
              >
                <option>App Issue</option>
                <option>Payment</option>
                <option>Safety</option>
                <option>Other</option>
              </select>
            </div>

            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 block mb-2">Short Subject</label>
              <input 
                placeholder="e.g. Refund not received" 
                className="w-full bg-slate-50 border-none rounded-2xl p-5 font-bold text-sm outline-none focus:ring-2 focus:ring-amber-400"
                onChange={(e) => setForm({...form, subject: e.target.value})}
              />
            </div>

            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 block mb-2">Detailed Description</label>
              <textarea 
                placeholder="Explain what happened..." 
                className="w-full bg-slate-50 border-none rounded-2xl p-5 font-bold text-xs h-40 outline-none focus:ring-2 focus:ring-amber-400 resize-none"
                onChange={(e) => setForm({...form, description: e.target.value})}
              />
            </div>
          </div>

          <button 
            type="submit" 
            disabled={loading}
            className="w-full bg-slate-900 text-amber-400 py-6 rounded-[2rem] font-black uppercase text-xs tracking-widest shadow-2xl flex justify-center items-center gap-2"
          >
            {loading ? "Submitting..." : <><Send size={18}/> Send Ticket</>}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ReportIssue;