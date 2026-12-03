import React, { useState, useContext, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AppContext } from '../../context/AppContext';
import {
    ArrowLeft, Wallet, QrCode, CreditCard,
    Upload, Info, CheckCircle2, Loader2, RotateCcw,
    History
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

const RequestRefund = () => {
    const { user, authAxios, fetchUserData } = useContext(AppContext);
    const navigate = useNavigate();

    const [method, setMethod] = useState('original_source');
    const [formData, setFormData] = useState({ amount: '', paymentId: '', reason: '' });
    const [eligibleTransactions, setEligibleTransactions] = useState([]);
    const [refundHistory, setRefundHistory] = useState([]); // <--- Naya state
    const [qrFile, setQrFile] = useState(null);
    const [preview, setPreview] = useState(null);
    const [loading, setLoading] = useState(false);

    // 1. Refund History Fetch karein taaki pata chale kaunse refund ho chuke hain
    const fetchHistory = async () => {
        try {
            const res = await authAxios.get('/user/wallet/refund-history');
            if (res.data.success) {
                setRefundHistory(res.data.refunds);
            }
        } catch (err) {
            console.error("History fetch failed", err);
        }
    };

    useEffect(() => {
        fetchHistory();
    }, []);

    // 2. Logic: Filter out transactions that are already in refundHistory
    useEffect(() => {
        if (user?.walletTransactions) {
            // Un paymentIds ki list banayein jo pehle se refund request mein hain
            const usedPaymentIds = refundHistory.map(rh => rh.paymentId);

            const onlineTxns = user.walletTransactions.filter(t =>
                t.type === 'credit' &&
                t.razorpay_payment_id &&
                !usedPaymentIds.includes(t.razorpay_payment_id) // <--- Yeh line purani requests ko hategi
            );
            const sortedTxns = onlineTxns.sort(
                (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
            );

            setEligibleTransactions(sortedTxns.slice(0, 2));
        }
    }, [user, refundHistory]); // <--- Dependency mein refundHistory zaroori hai

    const handleFile = (e) => {
        const file = e.target.files[0];
        if (file) {
            setQrFile(file);
            setPreview(URL.createObjectURL(file));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (Number(formData.amount) > user?.walletBalance) {
            return toast.error("Amount exceeds wallet balance");
        }
        if (method === 'upi' && !formData.paymentId) {
            return toast.error("Please provide UPI ID");
        }
        if (method === 'original_source' && !formData.paymentId) {
            return toast.error("Please select an original transaction");
        }
        if (method === 'qr_code' && !qrFile) {
            return toast.error("Please upload your QR Code");
        }

        setLoading(true);
        const data = new FormData();
        data.append('amount', formData.amount);
        data.append('method', method);
        data.append('paymentId', formData.paymentId);
        data.append('reason', formData.reason);
        if (qrFile) data.append('qrCode', qrFile);

        try {
            const res = await authAxios.post('/user/wallet/refund-request', data);
            if (res.data.success) {
                toast.success("Refund Request Submitted!");
                fetchUserData();
                navigate('/setting5');
            }
        } catch (err) {
            toast.error(err.response?.data?.message || "Submission failed");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#F8FAFC] p-6 pb-32 mt-8 md:mt-0">
            <div className="max-w-xl mx-auto space-y-8">

                {/* HEADER */}
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate(-1)} className="p-3 bg-white rounded-2xl shadow-sm"><ArrowLeft size={20} /></button>
                    <h1 className="text-xl font-black text-slate-900">Refund Request</h1>
                    <div className="flex items-center gap-3 bg-white p-3 rounded-2xl border border-slate-100 shadow-sm cursor-pointer" onClick={() => navigate('/statusrewallet')}>
                        <div className="bg-rose-50 p-2 rounded-full"><RotateCcw size={20} className="text-rose-500" /></div>
                        <div>
                            <p className="text-[11px] font-black uppercase tracking-widest text-slate-500">Status</p>
                            <p className="text-xs font-semibold text-slate-900">Refund</p>
                        </div>
                    </div>
                </div>

                {/* BALANCE CARD */}
                <div className="bg-slate-900 rounded-[2.5rem] p-8 text-white flex justify-between items-center overflow-hidden relative">
                    <div className="relative z-10">
                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Refundable Balance</p>
                        <h2 className="text-4xl font-black mt-1">₹{user?.walletBalance || 0}</h2>
                    </div>
                    <Wallet className="opacity-10 absolute -right-4 -bottom-4" size={120} />
                </div>

                {/* FORM */}
                <form onSubmit={handleSubmit} className="space-y-6">

                    {/* Amount Input */}
                    <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-2">Amount to Refund</label>
                        <input
                            type="number" required
                            className="w-full px-6 py-5 bg-white border border-slate-100 rounded-3xl font-black text-xl focus:ring-2 focus:ring-amber-500 transition-all"
                            placeholder="0.00"
                            value={formData.amount}
                            onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                        />
                    </div>

                    {/* Method Selector */}
                    <div className="grid grid-cols-3 gap-2">
                        <button
                            type="button" onClick={() => { setMethod('original_source'); setFormData({ ...formData, paymentId: '' }); }}
                            className={`p-4 rounded-2xl border-2 flex flex-col items-center justify-center gap-2 transition-all ${method === 'original_source' ? 'border-amber-500 bg-amber-50 text-amber-600' : 'border-white bg-white text-slate-400'}`}
                        >
                            <History size={20} />
                            <span className="text-[9px] font-black uppercase text-center">Original Source</span>
                        </button>
                        <button
                            type="button" onClick={() => { setMethod('upi'); setFormData({ ...formData, paymentId: '' }); }}
                            className={`p-4 rounded-2xl border-2 flex flex-col items-center justify-center gap-2 transition-all ${method === 'upi' ? 'border-amber-500 bg-amber-50 text-amber-600' : 'border-white bg-white text-slate-400'}`}
                        >
                            <CreditCard size={20} />
                            <span className="text-[9px] font-black uppercase text-center">Manual UPI</span>
                        </button>
                        <button
                            type="button" onClick={() => { setMethod('qr_code'); setFormData({ ...formData, paymentId: '' }); }}
                            className={`p-4 rounded-2xl border-2 flex flex-col items-center justify-center gap-2 transition-all ${method === 'qr_code' ? 'border-amber-500 bg-amber-50 text-amber-600' : 'border-white bg-white text-slate-400'}`}
                        >
                            <QrCode size={20} />
                            <span className="text-[9px] font-black uppercase text-center">Manual QR</span>
                        </button>
                    </div>

                    {/* Conditional Inputs */}
                    <AnimatePresence mode="wait">
                        {method === 'original_source' && (
                            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} key="source" className="space-y-3">
                                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-2">Select Previous Payment</label>
                                {eligibleTransactions.length > 0 ? (
                                    <div className="space-y-2 max-h-48 overflow-y-auto pr-2">
                                        {eligibleTransactions.map((txn, index) => (
                                            <div
                                                key={index}
                                                onClick={() => setFormData({ ...formData, paymentId: txn.razorpay_payment_id, amount: txn.amount })}
                                                className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex justify-between items-center ${formData.paymentId === txn.razorpay_payment_id ? 'border-amber-500 bg-amber-50' : 'bg-white border-slate-50'}`}
                                            >
                                                <div>
                                                    <p className="text-xs font-bold text-slate-900">₹{txn.amount}</p>
                                                    <p className="text-[10px] text-slate-400">{new Date(txn.timestamp).toLocaleDateString()}</p>
                                                </div>
                                                <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${formData.paymentId === txn.razorpay_payment_id ? 'border-amber-500 bg-amber-500' : 'border-slate-200'}`}>
                                                    {formData.paymentId === txn.razorpay_payment_id && <CheckCircle2 size={12} className="text-white" />}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="p-4 bg-slate-100 rounded-2xl text-center text-[10px] font-bold text-slate-500 uppercase">No eligible online payments found</div>
                                )}
                            </motion.div>
                        )}

                        {method === 'upi' && (
                            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} key="upi">
                                <input
                                    type="text" placeholder="GPay / PhonePe / UPI ID"
                                    className="w-full px-6 py-4 bg-white border border-slate-100 rounded-2xl font-bold"
                                    value={formData.paymentId}
                                    onChange={(e) => setFormData({ ...formData, paymentId: e.target.value })}
                                />
                            </motion.div>
                        )}

                        {method === 'qr_code' && (
                            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} key="qr" className="space-y-4">
                                <label className="flex flex-col items-center justify-center w-full h-48 bg-white border-2 border-dashed border-slate-200 rounded-[2.5rem] cursor-pointer hover:bg-slate-50 overflow-hidden">
                                    {preview ? (
                                        <img src={preview} alt="QR Preview" className="w-full h-full object-contain" />
                                    ) : (
                                        <div className="flex flex-col items-center gap-2">
                                            <Upload size={32} className="text-slate-300" />
                                            <span className="text-[10px] font-black text-slate-400 uppercase text-center">Tap to upload QR image</span>
                                        </div>
                                    )}
                                    <input type="file" hidden accept="image/*" onChange={handleFile} />
                                </label>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Reason */}
                    <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-2">Reason for Refund</label>
                        <textarea
                            required rows="3"
                            className="w-full px-6 py-4 bg-white border border-slate-100 rounded-2xl font-bold text-sm"
                            placeholder="Why do you want a refund?"
                            value={formData.reason}
                            onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                        />
                    </div>

                    {/* INFO BOX */}
                    <div className="bg-amber-50 p-5 rounded-[2rem] flex gap-4">
                        <Info size={20} className="text-amber-600 shrink-0" />
                        <p className="text-[11px] font-medium text-amber-700 leading-relaxed">
                            {method === 'original_source'
                                ? "Money will be sent back to the same bank/card you used for payment via Razorpay."
                                : "Refunds are processed manually by the admin to your provided UPI/QR."}
                        </p>
                    </div>

                    <button
                        disabled={loading || !formData.amount || Number(formData.amount) > user?.walletBalance}
                        className="w-full py-6 bg-slate-900 text-white rounded-[2rem] font-black text-sm uppercase tracking-widest shadow-xl shadow-slate-200 flex items-center justify-center gap-3 disabled:opacity-50 transition-all active:scale-95"
                    >
                        {loading ? <Loader2 className="animate-spin" /> : <><CheckCircle2 size={18} /> Submit Request</>}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default RequestRefund;