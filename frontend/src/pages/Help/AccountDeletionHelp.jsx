import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  ChevronLeft, Trash2, AlertTriangle, ShieldOff, 
  ChevronDown, MessageSquare, Wallet, History, 
  UserX, Info, Lock, Clock
} from "lucide-react";
import { useNavigate } from "react-router-dom";

const deletionFaqs = [
  {
    id: 1,
    question: "Where is the Delete button located?",
    answer: "To initiate deletion, go to Profile > Security Tab. At the bottom of the page, you will find the 'Terminate Account' option. For safety, you will be required to verify your identity via a final OTP sent to your registered number.",
    icon: <Trash2 className="text-red-500" size={20} />
  },
  {
    id: 2,
    question: "What happens to my Wallet Balance?",
    answer: "Once an account is deleted, any remaining 'GoSafe Wallet' balance is forfeited and non-refundable. We strongly recommend exhausting your balance or requesting a payout (if eligible) before terminating your account.",
    icon: <Wallet className="text-amber-500" size={20} />
  },
  {
    id: 3,
    question: "Is my Trip History deleted too?",
    answer: "Your personal identification is removed immediately. However, transaction records and trip logs are retained in an anonymized format for 7 years to comply with financial regulations and tax laws.",
    icon: <History className="text-blue-500" size={20} />
  },
  {
    id: 4,
    question: "Can I reactivate my account later?",
    answer: "Account deletion is permanent. Once the 30-day 'Grace Period' expires, all your data, including your VIP status, ratings, and referral rewards, will be permanently erased and cannot be recovered.",
    icon: <ShieldOff className="text-purple-500" size={20} />
  },
  {
    id: 5,
    question: "How long does the process take?",
    answer: "After you submit the request, your account enters a 'Deactivation State' for 30 days. If you do not log in during this period, the account and all associated personal data will be purged from our servers automatically.",
    icon: <Clock className="text-emerald-500" size={20} />
  }
];

const FAQCard = ({ faq, isOpen, toggle }) => {
  return (
    <motion.div 
      layout
      onClick={toggle}
      className={`relative overflow-hidden transition-all duration-500 cursor-pointer border ${
        isOpen ? "bg-white border-red-500 shadow-2xl scale-[1.02]" : "bg-white/60 border-slate-100 shadow-sm"
      } rounded-[2.5rem] p-6`}
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className={`p-3.5 rounded-2xl transition-colors duration-500 ${isOpen ? "bg-red-500 text-white shadow-lg shadow-red-200" : "bg-slate-100 text-slate-400"}`}>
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

const AccountDeletionHelp = () => {
  const [openId, setOpenId] = useState(null);
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans pb-32 overflow-x-hidden">
      
      {/* 1. PREMIUM HEADER */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-2xl border-b border-slate-100 px-6 py-6 flex items-center justify-between">
        <button 
          onClick={() => navigate(-1)}
          className="p-3 bg-slate-900 text-white rounded-2xl active:scale-90 transition-all shadow-lg"
        >
          <ChevronLeft size={20} />
        </button>
        <div className="text-center">
            <h1 className="text-lg font-black italic uppercase tracking-tighter leading-none">Data <span className="text-red-500">Erasure</span></h1>
            <p className="text-[8px] font-bold uppercase tracking-[0.3em] text-slate-400 mt-1">Privacy Protocol</p>
        </div>
        <div className="w-10" />
      </header>

      <div className="p-6 space-y-8 max-w-lg mx-auto">
        
        {/* 2. WARNING HERO SECTION */}
        <section className="bg-red-50 rounded-[3rem] p-10 text-center relative overflow-hidden border border-red-100 shadow-xl shadow-red-900/5">
          <div className="relative z-10">
            <div className="w-20 h-20 bg-white rounded-[2.2rem] flex items-center justify-center mx-auto mb-6 shadow-sm">
                <UserX className="text-red-500" size={36} />
            </div>
            <h2 className="text-2xl font-black text-slate-900 uppercase italic tracking-tighter">Terminate Account</h2>
            <p className="text-[10px] font-black text-red-600 uppercase tracking-[0.2em] mt-2 mb-6">Irreversible Action</p>
            
            <div className="bg-white/60 backdrop-blur-md rounded-2xl p-5 border border-white">
                <div className="flex items-center justify-center gap-2 mb-1">
                    <AlertTriangle size={12} className="text-red-600" />
                    <p className="text-[10px] font-black text-red-600 uppercase tracking-widest">Warning</p>
                </div>
                <p className="text-[9px] text-slate-500 font-bold leading-relaxed uppercase tracking-widest">
                    Deleting your account will result in the <span className="text-red-600">Permanent Loss</span> of your identity, wallet funds, and all saved preferences.
                </p>
            </div>
          </div>
          <Trash2 className="absolute -left-6 -bottom-6 text-red-500 opacity-[0.05] -rotate-12" size={160} />
        </section>

        {/* 3. FAQ ACCORDION LIST */}
        <div className="space-y-4">
          <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-4">Important Information</h3>
          {deletionFaqs.map((faq) => (
            <FAQCard 
              key={faq.id} 
              faq={faq} 
              isOpen={openId === faq.id} 
              toggle={() => setOpenId(openId === faq.id ? null : faq.id)} 
            />
          ))}
        </div>

        {/* 4. ALTERNATIVE ACTION CTA */}
        <motion.div 
          whileTap={{ scale: 0.95 }}
          className="bg-slate-900 text-white p-8 rounded-[3rem] shadow-2xl relative overflow-hidden group cursor-pointer"
        >
          <div className="relative z-10 flex flex-col items-center text-center">
            <Lock className="mb-4 text-amber-500" size={28} />
            <h3 className="text-lg font-black uppercase italic tracking-tighter">Just need a break?</h3>
            <p className="text-[10px] font-black opacity-50 uppercase tracking-widest mt-1">Consider logging out instead</p>
            <button 
              onClick={(e) => { e.stopPropagation(); navigate("/setting5"); }}
              className="mt-6 bg-white text-slate-900 px-10 py-5 rounded-2xl font-black uppercase text-[10px] tracking-widest flex items-center gap-3 active:scale-95 shadow-xl transition-all"
            >
              Sign Out Protocol
            </button>
          </div>
        </motion.div>

        {/* 5. FOOTER SUPPORT */}
        <div className="text-center pt-4">
            <p className="text-[9px] font-black text-slate-300 uppercase tracking-[0.2em] mb-3">Facing an issue with our service?</p>
            <button className="bg-slate-100 text-slate-500 px-6 py-3 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-2 mx-auto active:bg-slate-200">
                <MessageSquare size={14} /> Contact Support Tier 1
            </button>
        </div>

      </div>
    </div>
  );
};

export default AccountDeletionHelp;