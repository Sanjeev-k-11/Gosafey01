import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, Printer, CheckCircle2, Receipt, Building2, Landmark, Copyright } from "lucide-react";

const PayoutReceipt = () => {
  const { state } = useLocation();
  const navigate = useNavigate();
  const p = state?.payout; 

  // FIX: Professional Error State for Refresh/Missing Data
  if (!p) return (
    <div className="h-screen flex flex-col items-center justify-center bg-[#050505] text-white p-6 text-center">
      <div className="w-20 h-20 bg-gray-900 rounded-full flex items-center justify-center text-gray-600 mb-6 border border-gray-800">
        <Receipt size={40} />
      </div>
      <h2 className="text-xl font-black uppercase italic tracking-tighter">Receipt Data Not Found</h2>
      <p className="text-gray-500 text-xs font-bold mt-2 mb-8 uppercase tracking-widest leading-relaxed">
        The session has expired or the page was refreshed. <br/> Please return to history to view this receipt.
      </p>
      <button 
        onClick={() => navigate(-1)} 
        className="bg-indigo-600 text-white px-10 py-4 rounded-2xl font-black uppercase text-[10px] tracking-[0.2em] shadow-xl active:scale-95 transition-all"
      >
        Go Back to History
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-slate-900 font-sans pb-20">
      
      {/* NAVIGATION - Hidden on Print */}
      <nav className="max-w-xl mx-auto p-6 flex justify-between items-center print:hidden">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors font-black text-xs uppercase tracking-widest">
          <ArrowLeft size={18} /> Back
        </button>
        <button onClick={() => window.print()} className="bg-emerald-500 text-black px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest flex items-center gap-2 shadow-xl active:scale-95 transition-all">
          <Printer size={18} /> Print Receipt
        </button>
      </nav>

      {/* THE RECEIPT CONTAINER */}
      <div id="printable-receipt" className="max-w-xl mx-auto p-4 print:p-0">
        <div className="bg-white rounded-[2.5rem] overflow-hidden shadow-2xl print:shadow-none print:border print:border-slate-100 print:rounded-none">
          
          {/* Header */}
          <div className="bg-[#0f172a] text-white p-10 relative overflow-hidden">
            <div className="relative z-10 flex justify-between items-start">
                <div>
                    <h1 className="text-3xl font-black italic tracking-tighter uppercase leading-none mb-1">
                      Captain <span className="text-emerald-400">Ride</span>
                    </h1>
                    <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.3em]">Official Payout Voucher</p>
                </div>
                <div className="text-right">
                    <p className="text-slate-500 text-[8px] font-black uppercase">Voucher ID</p>
                    <p className="font-mono text-[10px] text-emerald-400 uppercase">{p._id?.slice(-12) || "TEMP-ID"}</p>
                </div>
            </div>
            <Receipt className="absolute -right-6 -bottom-6 opacity-5 rotate-12" size={160} />
          </div>

          <div className="p-10">
            {/* Amount Section */}
            <div className="flex flex-col items-center text-center mb-10 pb-10 border-b border-slate-50">
                <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mb-4 text-emerald-600">
                    <CheckCircle2 size={36} strokeWidth={2.5} />
                </div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Total Settled Amount</p>
                <h2 className="text-5xl font-black text-slate-900 tracking-tighter italic">₹{p.amount}.00</h2>
                <div className="mt-4 px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border border-emerald-100 bg-emerald-50 text-emerald-600">
                    STATUS: {p.status?.toUpperCase() || "PAID"}
                </div>
            </div>

            {/* Details Grid */}
            <div className="grid grid-cols-2 gap-x-10 gap-y-8 mb-12">
                <div className="flex flex-col gap-1">
                    <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Captain Name</span>
                    <span className="text-xs font-bold text-slate-800 uppercase">{p.driver?.fullName || "N/A"}</span>
                </div>
                <div className="flex flex-col gap-1">
                    <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Phone Number</span>
                    <span className="text-xs font-bold text-slate-800">{p.driver?.phone || "N/A"}</span>
                </div>
                <div className="flex flex-col gap-1">
                    <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Settlement Date</span>
                    <span className="text-xs font-bold text-slate-800">{new Date(p.paidAt).toLocaleDateString('en-GB')}</span>
                </div>
                <div className="flex flex-col gap-1">
                    <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Reference (UTR)</span>
                    <span className="text-xs font-black text-emerald-600 uppercase">{p.transactionId}</span>
                </div>
                <div className="flex flex-col gap-1">
                    <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Destination UPI</span>
                    <span className="text-xs font-bold text-slate-800 truncate">{p.upiId || "N/A"}</span>
                </div>
                <div className="flex flex-col gap-1">
                    <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Verified By</span>
                    <span className="text-xs font-bold text-slate-800 italic uppercase">System Admin</span>
                </div>
            </div>

            {/* Legal Footer */}
            <div className="mt-10 pt-10 border-t-2 border-dashed border-slate-100 text-center">
                <div className="flex justify-between items-center opacity-40 grayscale scale-75 mb-6 px-10">
                    <Copyright size={20} /> <Landmark size={20} /> <Building2 size={20} />
                </div>
                <p className="text-[9px] text-slate-400 uppercase font-bold leading-relaxed tracking-wider">
                    Computer-generated receipt. No signature required. <br/>
                    Digital proof of secure fund transfer.
                </p>
            </div>
          </div>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          html, body, #root, div:not(#printable-receipt):not(#printable-receipt *) {
            visibility: hidden !important;
            height: 0 !important;
          }
          #printable-receipt, #printable-receipt * {
            visibility: visible !important;
          }
          #printable-receipt {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
          }
          .bg-\\[\\#0f172a\\] { background-color: #0f172a !important; -webkit-print-color-adjust: exact; }
          .text-emerald-400 { color: #34d399 !important; -webkit-print-color-adjust: exact; }
          @page { margin: 0; size: auto; }
        }
      `}} />
    </div>
  );
};

export default PayoutReceipt;