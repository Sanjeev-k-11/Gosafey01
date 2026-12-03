import React, { useState, useEffect, useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AppContext } from '../../context/AppContext';
import { 
  ArrowLeft, Wallet, CheckCircle2, XCircle, Clock, 
  RefreshCcw, AlertTriangle, ShieldCheck, ChevronDown,
  FileText
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const RefundStatus = () => {
  const { authAxios } = useContext(AppContext);
  const navigate = useNavigate();
  const [refunds, setRefunds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await authAxios.get('/user/wallet/refund-history');
        if (res.data.success) setRefunds(res.data.refunds);
      } catch (err) {
        console.error("Failed to fetch refunds");
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, [authAxios]);

  const toggleExpand = (id) => setExpandedId(expandedId === id ? null : id);

  const formatDate = (dateString) => {
    if (!dateString) return "";
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: 'numeric', month: 'short', year: 'numeric'
    });
  };

  if (loading) return <LoadingState />;

  // Calculate Stats
  const totalRequests = refunds.length;
  const pendingCount = refunds.filter(r => r.status === 'pending').length;

  return (
    <div className="min-h-screen bg-[#F8F9FD] pb-24 font-sans text-slate-800">
      
      <div className="max-w-xl mx-auto px-6 pt-8">
        
        {/* 1. HEADER (Matched Screenshot) */}
        <div className="flex items-center justify-between mb-8">
            <button 
              onClick={() => navigate(-1)} 
              className="p-3 bg-white rounded-2xl shadow-sm border border-slate-100 hover:bg-slate-50 transition-all active:scale-95"
            >
              <ArrowLeft size={20} className="text-slate-800" />
            </button>
            
            <div className="text-center">
                <h1 className="text-2xl font-black text-slate-900 tracking-tight leading-none">Refund</h1>
                <h1 className="text-2xl font-black text-slate-900 tracking-tight leading-none">Tracker</h1>
            </div>

            <button 
                onClick={() => navigate('/rewallet')}
                className="text-[10px] font-black text-orange-500 uppercase tracking-widest leading-tight hover:opacity-80 transition-opacity text-right"
            >
                New<br/>Request
            </button>
        </div>

        {/* 2. SUMMARY CARDS (Matched Screenshot) */}
        <div className="grid grid-cols-2 gap-4 mb-8">
            {/* Total Card */}
            <div className="bg-white p-6 rounded-[2rem] shadow-[0_10px_40px_-15px_rgba(0,0,0,0.05)] border border-white">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Total Requests</p>
                <h2 className="text-3xl font-black text-slate-800">{totalRequests}</h2>
            </div>

            {/* Pending Card */}
            <div className="bg-white p-6 rounded-[2rem] shadow-[0_10px_40px_-15px_rgba(0,0,0,0.05)] border border-white">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Pending<br/>Processing</p>
                <h2 className="text-3xl font-black text-orange-500">{pendingCount}</h2>
            </div>
        </div>

        {/* 3. SECTION TITLE */}
        <div className="mb-6 space-y-1">
            <h3 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2">History Log</h3>
            <h4 className="text-[9px] font-bold text-slate-300 uppercase tracking-[0.2em] ml-2">Processed Means Completed</h4>
        </div>

        {/* 4. LIST */}
        <div className="space-y-5">
            {refunds.length > 0 ? (
                refunds.map((refund, index) => (
                <RefundCard 
                    key={refund._id} 
                    refund={refund} 
                    isExpanded={expandedId === refund._id}
                    onToggle={() => toggleExpand(refund._id)}
                    index={index}
                    formatDate={formatDate}
                />
                ))
            ) : (
                <EmptyState />
            )}
        </div>

      </div>
    </div>
  );
};

// --- COMPONENT: Refund Card (Updated Design) ---
const RefundCard = ({ refund, isExpanded, onToggle, index, formatDate }) => {
  const isProcessed = refund.status === 'processed';
  const isRejected = refund.status === 'rejected';

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      onClick={onToggle}
      className={`
        relative overflow-hidden cursor-pointer transition-all duration-300
        bg-white border border-white shadow-[0_5px_20px_-5px_rgba(0,0,0,0.03)]
        ${isExpanded ? 'rounded-[2.5rem] ring-1 ring-indigo-50 shadow-xl z-10' : 'rounded-[2.5rem] hover:shadow-md'}
      `}
    >
      {/* CARD FACE */}
      <motion.div layout="position" className="p-6">
        <div className="flex items-start justify-between mb-6">
            
            <div className="flex gap-5">
                {/* Icon Box (Light Gray as per screenshot) */}
                <div className="w-14 h-14 rounded-3xl bg-[#F5F7FA] flex items-center justify-center shrink-0">
                    <Wallet className="text-slate-400" size={24} strokeWidth={2} />
                </div>

                {/* Amount & Date */}
                <div className="pt-1">
                    <h3 className="text-2xl font-black text-slate-900 tracking-tight">₹{refund.amount}</h3>
                    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wide mt-1">
                        {formatDate(refund.createdAt)} • {refund.method === 'original_source' ? 'Source' : 'UPI'}
                    </p>
                </div>
            </div>

            {/* Status Badge */}
            <StatusBadge status={refund.status} />
        </div>

        {/* Ref ID (Faded at bottom as per screenshot) */}
        <div className="border-t border-dashed border-slate-100 pt-4 flex justify-between items-center">
            <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">
                REF: {refund._id.slice(-8).toUpperCase()}
            </p>
            <motion.div animate={{ rotate: isExpanded ? 180 : 0 }} className="text-slate-300">
                <ChevronDown size={16} />
            </motion.div>
        </div>
      </motion.div>

      {/* EXPANDED CONTENT (Logic Preserved) */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="bg-slate-50/50"
          >
            <div className="px-6 pb-8 pt-2">
                
                {/* 1. TRACKING TIMELINE */}
                <div className="mb-6 pl-2 mt-4">
                    <h4 className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-6">
                        Live Status Tracker
                    </h4>
                    <div className="relative border-l-[2px] border-slate-200 ml-3 space-y-0">
                        {refund.trackingSteps?.map((step, i) => (
                           <TrackStep 
                              key={i}
                              step={step}
                              isLast={i === refund.trackingSteps.length - 1}
                              formatDate={formatDate}
                           />
                        ))}
                    </div>
                </div>

                {/* 2. INFO BOX */}
                <InfoBox status={refund.status} refund={refund} />

            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

// --- HELPERS ---

const TrackStep = ({ step, isLast, formatDate }) => {
    // Status color logic
    const color = 
      step.status === 'completed' ? 'emerald' : 
      step.status === 'failed' ? 'rose' : 
      step.status === 'current' ? 'orange' : 'slate';

    return (
        <div className={`relative pl-8 ${!isLast ? 'pb-8' : ''}`}>
            {/* Custom Dot */}
            <div className={`
                absolute -left-[9px] top-0 w-[16px] h-[16px] rounded-full border-[3px] z-10 flex items-center justify-center bg-white
                border-${color}-500 ${step.status === 'current' ? 'ring-4 ring-orange-50 animate-pulse' : ''}
            `}>
                {step.status === 'completed' && <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />}
            </div>

            {/* Content */}
            <div className={`transition-all duration-500 ${step.status === 'pending' ? 'opacity-40' : 'opacity-100'}`}>
                <h5 className={`text-sm font-bold text-slate-800`}>
                    {step.title}
                </h5>
                <p className="text-[10px] font-bold text-slate-400 mt-1">
                   {step.date ? formatDate(step.date) : ""}
                </p>
                <p className={`text-[10px] font-medium mt-1 leading-snug ${step.status === 'failed' ? 'text-rose-500' : 'text-slate-500'}`}>
                   {step.desc}
                </p>
            </div>
        </div>
    );
};

const InfoBox = ({ status, refund }) => {
    if (status === 'rejected') {
        return (
            <div className="bg-rose-50 rounded-2xl p-4 border border-rose-100 flex gap-3 items-start">
                <AlertTriangle className="text-rose-500 shrink-0 mt-0.5" size={16} />
                <div>
                    <h5 className="text-[10px] font-black text-rose-700 uppercase mb-1">Declined</h5>
                    <p className="text-[10px] text-rose-800 leading-relaxed font-medium">
                        {refund.adminNote || "Request rejected. Amount returned to wallet."}
                    </p>
                </div>
            </div>
        );
    }
    
    if (status === 'processed') {
        return (
            <div className="bg-emerald-50 rounded-2xl p-4 border border-emerald-100 flex gap-3 items-start">
                <ShieldCheck className="text-emerald-500 shrink-0 mt-0.5" size={16} />
                <div>
                    <h5 className="text-[10px] font-black text-emerald-700 uppercase mb-1">Success</h5>
                    <p className="text-[10px] text-emerald-800 leading-relaxed font-medium">
                        Refund completed. TXN ID: {refund.adminTransactionId}
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-blue-50 rounded-2xl p-4 border border-blue-100 flex gap-3 items-start">
            <Clock className="text-blue-500 shrink-0 mt-0.5" size={16} />
            <div>
                 <h5 className="text-[10px] font-black text-blue-700 uppercase mb-1">Processing</h5>
                 <p className="text-[10px] text-blue-800 leading-relaxed font-medium">
                    Usually credits within 5-7 working days.
                </p>
            </div>
        </div>
    );
};

const StatusBadge = ({ status }) => {
    // Matching screenshot styles exactly
    if (status === 'rejected') {
        return (
            <div className="flex items-center gap-1.5 bg-rose-50 px-3 py-1.5 rounded-xl border border-rose-100">
                <XCircle size={12} className="text-rose-600" strokeWidth={3} />
                <span className="text-[10px] font-black text-rose-600 uppercase tracking-wider">Rejected</span>
            </div>
        );
    }
    if (status === 'processed') {
        return (
            <div className="flex items-center gap-1.5 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-100">
                <CheckCircle2 size={12} className="text-emerald-600" strokeWidth={3} />
                <span className="text-[10px] font-black text-emerald-600 uppercase tracking-wider">Processed</span>
            </div>
        );
    }
    return (
        <div className="flex items-center gap-1.5 bg-amber-50 px-3 py-1.5 rounded-xl border border-amber-100">
            <RefreshCcw size={12} className="text-amber-500 animate-spin" strokeWidth={3} />
            <span className="text-[10px] font-black text-amber-500 uppercase tracking-wider">Pending</span>
        </div>
    );
};

const LoadingState = () => (
    <div className="h-screen flex items-center justify-center bg-[#F8F9FD]">
        <RefreshCcw className="animate-spin text-slate-300" size={32} />
    </div>
);

const EmptyState = () => (
    <div className="py-20 flex flex-col items-center justify-center opacity-30">
        <Wallet size={48} className="mb-4 text-slate-400" />
        <p className="text-xs font-black text-slate-400 uppercase tracking-widest">No Requests</p>
    </div>
);

export default RefundStatus;