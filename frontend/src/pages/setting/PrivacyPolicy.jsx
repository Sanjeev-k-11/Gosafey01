import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
    ShieldCheck, Eye, Lock, Database, 
    MapPin, Share2, Bell, ArrowLeft, Info
} from 'lucide-react';

const PrivacyPolicy = () => {
    const navigate = useNavigate();

    const policies = [
        {
            icon: <Database className="text-blue-600" size={22} />,
            title: "Data Collection",
            content: "We collect your name, phone number, and profile details to create a secure identity for your rides and wallet transactions.",
            color: "bg-blue-50"
        },
        {
            icon: <MapPin className="text-emerald-600" size={22} />,
            title: "Location Privacy",
            content: "Background location is accessed only during active rides to ensure safety and accurate navigation for both users and drivers.",
            color: "bg-emerald-50"
        },
        {
            icon: <Lock className="text-indigo-600" size={22} />,
            title: "Payment Security",
            content: "We do not store card or bank details. All transactions are securely encrypted and processed by Razorpay (PCI-DSS Level 1 Compliant).",
            color: "bg-indigo-50"
        },
        {
            icon: <Share2 className="text-rose-600" size={22} />,
            title: "Third-Party Sharing",
            content: "Your data is never sold. It is shared only with essential partners like Google Maps (for routes) and Razorpay (for payments).",
            color: "bg-rose-50"
        }
    ];

    return (
        <div className="min-h-screen bg-[#FDFDFF] relative overflow-hidden font-sans">
            
            {/* --- PREMIUM GLOSSY BACKGROUND --- */}
            <div className="absolute top-[-5%] left-[-10%] w-[600px] h-[600px] bg-blue-100/30 rounded-full blur-[120px]" />
            <div className="absolute bottom-[0%] right-[-10%] w-[500px] h-[500px] bg-indigo-100/30 rounded-full blur-[120px]" />

            <div className="max-w-5xl mx-auto px-6 py-12 relative z-10">
                
                {/* BACK BUTTON */}
                <motion.button 
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    onClick={() => navigate(-1)}
                    className="group mb-12 flex items-center gap-3 text-slate-500 hover:text-indigo-600 transition-all"
                >
                    <div className="p-3 rounded-2xl bg-white shadow-sm border border-slate-100 group-hover:border-indigo-100 transition-all">
                        <ArrowLeft size={18} />
                    </div>
                    <span className="text-[10px] font-black uppercase tracking-[0.2em]">Return to App</span>
                </motion.button>

                {/* HEADER SECTION */}
                <div className="mb-20">
                    <motion.div 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-50 border border-blue-100 mb-6"
                    >
                        <ShieldCheck size={14} className="text-blue-600" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-blue-600">User Data Protection</span>
                    </motion.div>
                    
                    <motion.h1 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                        className="text-5xl md:text-7xl font-black text-slate-900 tracking-tight leading-tight"
                    >
                        Privacy <br />
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-500">Protection.</span>
                    </motion.h1>
                    <p className="mt-6 text-slate-500 text-lg font-medium max-w-2xl leading-relaxed">
                        We are committed to protecting your privacy. This policy explains how we handle your data with transparency and high-level security.
                    </p>
                </div>

                {/* GLOSSY POLICY GRID */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-16">
                    {policies.map((item, index) => (
                        <motion.div
                            key={index}
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: index * 0.1 }}
                            whileHover={{ y: -5 }}
                            className="group relative"
                        >
                            {/* Card Base */}
                            <div className="absolute inset-0 bg-white/50 backdrop-blur-xl rounded-[2.5rem] border border-white shadow-[0_8px_30px_rgb(0,0,0,0.03)] transition-all group-hover:shadow-blue-500/5" />
                            
                            <div className="relative p-10 h-full">
                                <div className={`w-14 h-14 ${item.color} rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-500`}>
                                    {item.icon}
                                </div>
                                <h3 className="text-xl font-black text-slate-900 mb-3 tracking-wide">{item.title}</h3>
                                <p className="text-slate-500 text-sm leading-relaxed font-medium">
                                    {item.content}
                                </p>
                            </div>
                        </motion.div>
                    ))}
                </div>

                {/* INFO BANNER */}
                <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 }}
                    className="p-8 md:p-12 rounded-[3rem] bg-slate-900 text-white relative overflow-hidden"
                >
                    <div className="absolute top-0 right-0 w-80 h-80 bg-blue-500/20 blur-[100px]" />
                    <div className="relative z-10 flex flex-col md:flex-row items-center gap-8">
                        <div className="p-5 bg-white/10 rounded-[2rem] backdrop-blur-md">
                            <Lock size={40} className="text-blue-400" />
                        </div>
                        <div className="text-left space-y-2">
                            <h4 className="text-2xl font-black tracking-tight">Your data is yours.</h4>
                            <p className="text-slate-400 text-sm leading-relaxed max-w-xl">
                                We implement industry-leading encryption and strict access controls to ensure your personal information remains confidential and secure at all times.
                            </p>
                        </div>
                    </div>
                </motion.div>

                {/* COMPLIANCE FOOTER */}
                <div className="mt-16 pt-10 border-t border-slate-100 flex flex-col md:flex-row justify-between items-center gap-6">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.5em]">
                        GDPR & Payment Compliant • 2026
                    </p>
                    <div className="flex items-center gap-3 text-slate-400">
                        <ShieldCheck size={16} />
                        <span className="text-[10px] font-black uppercase tracking-widest">End-to-End Encrypted</span>
                    </div>
                </div>

            </div>
        </div>
    );
};

export default PrivacyPolicy;