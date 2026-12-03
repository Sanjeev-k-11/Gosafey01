import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
    Mail, Phone, MapPin, ArrowLeft, 
    MessageSquare, Clock, Globe, ShieldCheck 
} from 'lucide-react';

const ContactUs = () => {
    const navigate = useNavigate();

    const contactMethods = [
        {
            icon: <Mail className="text-blue-600" size={22} />,
            label: "Email Support",
            value: "sy781405@Gmail.com",
            desc: "Response within 24 hours",
            color: "bg-blue-50"
        },
        {
            icon: <Phone className="text-indigo-600" size={22} />,
            label: "Phone Support",
            value: "+91 95347 57076",
            desc: "Mon - Sat, 10am - 6pm",
            color: "bg-indigo-50"
        },
        {
            icon: <MapPin className="text-rose-600" size={22} />,
            label: "Office Address",
            value: "123 Business Park, Sector 44",
            desc: "Gurugram, Haryana, India",
            color: "bg-rose-50"
        }
    ];

    return (
        <div className="min-h-screen bg-[#FDFDFF] relative overflow-hidden font-sans">
            
            {/* --- GLOSSY BACKGROUND ORBS --- */}
            <div className="absolute top-[-10%] left-[-5%] w-[500px] h-[500px] bg-blue-100/40 rounded-full blur-[120px]" />
            <div className="absolute bottom-[-10%] right-[-5%] w-[500px] h-[500px] bg-indigo-100/40 rounded-full blur-[120px]" />

            <div className="max-w-6xl mx-auto px-6 py-12 relative z-10">
                
                {/* BACK BUTTON */}
                <motion.button 
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    onClick={() => navigate(-1)}
                    className="group mb-12 flex items-center gap-3 text-slate-500 hover:text-indigo-600 transition-all"
                >
                    <div className="p-3 rounded-2xl bg-white shadow-sm border border-slate-100 group-hover:shadow-indigo-100 group-hover:border-indigo-100 transition-all">
                        <ArrowLeft size={18} />
                    </div>
                    <span className="text-[10px] font-black uppercase tracking-[0.2em]">Return Home</span>
                </motion.button>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-start">
                    
                    {/* LEFT SIDE: TEXT & HEADER */}
                    <div className="space-y-8">
                        <motion.div 
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                        >
                            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-50 border border-emerald-100 mb-6">
                                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                                <span className="text-[10px] font-black uppercase tracking-widest text-emerald-600">Always Active</span>
                            </div>
                            <h1 className="text-6xl font-black text-slate-900 tracking-tight leading-tight mb-6">
                                Get in <br />
                                <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-blue-500">Touch.</span>
                            </h1>
                            <p className="text-slate-500 text-lg font-medium leading-relaxed max-w-md">
                                Have questions about your wallet balance, rides, or payments? Our dedicated support team is here to help you.
                            </p>
                        </motion.div>

                        {/* OPERATING HOURS CARD */}
                        <motion.div 
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.2 }}
                            className="p-6 rounded-[2rem] bg-white border border-slate-100 shadow-sm flex items-center gap-4"
                        >
                            <div className="p-3 bg-slate-900 rounded-xl text-white">
                                <Clock size={20} />
                            </div>
                            <div>
                                <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Business Hours</p>
                                <p className="text-sm font-bold text-slate-700">Monday - Saturday: 10:00 AM - 06:00 PM</p>
                            </div>
                        </motion.div>
                    </div>

                    {/* RIGHT SIDE: CONTACT CARDS */}
                    <div className="grid grid-cols-1 gap-6">
                        {contactMethods.map((method, index) => (
                            <motion.div
                                key={index}
                                initial={{ opacity: 0, x: 30 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: index * 0.1 }}
                                whileHover={{ scale: 1.02, x: 5 }}
                                className="group relative"
                            >
                                {/* Glossy Background */}
                                <div className="absolute inset-0 bg-white/60 backdrop-blur-xl rounded-[2.5rem] border border-white shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all group-hover:shadow-indigo-500/10" />
                                
                                <div className="relative p-8 flex items-center gap-6">
                                    <div className={`w-16 h-16 ${method.color} rounded-2xl flex items-center justify-center transition-transform duration-500 group-hover:rotate-6`}>
                                        {method.icon}
                                    </div>
                                    <div className="flex-1">
                                        <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.1em] mb-1">{method.label}</p>
                                        <h3 className="text-xl font-black text-slate-900 mb-1">{method.value}</h3>
                                        <p className="text-xs font-bold text-slate-500">{method.desc}</p>
                                    </div>
                                </div>
                            </motion.div>
                        ))}

                        {/* LIVE CHAT CTA */}
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.4 }}
                            className="p-10 rounded-[2.5rem] bg-indigo-600 text-white shadow-2xl shadow-indigo-200 flex flex-col items-center text-center space-y-4 overflow-hidden relative"
                        >
                            <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-white/10 to-transparent" />
                            <MessageSquare size={32} className="mb-2" />
                            <h3 className="text-2xl font-black tracking-tight">Need Instant Help?</h3>
                            <p className="text-indigo-100 text-sm font-medium">Click below to start a conversation with our support bot.</p>
                            <button className="px-10 py-4 bg-white text-indigo-600 rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg hover:bg-indigo-50 transition-all active:scale-95 relative z-10" onClick={()=>navigate('/support/chat')}>
                                Start Live Chat
                            </button>
                        </motion.div>
                    </div>
                </div>

                {/* TRUST FOOTER */}
                <div className="mt-20 pt-10 border-t border-slate-100 flex flex-col md:flex-row justify-between items-center gap-6">
                    <div className="flex items-center gap-3">
                        <ShieldCheck className="text-indigo-500" size={20} />
                        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Secure Merchant Communication</span>
                    </div>
                    <div className="flex items-center gap-6">
                        <Globe className="text-slate-300" size={18} />
                        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Headquarters: India</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ContactUs;