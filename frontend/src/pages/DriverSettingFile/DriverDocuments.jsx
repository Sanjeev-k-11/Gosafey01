import React, { useEffect, useState, useContext } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Eye, FileText, ShieldCheck, ArrowLeft, 
  CheckCircle2, Clock, AlertCircle, X, Loader2, ChevronRight 
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { AppContext } from "../../context/AppContext";
import toast from "react-hot-toast";

const DriverDocuments = () => {
  const navigate = useNavigate();
  const { authAxios } = useContext(AppContext);
  const [docs, setDocs] = useState(null);
  const [loading, setLoading] = useState(true);
  const [viewer, setViewer] = useState(null);

  // --- LOGIC: FETCHING (UNTOUCHED) ---
  useEffect(() => {
    const fetchDocs = async () => {
      try {
        const res = await authAxios.get("/driver/documents");
        setDocs(res.data);
      } catch {
        toast.error("Unable to load documents");
      } finally {
        setLoading(false);
      }
    };
    fetchDocs();
  }, [authAxios]);

  const list = [
    { key: "license", label: "Driving License", icon: <FileText size={20} /> },
    { key: "rcBook", label: "Vehicle RC Book", icon: <ShieldCheck size={20} /> },
    { key: "aadhar", label: "Identity Card", icon: <CheckCircle2 size={20} /> }
  ];

  // --- LOGIC: STATUS COLORS (UPDATED FOR WHITE THEME) ---
  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case "approved": return "text-emerald-600 bg-emerald-50 border-emerald-100";
      case "rejected": return "text-red-600 bg-red-50 border-red-100";
      default: return "text-amber-600 bg-amber-50 border-amber-100";
    }
  };

  if (loading) return (
    <div className="h-screen bg-white flex flex-col items-center justify-center gap-4">
        <Loader2 className="animate-spin text-indigo-600" size={40} />
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Securing Connection...</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-10 overflow-x-hidden">
      
      {/* --- PREMIUM GLOSSY HEADER --- */}
      <header className="sticky top-0 z-50 bg-white/70 backdrop-blur-xl border-b border-slate-100 px-6 py-4">
        <div className="max-w-xl mx-auto flex items-center gap-4">
            <button onClick={() => navigate(-1)} className="p-2.5 bg-white shadow-sm border border-slate-100 rounded-2xl active:scale-90 transition-all">
                <ArrowLeft size={20} className="text-slate-600" />
            </button>
            <h1 className="text-xl font-bold tracking-tight text-slate-800 italic uppercase">Official <span className="text-indigo-600">Documents</span></h1>
        </div>
      </header>

      <div className="max-w-xl mx-auto p-5 space-y-6">

        {/* --- VERIFICATION SUMMARY BANNER --- */}
        <div className="bg-indigo-600 rounded-[2.5rem] p-8 text-white relative overflow-hidden shadow-xl shadow-indigo-100">
            <div className="relative z-10 flex items-start gap-5">
                <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-md border border-white/30 shrink-0">
                    <ShieldCheck size={32} />
                </div>
                <div>
                    <h2 className="text-lg font-black tracking-tight uppercase">Compliance Center</h2>
                    <p className="text-[11px] font-medium text-indigo-100 uppercase mt-1 leading-relaxed opacity-80 tracking-wide">
                       Your documents are undergoing digital verification. Verified captains receive priority dispatch.
                    </p>
                </div>
            </div>
            <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-white/10 rounded-full blur-3xl" />
        </div>

        {/* --- DOCUMENTS LIST --- */}
        <div className="space-y-4">
          <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest px-4 italic">Uploaded Records</h3>
          
          {list.map(({ key, label, icon }) => {
            const doc = docs?.documents?.[key];
            const status = doc?.status || "pending";

            return (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                key={key} 
                className="bg-white border border-slate-100 p-6 rounded-[2.5rem] shadow-sm hover:shadow-md transition-all"
              >
                {/* Header of Item */}
                <div className="flex justify-between items-start mb-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-400 border border-slate-100">
                        {icon}
                    </div>
                    <div>
                      <p className="text-sm font-black text-slate-800 uppercase tracking-tight">{label}</p>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Form-ID: {key.toUpperCase()}</p>
                    </div>
                  </div>

                  <div className={`px-3 py-1.5 rounded-xl border text-[9px] font-black uppercase tracking-widest shadow-sm ${getStatusColor(status)}`}>
                    {status}
                  </div>
                </div>

                {/* Preview Box */}
                <div className="flex items-center justify-between bg-slate-50 p-4 rounded-[1.8rem] border border-slate-100">
                    <div className="flex items-center gap-4">
                        <div className="w-14 h-14 bg-white rounded-2xl overflow-hidden border border-slate-200 flex items-center justify-center shadow-inner">
                            {doc?.url ? (
                                <img src={doc.url} className="w-full h-full object-cover opacity-60 grayscale hover:grayscale-0 transition-all" alt="thumb" />
                            ) : (
                                <FileText size={22} className="text-slate-200" />
                            )}
                        </div>
                        <div>
                            <p className="text-[10px] font-black text-slate-800 uppercase italic">Digital Scan</p>
                            <p className="text-[9px] font-bold text-slate-400 uppercase">Verified on server</p>
                        </div>
                    </div>

                    {doc?.url ? (
                        <button
                            onClick={() => setViewer({ url: doc.url, label })}
                            className="bg-indigo-600 text-white px-5 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center gap-2 active:scale-95 transition-all shadow-lg shadow-indigo-100"
                        >
                            <Eye size={16} /> View
                        </button>
                    ) : (
                        <div className="flex items-center gap-2 text-red-400 pr-2">
                            <AlertCircle size={14} />
                            <span className="text-[10px] font-black uppercase italic">Pending</span>
                        </div>
                    )}
                </div>
                
                {status === "rejected" && (
                  <div className="mt-4 flex items-center gap-3 text-red-500 bg-red-50/50 p-3 rounded-2xl border border-red-100">
                    <AlertCircle size={16} />
                    <p className="text-[10px] font-bold uppercase italic leading-tight">Document unclear or expired. Action required.</p>
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* --- PREMIUM FULL SCREEN VIEWER --- */}
      <AnimatePresence>
        {viewer && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-white/80 backdrop-blur-2xl flex flex-col items-center justify-center z-[100] p-6"
          >
            {/* Viewer Header */}
            <div className="absolute top-0 left-0 w-full p-8 flex justify-between items-center">
                <div>
                    <h3 className="text-slate-800 font-black uppercase text-xl italic leading-none">{viewer.label}</h3>
                    <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mt-1">Authorized Official Record</p>
                </div>
                <button
                    onClick={() => setViewer(null)}
                    className="p-4 bg-slate-100 rounded-full text-slate-800 active:scale-90 transition-all shadow-sm"
                >
                    <X size={24} />
                </button>
            </div>
            
            {/* Document Frame */}
            <motion.div 
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                className="w-full max-w-lg aspect-[3/4] rounded-[3rem] overflow-hidden border-8 border-white shadow-2xl relative bg-slate-50 flex items-center justify-center p-2"
            >
                <img
                    src={viewer.url}
                    className="w-full h-full object-contain rounded-2xl"
                    alt="document"
                />
            </motion.div>

            {/* Footer Close Button */}
            <button 
                onClick={() => setViewer(null)}
                className="mt-12 w-full max-w-xs bg-indigo-600 text-white py-5 rounded-[2rem] font-black uppercase text-xs tracking-widest shadow-xl shadow-indigo-100 active:scale-95 transition-all"
            >
                Return to Dashboard
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default DriverDocuments;