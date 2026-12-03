import React, { useEffect, useState, useContext } from "react";
import { AppContext } from "../../context/AppContext";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShieldAlert,
  UserCheck,
  PhoneOff,
  Car,
  Clock,
  AlertTriangle,
  ChevronRight,
  ShieldCheck
} from "lucide-react";
import toast from "react-hot-toast";

const DriverMyComplaints = () => {
  const { authAxios } = useContext(AppContext);

  const [complaints, setComplaints] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchComplaints = async () => {
      try {
        const { data } = await authAxios.get("/support/my-complaints");
        if (data.success) {
          setComplaints(data.complaints || []);
          setTotal(data.totalComplaints || 0);
        }
      } catch (err) {
        toast.error("Security Logs unavailable");
      } finally {
        setLoading(false);
      }
    };
    fetchComplaints();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8FAFC] gap-4">
        <div className="w-12 h-12 border-4 border-slate-200 border-t-red-500 rounded-full animate-spin" />
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Accessing Secure Dossier...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FDFDFF] text-slate-900 pb-20 font-sans">
      <div className="max-w-2xl mx-auto p-6 md:p-10 space-y-10">

        {/* --- DYNAMIC HEADER --- */}
        <header className="flex items-center justify-between pt-4">
          <div>
            <h1 className="text-3xl font-black italic uppercase tracking-tighter leading-none">
              Issue <span className="text-red-600">Logs</span>
            </h1>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em] mt-2">Transparency & Conduct Terminal</p>
          </div>

          <div className="bg-red-50 border border-red-100 px-5 py-2.5 rounded-2xl flex items-center gap-3">
            <AlertTriangle size={18} className="text-red-500" />
            <span className="font-black text-lg text-red-600">{total}</span>
          </div>
        </header>

        {/* --- EMPTY STATE --- */}
        {complaints.length === 0 && (
          <div className="bg-white p-16 rounded-[3rem] border-2 border-dashed border-slate-100 text-center shadow-sm">
            <div className="w-20 h-20 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-6">
                <ShieldCheck size={32} className="text-emerald-500" />
            </div>
            <p className="text-slate-800 font-black uppercase text-sm tracking-tight">System Status: Clean</p>
            <p className="text-[10px] text-slate-400 font-bold uppercase mt-2 tracking-widest">No complaints registered against your ID</p>
          </div>
        )}

        {/* --- COMPLAINT FEED --- */}
        <div className="space-y-6">
          {complaints.map((c, index) => (
            <motion.div
              key={c._id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.08 }}
              className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-[0_10px_40px_rgba(0,0,0,0.02)] relative overflow-hidden group"
            >
              {/* Security Watermark */}
              <ShieldAlert className="absolute -top-6 -right-6 text-slate-50 opacity-50 group-hover:rotate-12 transition-transform" size={120} />

              <div className="relative z-10">
                <div className="flex items-center gap-3 mb-4">
                    <span className="px-4 py-1.5 bg-red-600 text-white text-[9px] font-black rounded-full uppercase italic tracking-widest">
                        {c.category}
                    </span>
                    <div className="h-px flex-1 bg-slate-100" />
                </div>

                <p className="text-base font-bold text-slate-800 leading-relaxed italic pr-10">
                  "{c.description}"
                </p>

                {/* --- MASKED INFO GRID --- */}
                <div className="grid grid-cols-2 gap-4 mt-8">
                  
                  {/* USER INFO (ANONYMOUS) */}
                  <div className="bg-slate-50 p-5 rounded-3xl border border-slate-100 flex items-center gap-4">
                    <div className="w-10 h-10 bg-white rounded-2xl flex items-center justify-center text-slate-300">
                        <UserCheck size={20} />
                    </div>
                    <div>
                      <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">Reporter</p>
                      <p className="text-xs font-black text-slate-700 mt-1 uppercase">Anonymous Rider</p>
                      <div className="flex items-center gap-1 text-slate-400 mt-0.5">
                        <PhoneOff size={10} />
                        <span className="text-[9px] font-bold">Redacted</span>
                      </div>
                    </div>
                  </div>

                  {/* RIDE REFERENCE */}
                  <div className="bg-slate-50 p-5 rounded-3xl border border-slate-100 flex items-center gap-4">
                    <div className="w-10 h-10 bg-white rounded-2xl flex items-center justify-center text-slate-300">
                        <Car size={20} />
                    </div>
                    <div>
                      <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">Ride Ref</p>
                      <p className="text-xs font-black text-slate-700 mt-1 uppercase font-mono">
                        #{c.ride?.id ? c.ride.id.slice(-6).toUpperCase() : "LOST-REF"}
                      </p>
                      <p className="text-[9px] font-bold text-slate-400 mt-0.5 uppercase tracking-tighter">
                        Fare: ₹{c.ride?.fare || "0"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* FOOTER TIMESTAMP */}
                <div className="flex items-center justify-between mt-6 pt-6 border-t border-slate-50">
                    <div className="flex items-center gap-2 text-[10px] text-slate-300 font-bold uppercase italic">
                        <Clock size={12} />
                        {new Date(c.createdAt).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </div>
                    <ChevronRight size={16} className="text-slate-100" />
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        <p className="text-[9px] text-slate-400 font-bold text-center uppercase tracking-[0.3em] pb-10">
            End of Classified Logs
        </p>
      </div>
    </div>
  );
};

export default DriverMyComplaints;