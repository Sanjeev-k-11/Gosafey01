import React, { useState, useEffect, useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AppContext } from '../context/AppContext';
import { 
  CheckCircle2, XCircle, Clock, Search, 
  ExternalLink, Hash, User, Mail, CreditCard, X, Loader2, RotateCcw,
  Zap, AlertCircle // Naye icons
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useNavigate } from "react-router-dom";

const AdminRefundManager = () => {
  const { authAxios } = useContext(AppContext);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false); // Button loading state
  const [selectedRefund, setSelectedRefund] = useState(null);
  const [utr, setUtr] = useState('');
  const [note, setNote] = useState('');
  const navigate = useNavigate();

  const fetchRequests = async () => {
    try {
      const res = await authAxios.get('/admin/refunds/pending');
      if (res.data.success) setRequests(res.data.requests);
    } catch (err) {
      toast.error("Failed to load requests");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchRequests(); }, []);

  const handleSettle = async (status) => {
    // Validation
    if (status === 'processed') {
        // Agar manual method hai toh UTR chahiye, original_source ke liye backend manage karega
        if (selectedRefund.method !== 'original_source' && !utr) {
            return toast.error("Enter Transaction ID for manual payout");
        }
    }
    
    setProcessing(true);
    try {
      const res = await authAxios.post('/admin/refunds/settle', {
        refundId: selectedRefund._id,
        status,
        adminTransactionId: utr, // Razorpay wale case mein ye empty jayega
        adminNote: note
      });

      if (res.data.success) {
        toast.success(status === 'processed' ? "Refund Processed Successfully!" : "Refund Rejected");
        setSelectedRefund(null);
        setUtr('');
        setNote('');
        fetchRequests();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Settlement failed");
    } finally {
        setProcessing(false);
    }
  };

  if (loading) return (
    <div className="h-screen flex items-center justify-center bg-slate-50">
      <Loader2 className="animate-spin text-slate-400" size={40} />
    </div>
  );

  return (
    <div className="p-8 bg-[#F8FAFC] min-h-screen">
      <div className="max-w-7xl mx-auto space-y-8">
        
        <header className="flex justify-between items-end">
          <div>
            <h1 className="text-3xl font-black text-slate-900">Refund Payouts</h1>
            <p className="text-slate-400 font-bold text-xs uppercase tracking-widest mt-1">
              Process user wallet withdrawals via Razorpay or Manual UPI
            </p>
          </div>
          <button 
            onClick={() => navigate('/history/a/refund')}
            className="flex items-center gap-3 bg-white px-6 py-3 rounded-2xl border border-slate-100 shadow-sm hover:bg-slate-50 transition-all"
          >
            <RotateCcw size={18} className="text-rose-500" />
            <span className="text-xs font-black uppercase tracking-wider text-slate-700">View History</span>
          </button>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* LIST SIDE */}
          <div className="lg:col-span-2 space-y-4">
            {requests.length > 0 ? (
              requests.map((req) => (
                <motion.div 
                  layoutId={req._id}
                  key={req._id}
                  onClick={() => { setSelectedRefund(req); setUtr(''); }}
                  className={`p-6 rounded-[2.5rem] bg-white border-2 cursor-pointer transition-all ${selectedRefund?._id === req._id ? 'border-amber-500 shadow-xl' : 'border-white hover:border-slate-100 shadow-sm'}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${req.method === 'original_source' ? 'bg-indigo-50 text-indigo-500' : 'bg-slate-100 text-slate-500'}`}>
                        {req.method === 'original_source' ? <Zap size={20} /> : <User size={20} />}
                      </div>
                      <div>
                        <h3 className="font-black text-slate-800">{req.userId?.fullName}</h3>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                           {req.method === 'original_source' ? '⚡ Auto-Refund (Razorpay)' : `Manual: ${req.method}`}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xl font-black text-slate-900">₹{req.amount}</p>
                      <p className="text-[9px] font-black text-amber-500 uppercase">Pending Review</p>
                    </div>
                  </div>
                </motion.div>
              ))
            ) : (
              <div className="bg-white rounded-[3rem] py-20 text-center border-2 border-dashed border-slate-100">
                 <CheckCircle2 size={48} className="mx-auto text-slate-100 mb-4" />
                 <p className="text-slate-300 font-black uppercase text-xs">All clear! No pending refunds.</p>
              </div>
            )}
          </div>

          {/* SETTLEMENT PANEL */}
          <div className="lg:col-span-1">
            <AnimatePresence mode="wait">
              {selectedRefund ? (
                <motion.div 
                  initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}
                  className="bg-slate-900 text-white p-8 rounded-[3rem] sticky top-8 space-y-8 shadow-2xl shadow-slate-300"
                >
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                        <Hash size={20} className="text-amber-500" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Refund Details</span>
                    </div>
                    <button onClick={() => setSelectedRefund(null)} className="p-2 hover:bg-white/10 rounded-full"><X size={20}/></button>
                  </div>

                  {/* PAYMENT TARGET INFO */}
                  <div className="space-y-4">
                    <div className="bg-white/5 p-5 rounded-[2rem] border border-white/10">
                       <p className="text-[10px] font-bold text-amber-500 uppercase mb-2">Payout Method</p>
                       <div className="flex items-center gap-3">
                            {selectedRefund.method === 'original_source' ? (
                                <>
                                    <div className="p-2 bg-indigo-500/20 rounded-lg text-indigo-400"><Zap size={18}/></div>
                                    <div>
                                        <p className="font-bold text-sm">Original Source</p>
                                        <p className="text-[10px] text-slate-500">Back to customer's bank via Razorpay</p>
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div className="p-2 bg-amber-500/20 rounded-lg text-amber-400"><CreditCard size={18}/></div>
                                    <div>
                                        <p className="font-bold text-sm">{selectedRefund.paymentId || 'QR Scan'}</p>
                                        <p className="text-[10px] text-slate-500 uppercase font-black">{selectedRefund.method}</p>
                                    </div>
                                </>
                            )}
                       </div>
                    </div>

                    {selectedRefund.qrCodeUrl && (
                      <a href={selectedRefund.qrCodeUrl} target="_blank" rel="noreferrer" className="block p-4 bg-white/5 border border-dashed border-white/20 text-white rounded-2xl text-center font-black text-[10px] uppercase tracking-widest hover:bg-white/10 transition-all">
                        View Attached QR Code
                      </a>
                    )}
                  </div>

                  {/* INPUTS */}
                  <div className="space-y-4">
                    {/* Sirf Manual Refunds ke liye UTR mangiye */}
                    {selectedRefund.method !== 'original_source' && (
                        <div>
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-2">Transaction ID (UTR)</label>
                            <input 
                                type="text" value={utr} onChange={(e) => setUtr(e.target.value)}
                                className="w-full mt-2 px-6 py-4 bg-white/5 border border-white/10 rounded-2xl focus:ring-2 focus:ring-amber-500 text-white font-bold"
                                placeholder="Paste Ref Number here"
                            />
                        </div>
                    )}
                    
                    <div>
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-2">Admin Note</label>
                        <textarea 
                            placeholder="Reason for rejection or internal note..." 
                            value={note} onChange={(e) => setNote(e.target.value)}
                            className="w-full mt-2 px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-sm focus:ring-1 focus:ring-white/20 min-h-[100px]"
                        />
                    </div>
                  </div>

                  {/* ACTIONS */}
                  <div className="flex gap-4 pt-4">
                    <button 
                      disabled={processing}
                      onClick={() => handleSettle('rejected')}
                      className="flex-1 py-5 bg-rose-500/10 text-rose-500 rounded-3xl font-black text-[10px] uppercase tracking-widest hover:bg-rose-500 hover:text-white transition-all disabled:opacity-50"
                    >
                      Reject
                    </button>
                    
                    <button 
                      disabled={processing}
                      onClick={() => handleSettle('processed')}
                      className={`flex-[2] py-5 rounded-3xl font-black text-[10px] uppercase tracking-widest shadow-lg flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-50 ${
                        selectedRefund.method === 'original_source' 
                        ? 'bg-indigo-600 text-white shadow-indigo-500/20' 
                        : 'bg-emerald-500 text-white shadow-emerald-500/20'
                      }`}
                    >
                      {processing ? (
                        <Loader2 className="animate-spin" size={16} />
                      ) : (
                        <>
                          {selectedRefund.method === 'original_source' ? <Zap size={14} /> : <CheckCircle2 size={14} />}
                          {selectedRefund.method === 'original_source' ? "Process via Razorpay" : "Mark as Paid (Manual)"}
                        </>
                      )}
                    </button>
                  </div>

                  {selectedRefund.method === 'original_source' && (
                      <div className="flex gap-2 items-center bg-indigo-500/10 p-4 rounded-2xl border border-indigo-500/20">
                         <AlertCircle size={14} className="text-indigo-400 shrink-0" />
                         <p className="text-[9px] text-indigo-300 font-medium leading-tight">
                            Note: Clicking "Process via Razorpay" will immediately attempt to deduct funds from your Razorpay balance and send to the user's original payment method.
                         </p>
                      </div>
                  )}
                </motion.div>
              ) : (
                <div className="h-64 bg-slate-100 rounded-[3rem] border-2 border-dashed border-slate-200 flex flex-col items-center justify-center p-8 text-center">
                  <ExternalLink size={32} className="text-slate-300 mb-4" />
                  <p className="text-slate-400 font-bold text-xs">Select a request to view payout details and settle payment</p>
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminRefundManager;