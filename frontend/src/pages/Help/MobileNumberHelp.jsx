import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  ChevronLeft, Smartphone, Lock, ShieldAlert, 
  HelpCircle, ChevronDown, MessageSquare, AlertTriangle, 
  UserCheck, RefreshCw, PhoneForwarded
} from "lucide-react";
import { useNavigate } from "react-router-dom";

const mobileFaqs = [
  {
    id: 1,
    question: "Can I change my mobile number from the app?",
    answer: "No. For security reasons and to prevent unauthorized account access, GoSafe does not allow users to change their registered mobile number directly from the profile settings. Your number is your unique identity on our platform.",
    icon: <Lock className="text-red-500" size={20} />
  },
  {
    id: 2,
    question: "Why is my mobile number locked?",
    answer: "Your mobile number is hard-linked to your verified KYC documents and your GoSafe Wallet. Locking the number prevents fraudulent takeovers of your account and ensures that your trip history and earnings remain secure.",
    icon: <ShieldAlert className="text-amber-500" size={20} />
  },
  {
    id: 3,
    question: "What if I have lost my old SIM card?",
    answer: "If you no longer have access to your old number, do not create a new account. Creating a duplicate account may lead to a permanent ban. Instead, tap the 'Chat with Support' button below to begin the manual verification process.",
    icon: <Smartphone className="text-blue-500" size={20} />
  },
  {
    id: 4,
    question: "What documents are needed for a manual change?",
    answer: "To update your number manually, our team will require: 1. A photo of your original ID used during signup. 2. An ownership proof of the new SIM card. 3. A selfie holding your ID card.",
    icon: <UserCheck className="text-emerald-500" size={20} />
  },
  {
    id: 5,
    question: "Will my Wallet Balance be safe?",
    answer: "Yes. Once our security team verifies your identity and updates your number, your entire GoSafe Wallet balance, trip history, and rating will be automatically migrated to your new mobile number.",
    icon: <RefreshCw className="text-purple-500" size={20} />
  }
];

const FAQCard = ({ faq, isOpen, toggle }) => {
  return (
    <motion.div 
      layout
      onClick={toggle}
      className={`relative overflow-hidden transition-all duration-500 cursor-pointer border ${
        isOpen ? "bg-white border-amber-500 shadow-2xl scale-[1.02]" : "bg-white/60 border-slate-100 shadow-sm"
      } rounded-[2.5rem] p-6`}
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className={`p-3.5 rounded-2xl transition-colors duration-500 ${isOpen ? "bg-slate-900 text-amber-500 shadow-lg shadow-amber-200/20" : "bg-slate-100 text-slate-400"}`}>
            {faq.icon}
          </div>
          <h3 className={`text-[13px] font-black uppercase tracking-tight leading-tight ${isOpen ? "text-slate-900" : "text-slate-600"}`}>
            {faq.question}
          </h3>
        </div>
        <motion.div animate={{ rotate: isOpen ? 180 : 0 }} className="text-slate-300">
          <ChevronDown size={20} />
        </motion.div>
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
          >
            <div className="pt-6 mt-4 border-t border-slate-50">
              <p className="text-[11px] font-bold text-slate-500 leading-relaxed uppercase tracking-wide italic">
                {faq.answer}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

const MobileNumberHelp = () => {
  const [openId, setOpenId] = useState(null);
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans pb-32 overflow-x-hidden">
      
      {/* 1. PREMIUM HEADER */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-2xl border-b border-slate-100 px-6 py-6 flex items-center justify-between">
        <button 
          onClick={() => navigate(-1)}
          className="p-3 bg-slate-900 text-amber-500 rounded-2xl active:scale-90 transition-all shadow-lg"
        >
          <ChevronLeft size={20} />
        </button>
        <div className="text-center">
            <h1 className="text-lg font-black italic uppercase tracking-tighter leading-none">Identity <span className="text-amber-500">Protocol</span></h1>
            <p className="text-[8px] font-bold uppercase tracking-[0.3em] text-slate-400 mt-1">Security Department</p>
        </div>
        <div className="w-10" />
      </header>

      <div className="p-6 space-y-8 max-w-lg mx-auto">
        
        {/* 2. HERO ALERT CARD */}
        <section className="bg-slate-900 rounded-[3rem] p-8 text-center relative overflow-hidden shadow-2xl">
          <div className="relative z-10">
            <div className="w-20 h-20 bg-amber-500/10 rounded-[2rem] flex items-center justify-center mx-auto mb-6 border border-amber-500/20">
                <PhoneForwarded className="text-amber-500" size={36} />
            </div>
            <h2 className="text-2xl font-black text-white uppercase italic tracking-tighter">Number Migration</h2>
            <p className="text-[10px] font-black text-amber-500 uppercase tracking-[0.2em] mt-2 mb-4">Official Verification Guide</p>
            <div className="bg-white/5 backdrop-blur-md rounded-2xl p-4 border border-white/10">
                <p className="text-[9px] text-slate-400 font-bold leading-relaxed uppercase tracking-widest">
                    Your mobile number is part of your <span className="text-white">Encrypted Identity Vault</span> and cannot be changed without manual verification.
                </p>
            </div>
          </div>
          {/* Background decoration */}
          <Lock className="absolute -right-6 -bottom-6 text-white opacity-[0.03] rotate-12" size={180} />
        </section>

        {/* 3. FAQ LIST */}
        <div className="space-y-4">
          <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-4">Common Queries</h3>
          {mobileFaqs.map((faq) => (
            <FAQCard 
              key={faq.id} 
              faq={faq} 
              isOpen={openId === faq.id} 
              toggle={() => setOpenId(openId === faq.id ? null : faq.id)} 
            />
          ))}
        </div>

        {/* 4. EMERGENCY CTA */}
        <motion.div 
          whileTap={{ scale: 0.95 }}
          className="bg-amber-500 text-slate-900 p-8 rounded-[3rem] shadow-xl relative overflow-hidden group cursor-pointer"
        >
          <div className="relative z-10 flex flex-col items-center text-center">
            <AlertTriangle className="mb-4" size={28} />
            <h3 className="text-lg font-black uppercase italic tracking-tighter">Still Need to Change?</h3>
            <p className="text-[10px] font-black opacity-70 uppercase tracking-widest mt-1">Talk to our Identity Security Team</p>
            <button className="mt-6 bg-slate-900 text-amber-500 px-10 py-5 rounded-2xl font-black uppercase text-[10px] tracking-widest flex items-center gap-3 active:scale-95 shadow-2xl">
              Initiate Chat <MessageSquare size={16} />
            </button>
          </div>
        </motion.div>

        {/* 5. FOOTER NOTICE */}
        <p className="text-center text-[9px] font-bold text-slate-300 uppercase tracking-widest px-10 leading-relaxed">
          Requesting a number change will trigger a security hold on your wallet for <span className="text-slate-400">24 Hours</span> for safety.
        </p>

      </div>
    </div>
  );
};

export default MobileNumberHelp;