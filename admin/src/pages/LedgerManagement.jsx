import React, { useState, useEffect, useContext, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AppContext } from '../context/AppContext';
import toast from 'react-hot-toast';
import { 
  Plus, Search, ArrowUpCircle, ArrowDownCircle, Wallet, 
  Landmark, TrendingUp, Loader2, Edit3, Trash2, X, Info, Download, History, Calculator
} from 'lucide-react';

const LedgerManagement = () => {
  const { authAxios, backendUrl } = useContext(AppContext);
  
  // States
  const [entries, setEntries] = useState([]);
  const [summary, setSummary] = useState({ totalIncome: 0, totalExpense: 0, balance: 0 });
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedEntry, setSelectedEntry] = useState(null);

  const [filters, setFilters] = useState({ 
    month: new Date().getMonth() + 1, 
    year: new Date().getFullYear(), 
    type: '', category: '', limit: 100 
  });

  const [formData, setFormData] = useState({
    title: '', amount: '', type: 'expense', category: 'General', 
    date: new Date().toISOString().split('T')[0], paymentMethod: 'Cash', 
    tax: 0, discount: 0, notes: '', reason: '' 
  });

  // Live Calculation for the UI
  const liveNetPayable = useMemo(() => {
    const amt = parseFloat(formData.amount) || 0;
    const tx = parseFloat(formData.tax) || 0;
    const disc = parseFloat(formData.discount) || 0;
    return (amt + tx) - disc;
  }, [formData.amount, formData.tax, formData.discount]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const { data } = await authAxios.get(`/admin/ledger/all`, { params: filters });
      if (data.success) {
        setEntries(data.data);
        setSummary(data.summary);
      }
    } catch (err) {
      toast.error("Network Error: Could not fetch ledger");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [filters]);

  const handleAddEntry = async (e) => {
    e.preventDefault();
    const loadingToast = toast.loading("Committing transaction...");
    try {
        // Ensure numbers are sent as numbers
        const payload = { 
            ...formData, 
            amount: Number(formData.amount),
            tax: Number(formData.tax),
            discount: Number(formData.discount)
        };
      const { data } = await authAxios.post('/admin/ledger/add', payload);
      if (data.success) {
        toast.success("Transaction Commited", { id: loadingToast });
        setShowAddModal(false);
        resetForm();
        fetchData();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Server Error", { id: loadingToast });
    }
  };

  const handleUpdateEntry = async (e) => {
    e.preventDefault();
    if (!formData.reason) return toast.error("Audit reason required");
    const loadingToast = toast.loading("Updating audit trail...");
    try {
      await authAxios.put(`/admin/ledger/update/${selectedEntry._id}`, formData);
      toast.success("Record Updated", { id: loadingToast });
      setShowEditModal(false);
      fetchData();
    } catch (err) {
      toast.error("Update failed", { id: loadingToast });
    }
  };

  const handleDeleteEntry = async (id) => {
    if (!window.confirm("Move this record to archives?")) return;
    try {
      await authAxios.delete(`/admin/ledger/delete/${id}`);
      toast.success("Record Archived");
      fetchData();
    } catch (err) {
      toast.error("Delete failed");
    }
  };

  const exportToExcel = async () => {
    try {
      toast.success("Generating Excel Report...");
      const res = await authAxios.get('/admin/export-excel?type=payouts', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'payouts_report.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error("Excel export failed");
    }
  };

  const resetForm = () => {
    setFormData({ 
        title: '', amount: '', type: 'expense', category: 'General', 
        date: new Date().toISOString().split('T')[0], paymentMethod: 'Cash', 
        tax: 0, discount: 0, notes: '', reason: '' 
    });
    setSelectedEntry(null);
  };

  const filteredEntries = entries.filter(item => 
    item.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.voucherNo?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-20 font-sans text-slate-900">
      {/* MODERN HEADER */}
      <div className="bg-[#0F172A] pt-12 pb-32 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="text-center md:text-left">
            <h1 className="text-4xl font-black text-white italic uppercase tracking-tighter">
              MASTER <span className="text-blue-500">LEDGER</span>
            </h1>
            <div className="flex items-center gap-2 mt-2 justify-center md:justify-start">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">Financial Audit Live</p>
            </div>
          </div>
          <div className="flex gap-3">
            <button onClick={exportToExcel} className="bg-slate-800 text-white px-6 py-4 rounded-2xl font-black text-xs uppercase flex items-center gap-2 border border-slate-700 hover:bg-slate-700">
                <Download size={16}/> Export
            </button>
            <button onClick={() => { resetForm(); setShowAddModal(true); }} className="bg-blue-600 text-white px-8 py-4 rounded-2xl font-black text-xs uppercase shadow-2xl shadow-blue-500/20 flex items-center gap-2 hover:scale-105 transition-all">
                <Plus size={18} /> Record Entry
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 -mt-20">
        {/* STATS AREA */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <TopStat title="Credits (+)" amount={summary.totalIncome} icon={<ArrowUpCircle className="text-emerald-500"/>} />
            <TopStat title="Debits (-)" amount={summary.totalExpense} icon={<ArrowDownCircle className="text-rose-500"/>} />
            <TopStat title="Net Treasury" amount={summary.balance} isMain icon={<Wallet className="text-blue-400"/>} />
        </div>

        {/* SEARCH & FILTERS */}
        <div className="bg-white/80 backdrop-blur-md rounded-[2.5rem] p-4 shadow-xl border border-white mb-8 flex flex-wrap gap-4 items-center">
            <div className="relative flex-1 min-w-[300px]">
                <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input 
                    type="text" placeholder="Search Voucher ID or Entry Title..." 
                    className="w-full pl-14 pr-6 py-4 bg-slate-100/50 border-none rounded-[1.5rem] text-sm font-bold outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
                    value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>
            <select value={filters.month} onChange={(e) => setFilters({...filters, month: e.target.value})} className="bg-slate-100 px-6 py-4 rounded-[1.5rem] font-black text-[10px] uppercase outline-none border-none">
                {Array.from({length: 12}, (_, i) => <option key={i+1} value={i+1}>{new Date(0, i).toLocaleString('en', {month: 'long'})}</option>)}
            </select>
        </div>

        {/* DATA TABLE */}
        <div className="bg-white rounded-[3rem] shadow-2xl shadow-slate-200/50 overflow-hidden border border-slate-100">
            <div className="overflow-x-auto">
                <table className="w-full text-left">
                    <thead className="bg-slate-50/50">
                        <tr>
                            <th className="px-10 py-6 text-[10px] font-black uppercase text-slate-400 tracking-widest">Voucher & Title</th>
                            <th className="px-10 py-6 text-[10px] font-black uppercase text-slate-400 tracking-widest">Classification</th>
                            <th className="px-10 py-6 text-[10px] font-black uppercase text-slate-400 tracking-widest text-right">Settlement</th>
                            <th className="px-10 py-6 text-[10px] font-black uppercase text-slate-400 tracking-widest text-center">Audit</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {loading ? (
                             <tr><td colSpan="4" className="py-24 text-center"><Loader2 className="animate-spin mx-auto text-blue-500" size={40} /></td></tr>
                        ) : filteredEntries.map((entry) => (
                            <tr key={entry._id} className="group hover:bg-blue-50/30 transition-all">
                                <td className="px-10 py-6">
                                    <p className="text-sm font-black text-slate-800 uppercase italic tracking-tight">{entry.title}</p>
                                    <p className="text-[10px] text-slate-400 font-bold uppercase mt-1">ID: {entry.voucherNo} • {new Date(entry.date).toDateString()}</p>
                                </td>
                                <td className="px-10 py-6">
                                    <span className="text-[9px] font-black uppercase px-3 py-1 bg-slate-100 text-slate-500 rounded-lg">{entry.category}</span>
                                    <p className="text-[9px] text-slate-400 mt-1 font-bold italic">Mode: {entry.paymentMethod}</p>
                                </td>
                                <td className="px-10 py-6 text-right">
                                    <p className={`text-xl font-black ${entry.type === 'income' ? 'text-emerald-600' : 'text-rose-600'}`}>
                                        ₹{entry.netAmount?.toLocaleString()}
                                    </p>
                                    <p className="text-[9px] font-bold text-slate-300 uppercase tracking-tighter">Tax Incl.</p>
                                </td>
                                <td className="px-10 py-6">
                                    <div className="flex justify-center gap-2">
                                        <ActionBtn onClick={() => { setSelectedEntry(entry); setShowViewModal(true); }} icon={<Info size={16}/>} color="hover:bg-slate-900" />
                                        <ActionBtn onClick={() => { setSelectedEntry(entry); setFormData({...entry, date: entry.date.split('T')[0]}); setShowEditModal(true); }} icon={<Edit3 size={16}/>} color="hover:bg-blue-600" />
                                        <ActionBtn onClick={() => handleDeleteEntry(entry._id)} icon={<Trash2 size={16}/>} color="hover:bg-rose-600" />
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
      </div>

      {/* RECORD ENTRY MODAL (Matches your screenshot) */}
      <AnimatePresence>
        {(showAddModal || showEditModal) && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => { setShowAddModal(false); setShowEditModal(false); }} className="absolute inset-0 bg-slate-900/60 backdrop-blur-md" />
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="bg-white w-full max-w-xl rounded-[2.5rem] overflow-hidden shadow-2xl relative z-10">
              
              <div className="px-10 pt-10 pb-6 flex justify-between items-start">
                <div>
                    <h2 className="text-3xl font-black text-[#0F172A] uppercase italic leading-none">{showEditModal ? 'Update Record' : 'Record Entry'}</h2>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-2">Authorized Personnel Only</p>
                </div>
                <button onClick={() => { setShowAddModal(false); setShowEditModal(false); }} className="p-2 hover:bg-slate-100 rounded-full transition-colors"><X/></button>
              </div>

              <form onSubmit={showEditModal ? handleUpdateEntry : handleAddEntry} className="px-10 pb-10 space-y-6">
                {/* Type Toggle */}
                <div className="flex bg-slate-100 p-2 rounded-[1.5rem]">
                    <button type="button" onClick={() => setFormData({...formData, type: 'income'})} className={`flex-1 py-4 rounded-[1.2rem] font-black text-[10px] uppercase transition-all ${formData.type === 'income' ? 'bg-white shadow-md text-blue-600' : 'text-slate-400'}`}>Credit (+)</button>
                    <button type="button" onClick={() => setFormData({...formData, type: 'expense'})} className={`flex-1 py-4 rounded-[1.2rem] font-black text-[10px] uppercase transition-all ${formData.type === 'expense' ? 'bg-white shadow-md text-rose-600' : 'text-slate-400'}`}>Debit (-)</button>
                </div>

                <div className="space-y-1">
                    <label className="text-[9px] font-black text-slate-400 uppercase ml-2 tracking-widest">Entry Title</label>
                    <input required type="text" placeholder="e.g. Server Maintenance" value={formData.title} onChange={(e) => setFormData({...formData, title: e.target.value})} className="w-full bg-slate-50 border-none px-6 py-5 rounded-2xl font-bold text-slate-700 focus:ring-2 focus:ring-blue-500/20" />
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                        <label className="text-[9px] font-black text-slate-400 uppercase ml-2">Amount (INR)</label>
                        <input required type="number" value={formData.amount} onChange={(e) => setFormData({...formData, amount: e.target.value})} className="w-full bg-slate-50 border-none px-6 py-5 rounded-2xl font-bold" />
                    </div>
                    <div className="space-y-1">
                        <label className="text-[9px] font-black text-slate-400 uppercase ml-2">Date</label>
                        <input required type="date" value={formData.date} onChange={(e) => setFormData({...formData, date: e.target.value})} className="w-full bg-slate-50 border-none px-6 py-5 rounded-2xl font-bold" />
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <select value={formData.category} onChange={(e) => setFormData({...formData, category: e.target.value})} className="w-full bg-slate-50 px-6 py-5 rounded-2xl font-bold border-none appearance-none">
                        <option value="General">Category: General</option>
                        <option value="Salary">Category: Salary</option>
                        <option value="Rent">Category: Rent</option>
                        <option value="Maintenance">Category: Maintenance</option>
                    </select>
                    <select value={formData.paymentMethod} onChange={(e) => setFormData({...formData, paymentMethod: e.target.value})} className="w-full bg-slate-50 px-6 py-5 rounded-2xl font-bold border-none">
                        <option value="Cash">Mode: Cash</option>
                        <option value="UPI">Mode: UPI</option>
                        <option value="Bank">Mode: Bank</option>
                    </select>
                </div>

                {/* Net Payable Section (Match Screenshot) */}
                <div className="bg-[#0F172A] rounded-3xl p-6 flex justify-between items-center text-white">
                    <div>
                        <p className="text-[9px] font-black uppercase text-slate-500 tracking-tighter">Net Payable</p>
                        <h3 className="text-3xl font-black italic">₹ {liveNetPayable.toLocaleString()}</h3>
                    </div>
                    <div className="bg-white/10 p-4 rounded-2xl">
                        <Wallet className="text-blue-400" size={24} />
                    </div>
                </div>

                {showEditModal && (
                    <textarea required placeholder="Audit Reason (Required)..." value={formData.reason} onChange={(e) => setFormData({...formData, reason: e.target.value})} className="w-full bg-rose-50 px-6 py-4 rounded-2xl font-bold text-sm" />
                )}

                <button type="submit" className="w-full bg-blue-600 text-white py-6 rounded-3xl font-black text-xs uppercase tracking-widest shadow-xl shadow-blue-500/30 hover:bg-blue-700 transition-all active:scale-95">
                    {showEditModal ? 'Update Audit Trail' : 'Commit Transaction'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* VIEW DETAILS MODAL */}
      <AnimatePresence>
        {showViewModal && selectedEntry && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowViewModal(false)} className="absolute inset-0 bg-slate-900/90 backdrop-blur-sm" />
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="bg-white w-full max-w-2xl rounded-[3rem] p-10 shadow-2xl relative z-10 overflow-y-auto max-h-[90vh]">
              
              <div className="flex justify-between items-start mb-8">
                <div>
                    <h2 className="text-2xl font-black text-slate-900 uppercase italic">Transaction <span className="text-blue-600">Audit Log</span></h2>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Status: Verified Record</p>
                </div>
                <button onClick={() => setShowViewModal(false)} className="p-3 bg-slate-100 rounded-full hover:bg-rose-500 hover:text-white transition-all"><X size={20}/></button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                <InfoBlock label="Voucher ID" value={selectedEntry.voucherNo} />
                <InfoBlock label="Commited By" value={selectedEntry.addedBy?.adminName || 'Admin'} />
                <InfoBlock label="Payment Mode" value={selectedEntry.paymentMethod} />
                <InfoBlock label="Entry Title" value={selectedEntry.title} />
              </div>

              {/* History Section */}
              {selectedEntry.editedHistory?.length > 0 && (
                  <div className="mt-8 pt-8 border-t border-slate-100">
                    <div className="flex items-center gap-2 mb-4">
                        <History size={16} className="text-blue-500" />
                        <h4 className="text-xs font-black uppercase text-slate-800 italic">Modification History</h4>
                    </div>
                    <div className="space-y-4">
                        {selectedEntry.editedHistory.map((h, i) => (
                            <div key={i} className="bg-slate-50 p-4 rounded-2xl flex justify-between items-center">
                                <div>
                                    <p className="text-[10px] font-black text-slate-400 uppercase">{new Date(h.editedAt).toLocaleString()}</p>
                                    <p className="text-xs font-bold text-slate-700 mt-1">Reason: {h.reason}</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-[9px] font-black uppercase text-blue-500">By {h.adminName}</p>
                                    <p className="text-[10px] font-bold text-slate-400">Old Amount: ₹{h.oldAmount}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                  </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

// Sub-components
const TopStat = ({ title, amount, icon, isMain, color }) => (
    <div className={`p-8 rounded-[2.5rem] shadow-xl border border-white flex justify-between items-start transition-transform hover:-translate-y-1 ${isMain ? 'bg-[#0F172A] text-white shadow-blue-500/10' : 'bg-white text-slate-900'}`}>
        <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">{title}</p>
            <h3 className={`text-4xl font-black italic mt-3 ${color}`}>₹{amount?.toLocaleString() || 0}</h3>
        </div>
        <div className={`p-4 rounded-2xl ${isMain ? 'bg-white/10' : 'bg-slate-50'}`}>{icon}</div>
    </div>
);

const ActionBtn = ({ onClick, icon, color }) => (
    <button onClick={onClick} className={`p-3 bg-slate-100 text-slate-500 rounded-xl transition-all ${color} hover:text-white`}>
        {icon}
    </button>
);

const InfoBlock = ({ label, value }) => (
    <div className="bg-slate-50 p-5 rounded-3xl">
        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{label}</p>
        <p className="text-sm font-bold text-slate-800 mt-1">{value || 'N/A'}</p>
    </div>
);

export default LedgerManagement;