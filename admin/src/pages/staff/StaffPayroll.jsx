import React, { useState, useEffect, useContext } from 'react';
import { AppContext } from '../../context/AppContext';
import {
    Calculator, Download, CheckCircle,
    Clock, ShieldCheck, Landmark, Receipt, RefreshCw, AlertCircle,
    Wallet, Smartphone, Lock, RotateCcw
} from 'lucide-react';
import { toast } from 'react-toastify';
import { motion, AnimatePresence } from 'framer-motion';

const StaffPayroll = () => {
    const { authAxios } = useContext(AppContext);
    const [payrolls, setPayrolls] = useState([]);
    const [loading, setLoading] = useState(false);
    const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
    const [selectedDept, setSelectedDept] = useState("all");
    const currentYear = new Date().getFullYear();
    const years = Array.from(
        { length: 7 },
        (_, i) => currentYear - 3 + i
    );
    useEffect(() => {
        fetchPayrollData();
    }, [selectedMonth, selectedYear, selectedDept]);

    const fetchPayrollData = async () => {
        try {
            setLoading(true);
            const res = await authAxios.get(`/staffro/payroll/monthly?month=${selectedMonth}&year=${selectedYear}`);
            let data = res.data.data;
            if (selectedDept !== "all") data = data.filter(p => p.department === selectedDept);
            setPayrolls(data);
        } catch (err) {
            toast.error("Financial Sync Failed");
        } finally {
            setLoading(false);
        }
    };

    const hasPaidRecords = payrolls.some(p => p.status === 'paid');

    const generateNodesPayroll = async () => {
        // SECURITY CHECK: Prevent accidental re-generation if payments are already done
        if (hasPaidRecords) {
            const confirm = window.confirm("Paid records detected for this period. Regenerating will reset unpaid nodes but keep 'Paid' nodes locked. Proceed with logic recalculation?");
            if (!confirm) return;
        }

        try {
            setLoading(true);
            const res = await authAxios.post('/staffro/payroll/generate', {
                month: selectedMonth,
                year: selectedYear,
                department: selectedDept
            });
            if (res.data.success) {
                toast.success("Financial Pipeline Updated");
                fetchPayrollData();
            }
        } catch (err) {
            toast.error("Generation Protocol Error");
        } finally {
            setLoading(false);
        }
    };

    const handleStatusChange = async (id, status) => {
        try {
            // Logic: Using 'upi' as the payment method
            const res = await authAxios.patch(`/staffro/payroll/status/${id}`, {
                status,
                paymentMethod: 'upi'
            });
            if (res.data.success) {
                toast.success(`Transaction Verified via UPI: ${status.toUpperCase()}`);
                fetchPayrollData();
            }
        } catch (err) {
            toast.error("Protocol Error during UPI Verification");
        }
    };

    const exportPayrollCSV = () => {
        const headers = "Employee ID,Name,Dept,Base,Deductions,Net Salary,Payment Method,Status\n";
        const rows = payrolls.map(p =>
            `${p.staff?.employeeId},${p.staff?.name},${p.department},${p.baseSalary},${p.totalDeduction},${p.finalSalary},UPI,${p.status}`
        ).join("\n");
        const blob = new Blob([headers + rows], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `UPI_Payroll_${selectedMonth}_${selectedYear}.csv`;
        a.click();
    };

    return (
        <div className="min-h-screen bg-[#F8FAFC] pt-32 pb-10 px-4 md:px-10 font-sans">
            <div className="max-w-[1600px] mx-auto">

                {/* --- TOP HUD --- */}
                <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end mb-12 gap-8">
                    <div className="space-y-3">
                        <div className="flex items-center gap-3">
                            <span className="w-3 h-3 bg-blue-600 rounded-full animate-pulse"></span>
                            <p className="text-[10px] font-black uppercase tracking-[0.5em] text-slate-400">UPI Transaction Registry</p>
                        </div>
                        <h1 className="text-5xl md:text-7xl font-black text-slate-900 tracking-tighter uppercase italic leading-none">
                            Payroll <span className="text-blue-600">Nodes</span>
                        </h1>
                    </div>

                    <div className="flex flex-wrap gap-4">
                        <SummaryBox
                            label="UPI Total Payout"
                            value={`₹ ${payrolls.reduce((acc, p) => acc + p.finalSalary, 0).toLocaleString()}`}
                            icon={<Smartphone className="text-blue-600" />}
                        />
                        <SummaryBox
                            label="Unpaid Nodes"
                            value={payrolls.filter(p => p.status !== 'paid').length}
                            icon={hasPaidRecords ? <AlertCircle className="text-amber-500" /> : <Clock className="text-slate-400" />}
                        />
                        <button
                            onClick={generateNodesPayroll}
                            className={`px-10 py-5 rounded-[2.5rem] font-black text-xs uppercase tracking-widest transition-all shadow-2xl flex items-center gap-3 ${hasPaidRecords ? 'bg-amber-500 text-white' : 'bg-slate-900 text-white hover:bg-blue-600'}`}
                        >
                            {hasPaidRecords ? <RotateCcw size={20} /> : <Calculator size={20} />}
                            {hasPaidRecords ? 'Sync Unpaid Nodes' : 'Generate Cycle'}
                        </button>
                    </div>
                </div>

                {/* --- COMMAND CENTER (FILTERS) --- */}
                <div className="bg-white p-3 rounded-[3rem] shadow-xl shadow-slate-200/50 mb-10 flex flex-col lg:flex-row gap-3 border border-white">
                    <div className="flex flex-1 gap-2">
                        <select value={selectedMonth} onChange={(e) => setSelectedMonth(Number(e.target.value))} className="bg-slate-50 text-slate-900 px-8 py-5 rounded-[2rem] font-black text-[10px] uppercase tracking-widest outline-none border-none">
                            {["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"].map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
                        </select>
                        <select
                            value={selectedYear}
                            onChange={(e) => setSelectedYear(Number(e.target.value))}
                            className="bg-slate-50 text-slate-900 px-8 py-5 rounded-[2rem] font-black text-[10px] uppercase tracking-widest outline-none border-none"
                        >
                            {years.map(y => (
                                <option key={y} value={y}>{y}</option>
                            ))}
                        </select>
                    </div>

                    <div className="flex gap-2">
                        <select value={selectedDept} onChange={(e) => setSelectedDept(e.target.value)} className="bg-slate-50 text-slate-500 px-10 py-5 rounded-[2rem] font-black text-[10px] uppercase tracking-widest outline-none appearance-none">
                            <option value="all">Global Unit Filter</option>
                            {["HR", "Operations", "Support", "Finance", "Technical"].map(d => <option key={d} value={d}>{d} Unit</option>)}
                        </select>
                        <button onClick={exportPayrollCSV} className="bg-white text-slate-900 border border-slate-100 px-8 py-5 rounded-[2rem] font-black text-[10px] uppercase tracking-widest hover:bg-slate-50 transition-all flex items-center gap-3">
                            <Download size={18} /> Export CSV
                        </button>
                    </div>
                </div>

                {/* --- DATA REGISTRY --- */}
                {loading ? (
                    <div className="h-96 flex flex-col items-center justify-center">
                        <RefreshCw className="animate-spin text-blue-600 mb-4" size={50} />
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Compiling Financial Data...</p>
                    </div>
                ) : (
                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-[4rem] shadow-2xl shadow-slate-200/60 overflow-hidden border border-white">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead className="bg-slate-50 border-b border-slate-100 text-slate-400">
                                    <tr>
                                        <th className="p-10 text-[10px] font-black uppercase tracking-widest">Personnel Node</th>
                                        <th className="p-10 text-[10px] font-black uppercase tracking-widest text-center">Base (Monthly)</th>
                                        <th className="p-10 text-[10px] font-black uppercase tracking-widest text-center text-red-500">Deductions</th>
                                        <th className="p-10 text-[10px] font-black uppercase tracking-widest text-center">UPI Net Payout</th>
                                        <th className="p-10 text-[10px] font-black uppercase tracking-widest text-center">Status</th>
                                        <th className="p-10 text-[10px] font-black uppercase tracking-widest text-right">UPI Protocol</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    <AnimatePresence>
                                        {payrolls.map((row) => (
                                            <PayrollRow
                                                key={row._id}
                                                row={row}
                                                onApprove={() => handleStatusChange(row._id, 'approved')}
                                                onPay={() => handleStatusChange(row._id, 'paid')}
                                            />
                                        ))}
                                    </AnimatePresence>
                                </tbody>
                            </table>
                        </div>
                        {payrolls.length === 0 && (
                            <div className="p-20 text-center flex flex-col items-center opacity-30">
                                <AlertCircle size={60} className="mb-4" />
                                <p className="font-black text-xs uppercase tracking-[0.3em]">No Transaction History for this Node</p>
                            </div>
                        )}
                    </motion.div>
                )}
            </div>
        </div>
    );
};

/* --- SUB-COMPONENTS --- */

const SummaryBox = ({ label, value, icon }) => (
    <div className="bg-white px-8 py-6 rounded-[2.5rem] border border-slate-100 shadow-sm flex flex-col justify-center min-w-[220px]">
        <div className="flex items-center gap-2 mb-1">
            <div className="p-1.5 bg-slate-50 rounded-lg">{icon}</div>
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{label}</p>
        </div>
        <p className="text-3xl font-black text-slate-900 tracking-tighter">{value}</p>
    </div>
);

const PayrollRow = ({ row, onApprove, onPay }) => {
    const isPaid = row.status === 'paid';

    return (
        <motion.tr layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} className={`group hover:bg-slate-50/50 transition-colors ${isPaid ? 'opacity-70' : ''}`}>
            <td className="p-10">
                <div className="flex items-center gap-5">
                    <div className="relative">
                        <img src={row.staff?.profileImage} className={`w-16 h-16 rounded-[1.5rem] object-cover border-4 border-white shadow-md transition-all ${!isPaid && 'grayscale group-hover:grayscale-0'}`} />
                        {isPaid && (
                            <div className="absolute -bottom-1 -right-1 bg-green-500 text-white p-1 rounded-full border-2 border-white shadow-lg">
                                <CheckCircle size={12} />
                            </div>
                        )}
                    </div>
                    <div>
                        <p className="font-black text-slate-900 uppercase tracking-tight text-lg leading-none">{row.staff?.name}</p>
                        <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-widest">{row.staff?.employeeId} • {row.department}</p>
                    </div>
                </div>
            </td>
            <td className="p-10 text-center font-black text-slate-700">₹ {row.baseSalary.toLocaleString()}</td>
            <td className="p-10 text-center">
                <p className="font-black text-red-600 leading-none">₹ {row.totalDeduction.toLocaleString()}</p>
                <p className="text-[8px] font-black text-slate-300 uppercase mt-1 tracking-widest">ABSENTS / TAX / PF</p>
            </td>
            <td className="p-10 text-center">
                <p className={`font-black text-2xl tracking-tighter ${isPaid ? 'text-green-600' : 'text-blue-600'}`}>₹ {row.finalSalary.toLocaleString()}</p>
                <p className="text-[8px] font-black text-slate-300 uppercase mt-1 tracking-widest flex items-center justify-center gap-1">
                    {isPaid ? <><Lock size={8} /> Record Locked</> : <><Smartphone size={8} /> Method: UPI</>}
                </p>
            </td>
            <td className="p-10 text-center">
                <span className={`px-5 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest ${row.status === 'paid' ? 'bg-green-100 text-green-600' :
                    row.status === 'approved' ? 'bg-blue-100 text-blue-600' : 'bg-amber-100 text-amber-600'
                    }`}>
                    {row.status}
                </span>
            </td>
            <td className="p-10 text-right">
                <div className="flex justify-end gap-2">
                    {!isPaid ? (
                        <>
                            {row.status === 'generated' && (
                                <button onClick={onApprove} className="bg-blue-600 text-white p-4 rounded-2xl hover:bg-slate-900 transition-all shadow-lg">
                                    <ShieldCheck size={18} />
                                </button>
                            )}
                            {row.status === 'approved' && (
                                <button onClick={onPay} className="bg-slate-900 text-white px-6 py-4 rounded-2xl hover:bg-green-600 transition-all shadow-xl flex items-center gap-2">
                                    <Smartphone size={18} />
                                    <span className="text-[10px] font-black uppercase">Pay UPI</span>
                                </button>
                            )}
                        </>
                    ) : (
                        <button className="bg-slate-100 text-slate-400 px-6 py-4 rounded-2xl cursor-not-allowed flex items-center gap-2">
                            <Receipt size={18} />
                            <span className="text-[9px] font-black uppercase italic">Paid</span>
                        </button>
                    )}
                </div>
            </td>
        </motion.tr>
    );
};

export default StaffPayroll;