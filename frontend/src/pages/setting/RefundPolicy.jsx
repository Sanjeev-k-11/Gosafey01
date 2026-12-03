import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
    ArrowLeft, Wallet, RotateCcw, Clock, 
    ShieldCheck, Zap, HelpCircle, Landmark, CreditCard
} from 'lucide-react';

const RefundPolicy = () => {
    const navigate = useNavigate();

    const sections = [
        {
            icon: <Wallet className="text-blue-600" size={24} />,
            title: "1. Wallet & Balances",
            content: "Funds added via top-ups are held securely. You may request a withdrawal of your unused balance to your bank account at any time through the 'Withdraw' section.",
            color: "bg-blue-500/10"
        },
        {
            icon: <CreditCard className="text-indigo-600" size={24} />,
            title: "2. Original Source Policy",
            content: "In compliance with banking regulations, refunds can ONLY be processed back to the original payment method (UPI, Card, or NetBanking) used during the transaction.",
            color: "bg-indigo-500/10"
        },
        {
            icon: <Clock className="text-amber-600" size={24} />,
            title: "3. The 5-7 Day Window",
            content: "Once we initiate the refund, it passes through Razorpay to your bank. While we process it instantly, banks typically take 5 to 7 working days to credit the amount.",
            color: "bg-amber-500/10"
        },
        {
            icon: <RotateCcw className="text-emerald-600" size={24} />,
            title: "4. Failed Bookings",
            content: "If a transaction fails but money is debited, or if a driver cancels, the amount is automatically rolled back to your wallet or source account immediately.",
            color: "bg-emerald-500/10"
        }
    ];

    return (
        <div className="min-h-screen bg-[#FDFDFF] relative overflow-hidden font-sans">
            
            {/* --- PREMIUM LIGHT GLOW EFFECTS --- */}
            <div className="absolute top-[-5%] right-[-5%] w-[400px] h-[400px] bg-blue-200/30 rounded-full blur-[100px]" />
            <div className="absolute bottom-[10%] left-[-5%] w-[400px] h-[400px] bg-indigo-200/30 rounded-full blur-[100px]" />

            <div className="max-w-5xl mx-auto px-6 py-12 relative z-10">
                
                {/* BACK BUTTON */}
                <motion.button 
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    onClick={() => navigate(-1)}
                    className="group mb-10 flex items-center gap-3 text-slate-500 hover:text-indigo-600 transition-all"
                >
                    <div className="p-3 rounded-2xl bg-white shadow-sm border border-slate-100 group-hover:shadow-md group-hover:border-indigo-100 transition-all">
                        <ArrowLeft size={18} />
                    </div>
                    <span className="text-[10px] font-black uppercase tracking-[0.2em]">Back to App</span>
                </motion.button>

                {/* HEADER */}
                <div className="mb-16">
                    <motion.div 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-indigo-50 border border-indigo-100 mb-6"
                    >
                        <ShieldCheck size={14} className="text-indigo-600" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600">Razorpay Verified Process</span>
                    </motion.div>
                    
                    <motion.h1 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                        className="text-5xl md:text-6xl font-black text-slate-900 tracking-tight leading-tight"
                    >
                        Refund & <br />
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-blue-500">Cancellation</span>
                    </motion.h1>
                </div>

                {/* GLOSSY GRID */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-16">
                    {sections.map((item, index) => (
                        <motion.div
                            key={index}
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: index * 0.1 }}
                            whileHover={{ y: -8 }}
                            className="group relative"
                        >
                            <div className="absolute inset-0 bg-white/40 backdrop-blur-xl rounded-[2.5rem] border border-white shadow-[0_8px_30px_rgb(0,0,0,0.04)]" />
                            
                            <div className="relative p-10 flex flex-col h-full">
                                <div className={`w-14 h-14 ${item.color} rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-500`}>
                                    {item.icon}
                                </div>
                                
                                <h3 className="text-xl font-black text-slate-900 mb-3 tracking-wide">
                                    {item.title}
                                </h3>
                                <p className="text-slate-500 text-sm leading-relaxed font-medium">
                                    {item.content}
                                </p>
                            </div>
                        </motion.div>
                    ))}
                </div>

                {/* ENHANCED REFUND TIMELINE VISUAL */}
                <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    className="bg-white/60 border border-slate-100 rounded-[3rem] p-8 md:p-12 mb-16"
                >
                    <h2 className="text-2xl font-black text-slate-900 mb-8 flex items-center gap-3">
                        <Landmark className="text-indigo-600" />
                        Understanding the Timeline
                    </h2>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
                        {/* Connecting Line (Desktop) */}
                        <div className="hidden md:block absolute top-1/2 left-0 w-full h-[2px] bg-slate-100 -translate-y-12 z-0" />
                        
                        {[
                            { step: "01", label: "Initiation", desc: "Refund approved and sent to Razorpay immediately." },
                            { step: "02", label: "Processing", desc: "Razorpay routes the funds to your issuing bank." },
                            { step: "03", label: "Settlement", desc: "Bank credits your account (5-7 business days)." }
                        ].map((s, i) => (
                            <div key={i} className="relative z-10 flex flex-col items-center text-center">
                                <div className="w-12 h-12 rounded-full bg-white border-4 border-indigo-50 text-indigo-600 flex items-center justify-center font-black mb-4 shadow-sm">
                                    {s.step}
                                </div>
                                <h4 className="font-black text-slate-900 text-sm uppercase tracking-widest mb-2">{s.label}</h4>
                                <p className="text-slate-500 text-xs font-medium px-4">{s.desc}</p>
                            </div>
                        ))}
                    </div>
                    
                    <div className="mt-10 p-6 bg-amber-50/50 rounded-2xl border border-amber-100">
                        <p className="text-[11px] text-amber-700 font-bold uppercase tracking-wider leading-relaxed text-center">
                            Note: The 5-7 day timeline is governed by banking protocols. Once the Refund ID is generated, the timeline depends entirely on your bank's internal clearing cycle.
                        </p>
                    </div>
                </motion.div>

                {/* FAQ / HELP BANNER */}
                <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 }}
                    className="p-8 rounded-[3rem] bg-slate-900 text-white relative overflow-hidden shadow-2xl"
                >
                    <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/20 blur-[80px]" />
                    <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
                        <div className="flex items-center gap-5">
                            <div className="p-4 bg-white/10 rounded-2xl backdrop-blur-lg">
                                <HelpCircle size={28} className="text-indigo-400" />
                            </div>
                            <div className="text-left">
                                <h4 className="text-lg font-black tracking-wide">Need more help?</h4>
                                <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Our support team is available 24/7</p>
                            </div>
                        </div>
                        <button className="px-8 py-4 bg-white text-slate-900 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-indigo-50 transition-all active:scale-95" onClick={()=>navigate('/contact-us')}>
                            Contact Support
                        </button>
                    </div>
                </motion.div>

                {/* FOOTER */}
                <div className="mt-16 text-center">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.6em]">
                        Verified by Razorpay Compliance • 2026
                    </p>
                </div>
            </div>
        </div>
    );
};

export default RefundPolicy;