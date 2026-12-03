import React, { useState, useContext } from 'react';
import { AppContext } from '../context/AppContext';
import axios from 'axios';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { Trash2, ShieldAlert, ArrowLeft, Loader2, ShieldCheck, AlertCircle } from 'lucide-react';

const DeleteAccount = () => {
    const { backendUrl, token, logout } = useContext(AppContext);
    const [step, setStep] = useState('button'); // button -> otp-input
    const [otp, setOtp] = useState('');
    const [loading, setLoading] = useState(false);

    const requestDeletion = async () => {
        setLoading(true);
        try {
            await axios.post(`${backendUrl}/user/request-otp`, {}, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setStep('otp-input');
            toast.success("OTP sent for verification");
        } catch (err) {
            toast.error("Failed to send OTP");
        } finally {
            setLoading(false);
        }
    };

    const confirmDeletion = async () => {
        if (!otp) return toast.error("Please enter the OTP");
        setLoading(true);
        try {
            const res = await axios.post(`${backendUrl}/user/confirm-deletion`, { otp }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            toast.success(res.data.message);
            setTimeout(() => logout(), 2000);
        } catch (err) {
            toast.error(err.response?.data?.message || "Invalid OTP");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex items-center justify-center p-4 mt-8 sm:mt-12 md:mt-0">
            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="relative overflow-hidden w-full max-w-md bg-white/70 backdrop-blur-xl border border-red-100 shadow-[0_20px_50px_rgba(0,0,0,0.1)] rounded-[2.5rem] p-8"
            >
                {/* Glossy Background Accents */}
                <div className="absolute -top-10 -right-10 w-32 h-32 bg-red-100/50 rounded-full blur-3xl" />
                <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-orange-100/50 rounded-full blur-3xl" />

                <AnimatePresence mode="wait">
                    {step === 'button' ? (
                        <motion.div
                            key="step1"
                            initial={{ x: -20, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                            exit={{ x: 20, opacity: 0 }}
                            className="relative z-10 text-center"
                        >
                            <div className="w-20 h-20 bg-red-50 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-inner">
                                <ShieldAlert size={40} className="text-red-500" />
                            </div>

                            <h3 className="text-2xl font-black text-gray-900 mb-2">Delete Account</h3>
                            <p className="text-gray-500 text-sm leading-relaxed mb-8">
                                This action will <span className="font-bold text-red-600">temporarily deactivate your account for 30 days</span>.
                                During this period, your profile, rides, and activity will be hidden and you won’t be able to use the app.
                                <br /><br />
                                If you change your mind, simply log in within these 30 days to restore your account instantly.
                                <br /><br />
                                After 30 days, <span className="font-bold text-red-600">your account and all associated data will be permanently deleted</span>
                                and cannot be recovered.
                            </p>


                            <div className="flex flex-col gap-3">
                                <button
                                    onClick={requestDeletion}
                                    disabled={loading}
                                    className="group relative flex items-center justify-center gap-2 w-full bg-red-600 hover:bg-red-700 text-white py-4 rounded-2xl font-bold transition-all shadow-lg shadow-red-200 active:scale-95 disabled:opacity-70"
                                >
                                    {loading ? <Loader2 className="animate-spin" size={20} /> : <Trash2 size={18} />}
                                    {loading ? 'Requesting OTP...' : 'Delete My Account'}
                                </button>

                                <div className="flex items-center justify-center gap-2 mt-4 p-3 bg-amber-50 rounded-xl border border-amber-100">
                                    <AlertCircle size={14} className="text-amber-600" />
                                    <span className="text-[11px] font-bold text-amber-700 uppercase tracking-tight">Recovery possible within 30 days</span>
                                </div>
                            </div>
                        </motion.div>
                    ) : (
                        <motion.div
                            key="step2"
                            initial={{ x: 20, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                            exit={{ x: -20, opacity: 0 }}
                            className="relative z-10"
                        >
                            <button
                                onClick={() => setStep('button')}
                                className="flex items-center gap-2 text-gray-400 hover:text-gray-900 transition-colors mb-6 font-bold text-sm"
                            >
                                <ArrowLeft size={16} /> Cancel Request
                            </button>

                            <div className="flex flex-col items-center text-center mb-8">
                                <div className="w-16 h-16 bg-emerald-50 rounded-2xl flex items-center justify-center mb-4 shadow-inner">
                                    <ShieldCheck size={32} className="text-emerald-500" />
                                </div>
                                <h3 className="text-xl font-black text-gray-900">Security Check</h3>
                                <p className="text-gray-400 text-xs font-medium">Enter the 6-digit code sent to your registered device</p>
                            </div>

                            <div className="space-y-4">
                                <input
                                    type="text"
                                    placeholder="Enter OTP"
                                    value={otp}
                                    onChange={(e) => setOtp(e.target.value)}
                                    maxLength={6}
                                    className="w-full bg-gray-50 border-2 border-gray-100 focus:border-red-500 rounded-2xl py-4 px-4 text-center text-2xl font-black tracking-[0.5em] outline-none transition-all placeholder:text-gray-200 placeholder:tracking-normal"
                                />

                                <button
                                    onClick={confirmDeletion}
                                    disabled={loading}
                                    className="w-full bg-gray-900 hover:bg-black text-white py-4 rounded-2xl font-black text-sm uppercase tracking-widest transition-all shadow-xl active:scale-95 flex items-center justify-center gap-2"
                                >
                                    {loading ? <Loader2 className="animate-spin" size={20} /> : 'Verify & Deactivate'}
                                </button>

                                <p className="text-center text-[10px] text-gray-400 font-bold uppercase py-2">
                                    Your session will be logged out automatically
                                </p>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.div>
        </div>
    );
};

export default DeleteAccount;