import React, { useState, useEffect, useContext, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AppContext } from '../context/AppContext';
import toast from 'react-hot-toast';
import * as XLSX from 'xlsx';
import { 
  DollarSign, Search, Filter, Download, 
  ArrowUpRight, Clock, CheckCircle2, XCircle, 
  User, Smartphone, Hash, Calendar, ShieldCheck, Wallet, ArrowDownRight
} from 'lucide-react';

const AdminFinancials = () => {
  const { authAxios } = useContext(AppContext);
  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState({ 
    userLiability: 0, 
    driverLiability: 0, 
    totalSystemLiability: 0, 
    totalLifetimeInflow: 0 
  });
  const [stats, setStats] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    fetchFinancialData();
    fetchSummary();
  }, [page, statusFilter]);

  const fetchFinancialData = async () => {
    setLoading(true);
    try {
      // Backend should use the combined User + Driver aggregation provided in previous step
      const { data } = await authAxios.get(`/payouts/financials/wallet-history`, {
        params: { page, status: statusFilter, search: searchQuery }
      });
      if (data.success) {
        setTransactions(data.data);
        setStats(data.stats);
        setTotalPages(data.pagination.totalPages);
      }
    } catch (err) {
      toast.error("Error loading transaction ledger");
    } finally {
      setLoading(false);
    }
  };

  const fetchSummary = async () => {
    try {
      const { data } = await authAxios.get(`/payouts/financials/summary`);
      if (data.success) setSummary(data.summary);
    } catch (err) { console.error(err); }
  };

  const exportToExcel = () => {
    if (transactions.length === 0) return toast.error("No data available to export");
    
    const dataToExport = transactions.map(t => {
      const person = t.user || t.driver;
      return {
        Date: new Date(t.createdAt).toLocaleString(),
        Account_Type: t.driverId ? 'CAPTAIN (Driver)' : 'RIDER (User)',
        Name: person?.fullName || 'Deleted Account',
        Phone: person?.phone || 'N/A',
        Transaction_Type: t.type.toUpperCase(),
        Amount: `₹${t.amount}`,
        Status: t.status.toUpperCase(),
        Method: t.paymentMethod === 'online_recharge' ? 'RAZORPAY' : t.paymentMethod,
        Razorpay_ID: t.razorpay_payment_id || 'N/A'
      }
    });

    const ws = XLSX.utils.json_to_sheet(dataToExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Global_Financial_Report");
    XLSX.writeFile(wb, `Financial_Ledger_${new Date().toLocaleDateString()}.xlsx`);
    toast.success("Excel Report Exported");
  };

  const getStatusStyle = (status) => {
    switch (status) {
      case 'completed': return 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20';
      case 'pending': return 'bg-amber-500/10 text-amber-500 border-amber-500/20';
      case 'failed': return 'bg-rose-500/10 text-rose-500 border-rose-500/20';
      default: return 'bg-gray-500/10 text-gray-500 border-gray-500/20';
    }
  };

  return (
    <div className="p-6 bg-[#0a0a0a] min-h-screen text-white font-sans">
      
      {/* 1. MASTER SUMMARY CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard 
          title="Total Inflow" 
          value={`₹${summary.totalLifetimeInflow}`} 
          icon={<ArrowUpRight className="text-emerald-500" />} 
          subtitle="Net Cash via Razorpay"
        />
        <StatCard 
          title="Global Liability" 
          value={`₹${summary.totalSystemLiability}`} 
          icon={<Wallet className="text-blue-500" />} 
          subtitle="Total Outstanding Balance"
        />
        <StatCard 
          title="Captain Wallets" 
          value={`₹${summary.driverLiability}`} 
          icon={<ShieldCheck className="text-amber-500" />} 
          subtitle="Funds in Driver Accounts"
        />
        <StatCard 
          title="Rider Wallets" 
          value={`₹${summary.userLiability}`} 
          icon={<User className="text-emerald-400" />} 
          subtitle="Funds in User Accounts"
        />
      </div>

      {/* 2. HEADER & SEARCH CONTROLS */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-6">
        <div className="flex items-center gap-3 w-full md:w-auto">
            <h1 className="text-2xl font-black uppercase tracking-tighter italic">Unified Ledger</h1>
            <div className="flex gap-1">
              <span className="bg-emerald-500 text-black text-[8px] font-black px-1.5 py-0.5 rounded">USERS</span>
              <span className="bg-amber-500 text-black text-[8px] font-black px-1.5 py-0.5 rounded">DRIVERS</span>
            </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
            <input 
              type="text" 
              placeholder="Search Name, Phone, or Payment ID..."
              className="w-full bg-[#111] border border-gray-800 rounded-xl py-2.5 pl-10 pr-4 text-sm focus:border-blue-500 outline-none transition-all placeholder:text-gray-700 font-bold"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchFinancialData()}
            />
          </div>

          <select 
            className="bg-[#111] border border-gray-800 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-blue-500 font-bold"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Status</option>
            <option value="completed">Completed</option>
            <option value="pending">Pending Only</option>
            <option value="failed">Failed/Rejected</option>
          </select>

          <button 
            onClick={exportToExcel}
            className="bg-white text-black px-5 py-2.5 rounded-xl font-black text-xs uppercase flex items-center gap-2 hover:invert transition-all active:scale-95"
          >
            <Download size={16} /> Export CSV/XLS
          </button>
        </div>
      </div>

      {/* 3. MASTER TRANSACTION TABLE */}
      <div className="bg-[#111] rounded-3xl border border-gray-800 overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-black/40 text-[10px] uppercase font-black text-gray-500 tracking-widest border-b border-gray-800">
              <tr>
                <th className="p-5">Account Details</th>
                <th className="p-5">Method</th>
                <th className="p-5">Razorpay Ref</th>
                <th className="p-5">Transaction</th>
                <th className="p-5">Status</th>
                <th className="p-5 text-right">Date & Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/50">
              <AnimatePresence>
                {transactions.map((txn) => {
                  const person = txn.user || txn.driver;
                  const isDriver = !!txn.driverId;

                  return (
                    <motion.tr 
                      initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                      key={txn._id} className="hover:bg-white/[0.02] transition-colors group"
                    >
                      <td className="p-5">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold border shadow-inner transition-transform group-hover:scale-110 ${isDriver ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' : 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'}`}>
                            {person?.fullName?.charAt(0) || <User size={18}/>}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-bold text-sm leading-none">{person?.fullName || 'Deleted Account'}</p>
                              {isDriver ? (
                                <span className="text-[7px] bg-amber-500 text-black px-1.5 py-0.5 rounded font-black uppercase tracking-tighter">Captain</span>
                              ) : (
                                <span className="text-[7px] bg-emerald-500 text-black px-1.5 py-0.5 rounded font-black uppercase tracking-tighter">Rider</span>
                              )}
                            </div>
                            <p className="text-xs text-gray-600 mt-1 font-mono">{person?.phone || 'N/A'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-5">
                        <span className="text-[10px] font-black uppercase bg-black/50 border border-gray-800 px-2 py-1 rounded text-gray-400">
                          {txn.paymentMethod === 'online_recharge' ? 'RAZORPAY_GATEWAY' : txn.paymentMethod?.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="p-5 font-mono text-[11px] text-gray-500">
                        {txn.razorpay_payment_id || <span className="opacity-20">---</span>}
                      </td>
                      <td className="p-5">
                        <div className="flex items-center gap-1">
                          {txn.type === 'credit' ? <ArrowUpRight size={14} className="text-emerald-500" /> : <ArrowDownRight size={14} className="text-rose-500" />}
                          <p className={`font-black text-sm ${txn.type === 'credit' ? 'text-emerald-500' : 'text-rose-500'}`}>
                            ₹{txn.amount}
                          </p>
                        </div>
                      </td>
                      <td className="p-5">
                        <span className={`text-[9px] font-black uppercase px-3 py-1 rounded-full border ${getStatusStyle(txn.status)}`}>
                          {txn.status}
                        </span>
                      </td>
                      <td className="p-5 text-right">
                         <p className="text-xs text-gray-400 font-bold">{new Date(txn.createdAt).toLocaleDateString()}</p>
                         <p className="text-[10px] text-gray-600 font-mono italic">{new Date(txn.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</p>
                      </td>
                    </motion.tr>
                  );
                })}
              </AnimatePresence>
            </tbody>
          </table>
          
          {transactions.length === 0 && !loading && (
            <div className="p-32 text-center text-gray-500">
                <Hash size={64} className="mx-auto mb-4 opacity-10" />
                <p className="font-black uppercase tracking-[0.2em] text-xs">Zero Records in Ledger</p>
                <p className="text-[10px] mt-2 opacity-50 italic">Try changing your search or status filter</p>
            </div>
          )}
        </div>

        {/* PAGINATION FOOTER */}
        <div className="p-4 bg-black/30 border-t border-gray-800 flex justify-between items-center px-10">
            <div className="flex items-center gap-2">
               <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
               <p className="text-[10px] text-gray-500 font-black uppercase tracking-widest">Page {page} of {totalPages}</p>
            </div>
            <div className="flex gap-3">
                <button 
                  disabled={page === 1}
                  onClick={() => setPage(p => p - 1)}
                  className="px-5 py-2 bg-[#111] border border-gray-800 rounded-xl text-xs font-bold disabled:opacity-20 hover:border-gray-500 transition-all"
                >Previous</button>
                <button 
                  disabled={page === totalPages}
                  onClick={() => setPage(p => p + 1)}
                  className="px-5 py-2 bg-blue-600 text-white rounded-xl text-xs font-black disabled:opacity-20 hover:bg-blue-500 shadow-lg shadow-blue-600/20 transition-all"
                >Next Set</button>
            </div>
        </div>
      </div>
    </div>
  );
};

// HELPER: Summary Card Component
const StatCard = ({ title, value, icon, subtitle }) => (
  <div className="bg-[#111] p-6 rounded-3xl border border-gray-800 shadow-xl relative overflow-hidden group hover:border-gray-600 transition-all">
    <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:scale-150 transition-transform">
      {icon}
    </div>
    <div className="flex justify-between items-start mb-4 relative z-10">
      <div className="p-3 bg-black rounded-2xl border border-gray-800 shadow-inner group-hover:rotate-12 transition-transform">{icon}</div>
      <div className="text-right">
        <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">{title}</p>
        <h3 className="text-3xl font-black mt-1 tracking-tighter italic">{value}</h3>
      </div>
    </div>
    <p className="text-[10px] text-gray-600 font-black uppercase tracking-widest relative z-10">{subtitle}</p>
  </div>
);

export default AdminFinancials;