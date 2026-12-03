import React, { useState, useEffect, useContext } from 'react';
import { AppContext } from '../context/AppContext';
import { motion } from 'framer-motion';
import { Wallet, Search, ArrowDownLeft, Calendar, User, Hash, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { RotateCcw } from "lucide-react";
import { useNavigate } from "react-router-dom";

const AdminWalletMonitor = () => {
  const { authAxios } = useContext(AppContext);
  const [data, setData] = useState({ transactions: [], totalCollected: 0 });
  const [loading, setLoading] = useState(true);
  const navigate=useNavigate()
  useEffect(() => {
    const fetchTransactions = async () => {
      try {
        const res = await authAxios.get('/admin/wallet-transactions');
        setData(res.data);
      } catch (err) {
        toast.error("Failed to fetch transaction logs");
      } finally {
        setLoading(false);
      }
    };
    fetchTransactions();
  }, [authAxios]);

  if (loading) return (
    <div className="h-screen flex items-center justify-center bg-[#F8FAFC]">
      <Loader2 className="animate-spin text-amber-500" size={40} />
    </div>
  );

  return (
    <div className="p-8 bg-[#F8FAFC] min-h-screen space-y-10">
      {/* HEADER & TOTALS */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">User Wallet Inflow</h1>
          <p className="text-slate-400 font-bold text-xs uppercase tracking-widest mt-1">Monitoring all top-up transactions</p>
          
        </div>
        
        <div className="flex flex-col md:flex-row items-stretch gap-6">
  
  {/* TOTAL DEPOSITS CARD */}
  <div className="bg-slate-900 p-6 rounded-[2rem] text-white flex items-center gap-6 shadow-xl shadow-slate-200 flex-1">
    <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center">
      <Wallet className="text-amber-400" />
    </div>
    <div>
      <p className="text-[10px] font-black uppercase opacity-50 tracking-widest">
        Total Deposits Collected
      </p>
      <h3 className="text-2xl font-black">
        ₹{(data?.totalCollected ?? 0).toLocaleString()}
      </h3>
    </div>
  </div>

  {/* REFUND STATUS CARD */}
  <div
    onClick={() => navigate('/refund')}
    className="flex items-center gap-4 bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm cursor-pointer hover:shadow-md hover:scale-[1.02] transition-all flex-1"
  >
    <div className="bg-rose-50 p-3 rounded-2xl">
      <RotateCcw size={22} className="text-rose-500" />
    </div>
    <div>
      <p className="text-[11px] font-black uppercase tracking-widest text-slate-500">
        Status
      </p>
      <p className="text-sm font-semibold text-slate-900">
        Refund
      </p>
    </div>
  </div>

</div>

      </div>

      {/* TRANSACTION TABLE */}
      <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-50">
                <th className="px-8 py-6 text-[10px] font-black uppercase text-slate-400 tracking-widest">User Details</th>
                <th className="px-8 py-6 text-[10px] font-black uppercase text-slate-400 tracking-widest">Amount</th>
                <th className="px-8 py-6 text-[10px] font-black uppercase text-slate-400 tracking-widest">Transaction ID</th>
                <th className="px-8 py-6 text-[10px] font-black uppercase text-slate-400 tracking-widest">Date & Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {data.transactions.map((tx, i) => (
                <motion.tr 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03 }}
                  key={tx._id} 
                  className="hover:bg-slate-50/50 transition-colors"
                >
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center text-slate-500">
                            <User size={18} />
                        </div>
                        <div>
                            <p className="font-black text-slate-800 text-sm">{tx.userName}</p>
                            <p className="text-[10px] font-bold text-slate-400">{tx.phone}</p>
                        </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-emerald-50 text-emerald-600 rounded-lg flex items-center justify-center">
                            <ArrowDownLeft size={14} />
                        </div>
                        <p className="font-black text-emerald-600">₹{tx.amount}</p>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-2 text-slate-400 font-mono text-xs">
                        <Hash size={12} />
                        <span className="font-bold">{tx.razorpay_payment_id || 'N/A'}</span>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-2 text-slate-500">
                        <Calendar size={14} />
                        <span className="text-xs font-bold">
                            {new Date(tx.timestamp).toLocaleDateString()} • {new Date(tx.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                        </span>
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {data.transactions.length === 0 && (
            <div className="py-20 text-center text-slate-300 italic font-medium">
                No deposit transactions found.
            </div>
        )}
      </div>
    </div>
  );
};

export default AdminWalletMonitor;