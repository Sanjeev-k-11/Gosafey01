import React, { useState, useEffect, useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AppContext } from '../context/AppContext';
import {
    Search, Filter, Download, Eye, CheckCircle,
    XCircle, Clock, Calendar, User, Mail, Hash, X, Loader2, Info,
    CreditCard, ShieldCheck // <--- Add these two
} from 'lucide-react';
import toast from 'react-hot-toast';

const AdminRefundHistory = () => {
    const { authAxios } = useContext(AppContext);
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState({ search: '', status: 'all', method: 'all', page: 1 });
    const [totalPages, setTotalPages] = useState(1);
    const [selectedItem, setSelectedItem] = useState(null); // For detailed view

    const fetchHistory = async () => {
        setLoading(true);
        try {
            const { search, status, method, page } = filters;
            const res = await authAxios.get(`/admin/refunds/history?search=${search}&status=${status}&method=${method}&page=${page}`);
            if (res.data.success) {
                setHistory(res.data.history);
                setTotalPages(res.data.totalPages);
            }
        } catch (err) {
            toast.error("Failed to load history");
        } finally {
            setLoading(false);
        }
    };

useEffect(() => {
  fetchHistory();
}, [filters.search, filters.status, filters.method, filters.page]);

    const getStatusBadge = (status) => {
        const styles = {
            processed: "bg-emerald-50 text-emerald-600 border-emerald-100",
            rejected: "bg-rose-50 text-rose-600 border-rose-100",
            pending: "bg-amber-50 text-amber-600 border-amber-100"
        };
        return `px-3 py-1 rounded-full text-[10px] font-black uppercase border ${styles[status]}`;
    };

    return (
        <div className="p-8 bg-[#F8FAFC] min-h-screen space-y-8 pb-32">
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black text-slate-900 tracking-tight">Financial Audit</h1>
                    <p className="text-slate-400 font-bold text-xs uppercase tracking-widest mt-1">Wallet Refund & Payout Logs</p>
                </div>

                {/* Search Bar */}
                <div className="relative w-full md:w-96">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input
                        type="text"
                        placeholder="Search Name, Phone, UTR..."
                        className="w-full pl-12 pr-4 py-4 bg-white border border-slate-100 rounded-2xl shadow-sm focus:ring-2 focus:ring-amber-500 font-medium"
                        value={filters.search}
                        onChange={(e) =>
                            setFilters({ ...filters, search: e.target.value, page: 1 })
                        }
                    />

                </div>
            </header>

            {/* FILTER BAR */}
            <div className="flex flex-wrap gap-4 items-center bg-white p-4 rounded-[2rem] border border-slate-100 shadow-sm">
                <div className="flex items-center gap-2 px-4 border-r border-slate-100">
                    <Filter size={16} className="text-slate-400" />
                    <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Filters</span>
                </div>

                <select
                    className="bg-slate-50 border-none rounded-xl text-xs font-bold px-4 py-2"
                    onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                >
                    <option value="all">All Status</option>
                    <option value="Completed">Completed</option>
                    <option value="rejected">Rejected</option>
                    <option value="pending">Pending</option>
                </select>

                <select
                    className="bg-slate-50 border-none rounded-xl text-xs font-bold px-4 py-2"
                    onChange={(e) => setFilters({ ...filters, method: e.target.value })}
                >
                    <option value="all">All Methods</option>
                    <option value="upi">UPI / ID</option>
                    <option value="qr_code">QR Code</option>
                </select>
            </div>

            {/* DATA TABLE */}
            <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="bg-slate-50/50 border-b border-slate-50">
                                <th className="px-8 py-5 text-[10px] font-black uppercase text-slate-400 tracking-widest">User</th>
                                <th className="px-8 py-5 text-[10px] font-black uppercase text-slate-400 tracking-widest">Amount</th>
                                <th className="px-8 py-5 text-[10px] font-black uppercase text-slate-400 tracking-widest">Status</th>
                                <th className="px-8 py-5 text-[10px] font-black uppercase text-slate-400 tracking-widest">Processed By</th>
                                <th className="px-8 py-5 text-[10px] font-black uppercase text-slate-400 tracking-widest">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {loading ? (
                                <tr><td colSpan="5" className="text-center py-20"><Loader2 className="animate-spin mx-auto text-slate-300" /></td></tr>
                            ) : history.map((item) => (
                                <tr key={item._id} className="hover:bg-slate-50/50 transition-colors group">
                                    <td className="px-8 py-5">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 font-black text-xs uppercase">
                                                {item.user.fullName.charAt(0)}
                                            </div>
                                            <div>
                                                <p className="text-sm font-black text-slate-800">{item.user.fullName}</p>
                                                <p className="text-[10px] font-bold text-slate-400">{item.user.phone}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-8 py-5">
                                        <p className="font-black text-slate-900">₹{item.amount}</p>
                                        <p className="text-[9px] font-bold text-slate-400 uppercase">{item.method}</p>
                                    </td>
                                    <td className="px-8 py-5">
                                        <span className={getStatusBadge(item.status)}>{item.status}</span>
                                    </td>
                                    <td className="px-8 py-5">
                                        <p className="text-xs font-bold text-slate-600">{item.processedBy || '—'}</p>
                                        <p className="text-[9px] font-medium text-slate-400 italic">
                                            {item.processedAt ? new Date(item.processedAt).toLocaleDateString() : 'N/A'}
                                        </p>
                                    </td>
                                    <td className="px-8 py-5">
                                        <button
                                            onClick={() => setSelectedItem(item)}
                                            className="p-2 bg-slate-100 rounded-xl text-slate-400 hover:bg-slate-900 hover:text-white transition-all"
                                        >
                                            <Eye size={16} />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* DETAIL DRAWER / MODAL */}
            {/* DETAIL DRAWER / MODAL */}
            <AnimatePresence>
                {selectedItem && (
                    <div className="fixed inset-0 z-[9999] flex items-center justify-end">
                        {/* Backdrop */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setSelectedItem(null)}
                            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
                        />

                        {/* Drawer Content */}
                        <motion.div
                            initial={{ x: "100%" }}
                            animate={{ x: 0 }}
                            exit={{ x: "100%" }}
                            transition={{ type: "spring", damping: 25, stiffness: 200 }}
                            className="relative w-full max-w-md h-full bg-white shadow-2xl p-10 flex flex-col overflow-hidden"
                        >
                            <div className="flex justify-between items-center mb-10">
                                <h2 className="text-2xl font-black text-slate-900 tracking-tighter">Transaction Details</h2>
                                <button onClick={() => setSelectedItem(null)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                                    <X size={24} />
                                </button>
                            </div>

                            <div className="flex-1 overflow-y-auto space-y-8 pr-2 custom-scrollbar pb-10">
                                {/* Section 1: User Info (Added Safe Checks) */}
                                <DetailSection label="User Info" icon={<User size={14} />}>
                                    <p className="font-black text-slate-800">{selectedItem?.user?.fullName || "N/A"}</p>
                                    <p className="text-sm font-medium text-slate-500">{selectedItem?.user?.phone || "N/A"}</p>
                                    <p className="text-sm font-medium text-slate-500">{selectedItem?.user?.email || "N/A"}</p>
                                </DetailSection>

                                {/* Section 2: Payout Target */}
                                <DetailSection label="Payout Target" icon={<CreditCard size={14} />}>
                                    <p className="text-[9px] font-black text-amber-600 uppercase mb-2 tracking-widest">
                                        Request Method: {selectedItem?.method || 'N/A'}
                                    </p>
                                    {selectedItem?.paymentId && (
                                        <p className="font-mono text-slate-800 font-bold break-all bg-white p-3 rounded-xl border border-slate-100">
                                            {selectedItem.paymentId}
                                        </p>
                                    )}
                                    {selectedItem?.qrCodeUrl && (
                                        <div className="mt-4">
                                            <p className="text-[9px] font-black text-slate-400 uppercase mb-2">QR Code Provided</p>
                                            <img src={selectedItem.qrCodeUrl} alt="QR" className="rounded-3xl border border-slate-100 w-full shadow-sm" />
                                        </div>
                                    )}
                                </DetailSection>

                                {/* Section 3: Admin Audit */}
                                <DetailSection label="Admin Settlement" icon={<ShieldCheck size={14} />}>
                                    <div className="grid grid-cols-2 gap-4 mb-4">
                                        <div>
                                            <p className="text-[9px] font-black text-slate-400 uppercase">Processed By</p>
                                            <p className="text-xs font-bold text-slate-700">{selectedItem?.processedBy || 'In Progress'}</p>
                                        </div>
                                        <div>
                                            <p className="text-[9px] font-black text-slate-400 uppercase">Final Status</p>
                                            <span className="text-[10px] font-black text-emerald-500 uppercase">{selectedItem?.status}</span>
                                        </div>
                                    </div>
                                    <div>
                                        <p className="text-[9px] font-black text-slate-400 uppercase">UTR / Transaction ID</p>
                                        <p className="font-mono text-xs font-bold text-emerald-600 break-all">{selectedItem?.adminTransactionId || 'No ID Provided'}</p>
                                    </div>
                                </DetailSection>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

const DetailSection = ({ label, icon, children }) => (
    <div className="space-y-3">
        <div className="flex items-center gap-2 text-slate-400">
            {icon} <span className="text-[10px] font-black uppercase tracking-widest">{label}</span>
        </div>
        <div className="bg-[#F8FAFC] p-6 rounded-[2rem] border border-slate-100">
            {children}
        </div>
    </div>
);

export default AdminRefundHistory;