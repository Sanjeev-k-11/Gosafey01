import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, Wallet, UserCheck, CreditCard, Scale } from 'lucide-react';

const TermsAndConditionss = () => {
    const navigate = useNavigate();

    const sections = [
        {
            icon: <Scale className="text-indigo-400" size={24} />,
            title: "1. Services",
            content: "Our app provides a cutting-edge platform to connect users with independent drivers for seamless ride-hailing and parcel delivery services."
        },
        {
            icon: <Wallet className="text-emerald-400" size={24} />,
            title: "2. Wallet Usage",
            content: "Users are solely responsible for transactions. Wallet balances are non-transferable and secured with encrypted protocols."
        },
        {
            icon: <UserCheck className="text-amber-400" size={24} />,
            title: "3. User Conduct",
            content: "We maintain a zero-tolerance policy for unprofessional behavior. Manipulation of the system results in immediate permanent termination."
        },
        {
            icon: <CreditCard className="text-rose-400" size={24} />,
            title: "4. Payment Gateway",
            content: "All financial processing is handled by Razorpay. By using our services, you agree to their secure processing terms."
        }
    ];

    return (
        <div className="min-h-screen bg-[#0F172A] relative overflow-hidden font-sans selection:bg-indigo-500/30">
            
            {/* --- GLOSSY BACKGROUND EFFECTS --- */}
            {/* Glowing Light Orbs */}
            <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-indigo-600/20 rounded-full blur-[120px] animate-pulse" />
            <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-purple-600/20 rounded-full blur-[120px] animate-pulse delay-700" />
            
            <div className="max-w-4xl mx-auto px-6 py-12 relative z-10">
                
                {/* BACK BUTTON */}
                <motion.button 
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    onClick={() => navigate(-1)}
                    className="group mb-8 flex items-center gap-3 text-slate-400 hover:text-white transition-colors"
                >
                    <div className="p-3 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md group-hover:bg-white/10 transition-all">
                        <ArrowLeft size={20} />
                    </div>
                    <span className="text-sm font-bold uppercase tracking-widest">Go Back</span>
                </motion.button>

                {/* HEADER */}
                <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mb-12"
                >
                    <div className="flex items-center gap-3 mb-4">
                        <div className="h-[1px] w-12 bg-indigo-500"></div>
                        <span className="text-indigo-400 font-black text-xs uppercase tracking-[0.3em]">Legal Document</span>
                    </div>
                    <h1 className="text-5xl md:text-6xl font-black text-white tracking-tight leading-tight">
                        Terms & <br />
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400">Conditions</span>
                    </h1>
                </motion.div>

                {/* MAIN GLOSSY CARD CONTAINER */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {sections.map((item, index) => (
                        <motion.div
                            key={index}
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.1 }}
                            whileHover={{ y: -5, transition: { duration: 0.2 } }}
                            className="group relative p-[1px] rounded-[2.5rem] overflow-hidden transition-all shadow-2xl hover:shadow-indigo-500/10"
                        >
                            {/* Gradient Border Effect */}
                            <div className="absolute inset-0 bg-gradient-to-br from-white/20 via-transparent to-transparent opacity-100" />
                            
                            {/* The Glass Content */}
                            <div className="relative h-full bg-slate-900/40 backdrop-blur-2xl rounded-[2.5rem] p-8 border border-white/5">
                                {/* Light Highlight on Top Left */}
                                <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-white/5 to-transparent pointer-events-none rounded-[2.5rem]" />
                                
                                <div className="mb-6 w-14 h-14 rounded-2xl bg-white/5 flex items-center justify-center border border-white/10 shadow-inner group-hover:scale-110 transition-transform duration-300">
                                    {item.icon}
                                </div>
                                
                                <h3 className="text-xl font-black text-white mb-3 tracking-wide">
                                    {item.title}
                                </h3>
                                <p className="text-slate-400 text-sm leading-relaxed font-medium">
                                    {item.content}
                                </p>
                            </div>
                        </motion.div>
                    ))}
                </div>

                {/* ACCEPTANCE FOOTER */}
                <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.6 }}
                    className="mt-12 p-8 rounded-[2.5rem] bg-gradient-to-r from-indigo-600/10 to-purple-600/10 backdrop-blur-xl border border-white/10 text-center"
                >
                    <ShieldCheck className="mx-auto text-indigo-400 mb-4" size={32} />
                    <p className="text-slate-300 text-sm font-medium italic">
                        "By continuing to use the [Your App Name] platform, you confirm that you have read and agreed to the high standards of safety and service outlined above."
                    </p>
                </motion.div>

                {/* BOTTOM LOGO / COPYRIGHT */}
                <div className="mt-12 text-center">
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.5em]">
                        © 2026 YOURAPP PLATFORM • ALL RIGHTS RESERVED
                    </p>
                </div>
            </div>
        </div>
    );
};

export default TermsAndConditionss;