import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronLeft, XCircle, HelpCircle, ChevronDown,
  Info, AlertTriangle, RefreshCcw, ShieldCheck,
  Search, MessageSquare
} from "lucide-react";
import { useNavigate } from "react-router-dom";

const faqs = [
  {
    id: 1,
    question: "How do I cancel my ride or parcel?",
    answer:
      "Open the live tracking card in your app. If the ride status is REQUESTED, SEARCHING, or ACCEPTED, you will see a red ❌ cancel button. Tap it, confirm cancellation, and your request will stop immediately.",
    icon: <XCircle size={20} className="text-red-500" />
  },
  {
    id: 2,
    question: "Why can’t I cancel after ride starts?",
    answer:
      "Once the ride status becomes ONGOING, cancellation is disabled for safety and fairness. Please contact support using live chat if there is an emergency.",
    icon: <ShieldCheck size={20} className="text-blue-500" />
  },
  {
    id: 3,
    question: "Is there a cancellation charge?",
    answer:
      "Cancellation is free if done early. If the driver has already arrived or accepted, a small fee may apply depending on distance and time.",
    icon: <AlertTriangle size={20} className="text-amber-500" />
  },
  {
    id: 4,
    question: "What happens if the driver cancels?",
    answer:
      "If the captain cancels, we automatically search for another nearby driver. If no driver is found, your amount (if paid) is refunded instantly.",
    icon: <RefreshCcw size={20} className="text-emerald-500" />
  },
  {
    id: 5,
    question: "How will I get my refund?",
    answer:
      "Refunds are credited to your wallet immediately. If you paid via UPI/Card, the bank may take 3–5 working days to reflect the amount.",
    icon: <Info size={20} className="text-purple-500" />
  }
];

const FAQCard = ({ faq, isOpen, toggle }) => (
  <motion.div
    layout
    onClick={toggle}
    className={`cursor-pointer rounded-[2rem] p-6 border transition-all ${
      isOpen
        ? "bg-white border-blue-500 shadow-xl"
        : "bg-white/60 border-slate-100 shadow-sm"
    }`}
  >
    <div className="flex justify-between items-center gap-4">
      <div className="flex items-center gap-4">
        <div className={`p-3 rounded-2xl ${isOpen ? "bg-blue-600 text-white" : "bg-slate-100"}`}>
          {faq.icon}
        </div>
        <h3 className="text-sm font-black uppercase text-slate-700">
          {faq.question}
        </h3>
      </div>
      <motion.div animate={{ rotate: isOpen ? 180 : 0 }}>
        <ChevronDown size={20} />
      </motion.div>
    </div>

    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          className="pt-5 mt-4 border-t border-slate-100"
        >
          <p className="text-xs font-bold text-slate-500 leading-relaxed">
            {faq.answer}
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  </motion.div>
);

const CancellationHelp = () => {
  const [openId, setOpenId] = useState(null);
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#F8FAFC] font-sans pb-24">

      {/* HEADER */}
      <header className="sticky top-0 bg-white/80 backdrop-blur-xl border-b border-slate-100 px-6 py-6 flex items-center justify-between z-50">
        <button
          onClick={() => navigate(-1)}
          className="p-3 bg-slate-100 rounded-2xl active:scale-90"
        >
          <ChevronLeft size={20} />
        </button>
        <h1 className="text-lg font-black uppercase italic tracking-tight">
          Cancellation Help
        </h1>
        <div className="w-10" />
      </header>

      <div className="max-w-lg mx-auto p-6 space-y-8">

        {/* HERO */}
        <div className="text-center">
          <div className="w-20 h-20 mx-auto bg-blue-100 rounded-[2rem] flex items-center justify-center text-blue-600 mb-4">
            <HelpCircle size={36} />
          </div>
          <h2 className="text-2xl font-black uppercase italic">
            Need help cancelling?
          </h2>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-2">
            Ride & Parcel Support
          </p>
        </div>

        {/* FAQ LIST */}
        <div className="space-y-4">
          {faqs.map(faq => (
            <FAQCard
              key={faq.id}
              faq={faq}
              isOpen={openId === faq.id}
              toggle={() => setOpenId(openId === faq.id ? null : faq.id)}
            />
          ))}
        </div>

        {/* SUPPORT CTA */}
        <motion.div
          whileTap={{ scale: 0.95 }}
          className="bg-slate-900 text-white p-8 rounded-[3rem] shadow-2xl relative overflow-hidden"
        >
          <h3 className="text-lg font-black uppercase italic">
            Still need help?
          </h3>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
            Chat with our support team
          </p>

          <button
            onClick={() => navigate("/support/chat")}
            className="mt-6 bg-blue-600 px-8 py-4 rounded-2xl font-black uppercase text-[10px] tracking-widest flex items-center gap-2"
          >
            Live Chat <MessageSquare size={16} />
          </button>
        </motion.div>

      </div>
    </div>
  );
};

export default CancellationHelp;
