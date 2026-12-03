import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { 
  ArrowLeft, ShieldCheck, Printer, Download, 
  CheckCircle2, Receipt, Building2, Landmark, 
  Copyright, MapPin
} from "lucide-react";

const PayoutReceipt = () => {
  const { state } = useLocation();
  const navigate = useNavigate();
  const p = state?.payout;

  if (!p) return (
    <div className="h-screen flex items-center justify-center bg-black text-white">
      <p>No receipt data found. Please go back.</p>
    </div>
  );

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-slate-900 font-sans selection:bg-emerald-100 pb-20">
      
      {/* --- UI NAVIGATION (Hidden during Print) --- */}
      <nav className="max-w-2xl mx-auto p-6 flex justify-between items-center print:hidden">
        <button 
          onClick={() => navigate(-1)} 
          className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors font-black text-xs uppercase tracking-widest"
        >
          <ArrowLeft size={18} /> Back
        </button>
        <button 
          onClick={handlePrint}
          className="bg-emerald-500 hover:bg-emerald-600 text-black px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest flex items-center gap-2 shadow-xl shadow-emerald-500/10 transition-all active:scale-95"
        >
          <Printer size={18} /> Print Receipt
        </button>
      </nav>

      {/* --- THE PRINTABLE AREA --- */}
      <div id="printable-receipt" className="max-w-xl mx-auto p-4 print:p-0">
        <div className="bg-white rounded-[2.5rem] overflow-hidden shadow-2xl print:shadow-none print:border print:border-slate-100 print:rounded-none">
          
          {/* Brand Header */}
          <div className="bg-[#0f172a] text-white p-10 relative overflow-hidden">
            <div className="relative z-10 flex justify-between items-start">
                <div>
                    <h1 className="text-3xl font-black italic tracking-tighter uppercase leading-none mb-1">
                      Rapido <span className="text-emerald-400">Clone</span>
                    </h1>
                    <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.3em]">Official Payout Voucher</p>
                </div>
                <div className="text-right">
                    <p className="text-slate-500 text-[8px] font-black uppercase">Transaction Hash</p>
                    <p className="font-mono text-[10px] text-emerald-400 uppercase">TXN-{p._id.slice(-10)}</p>
                </div>
            </div>
            <Receipt className="absolute -right-6 -bottom-6 opacity-5 rotate-12" size={160} />
          </div>

          <div className="p-10">
            {/* Amount Visual */}
            <div className="flex flex-col items-center text-center mb-10 pb-10 border-b border-slate-50">
                <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mb-4 text-emerald-600">
                    <CheckCircle2 size={36} strokeWidth={2.5} />
                </div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Total Settled Amount</p>
                <h2 className="text-5xl font-black text-slate-900 tracking-tighter">₹{p.amount}.00</h2>
                <div className="mt-4 flex items-center gap-2 text-emerald-600 bg-emerald-50 px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border border-emerald-100">
                    <ShieldCheck size={12} /> Status: {p.status}
                </div>
            </div>

            {/* Details Table */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-8 mb-12">
                <DetailItem label="Beneficiary Name" value={p.driverDetails?.fullName || 'Captain'} />
                <DetailItem label="Payment UPI ID" value={(p.upiId || "N/A").toLowerCase()} />
                <DetailItem label="Settlement Date" value={new Date(p.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })} />
                <DetailItem label="Bank Reference (UTR)" value={p.transactionId || 'Awaiting Confirmation'} isBold />
                <DetailItem label="Payment Type" value="Wallet to Bank Transfer" />
                <DetailItem label="Company Entity" value="Rapido Technologies Pvt Ltd" />
            </div>

            {/* Footer / Legal */}
            <div className="mt-10 pt-10 border-t-2 border-dashed border-slate-100">
                <div className="flex justify-between items-center opacity-60 grayscale scale-90 mb-8">
                    <Copyright size={20} />
                    <div className="h-[1px] flex-1 mx-4 bg-slate-200"></div>
                    <Landmark size={20} />
                    <div className="h-[1px] flex-1 mx-4 bg-slate-200"></div>
                    <Building2 size={20} />
                </div>
                
                <p className="text-[9px] text-slate-400 text-center uppercase font-bold leading-relaxed tracking-wider">
                    This document is digitally verified and serves as an official proof of payment. 
                    No physical signature is required. <br/>
                    <span className="text-slate-300 mt-2 block">Rapido HQ: 12th Floor, Prestige Tech Park, Bangalore, India.</span>
                </p>
            </div>
          </div>
        </div>
      </div>

      {/* --- THE MAGIC PRINT CSS --- */}
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          /* 1. Hide everything on the entire website */
          html, body, #root, div:not(#printable-receipt):not(#printable-receipt *) {
            visibility: hidden !important;
            height: 0 !important;
            margin: 0 !important;
            padding: 0 !important;
          }

          /* 2. Show only the receipt container */
          #printable-receipt, #printable-receipt * {
            visibility: visible !important;
          }

          /* 3. Position receipt at the very top left of the paper */
          #printable-receipt {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
          }

          /* 4. Fix colors for PDF saving */
          body { background: white !important; }
          .bg-\\[\\#0f172a\\] { background-color: #0f172a !important; -webkit-print-color-adjust: exact; }
          .text-emerald-400 { color: #34d399 !important; -webkit-print-color-adjust: exact; }
          
          /* 5. Remove UI buttons from print */
          .print\\:hidden { display: none !important; }
          
          @page {
            margin: 0;
            size: auto;
          }
        }
      `}} />
    </div>
  );
};

const DetailItem = ({ label, value, isBold }) => (
    <div className="flex flex-col gap-1">
        <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">{label}</span>
        <span className={`text-xs truncate ${isBold ? 'font-black text-slate-900' : 'font-bold text-slate-600'}`}>{value}</span>
    </div>
);

export default PayoutReceipt;