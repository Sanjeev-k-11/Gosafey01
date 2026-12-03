import React, { useState, useEffect, useContext, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { 
  ArrowLeft, ShieldCheck, Printer, Search, 
  Loader2, CheckCircle2, Phone, ShieldAlert
} from "lucide-react";
import { AppContext } from "../context/AppContext";
import { useReactToPrint } from "react-to-print";
import { toast } from "react-hot-toast";

const AdminAdmitCardCenter = () => {
  const { authAxios } = useContext(AppContext);
  const cardRef = useRef(null);

  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDriver, setSelectedDriver] = useState(null);

  const getValidUntil = (years = 1) => {
    const date = new Date();
    date.setFullYear(date.getFullYear() + years);
    return date.toLocaleDateString("en-GB"); 
  };

  const fetchAllDrivers = async () => {
    try {
      setLoading(true);
      const { data } = await authAxios.get(`/driver/drivers`);
      if (data.success) setDrivers(data.drivers);
    } catch (error) {
      toast.error("Failed to load driver database");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAllDrivers(); }, []);

  // UPDATED SEARCH LOGIC: Supports GSR-ID, Name, Phone, and Plate
  const filteredDrivers = useMemo(() => {
    return drivers.filter(d => {
      const generatedID = `GSR-${d._id.slice(-8).toUpperCase()}`;
      const query = searchQuery.toLowerCase();
      
      return (
        d.fullName?.toLowerCase().includes(query) ||
        d.phone?.includes(query) ||
        d.vehicle?.plateNumber?.toLowerCase().includes(query) ||
        generatedID.toLowerCase().includes(query)
      );
    });
  }, [drivers, searchQuery]);

  // Handle Print for newest version of react-to-print
  const handlePrint = useReactToPrint({
    contentRef: cardRef,
    documentTitle: `GOSAFE_ID_${selectedDriver?.fullName?.replace(/\s+/g, '_')}`,
  });

  if (loading) return (
    <div className="min-h-screen bg-[#050505] flex flex-col items-center justify-center gap-4">
      <Loader2 className="animate-spin text-teal-500" size={40} />
      <p className="text-gray-500 font-bold uppercase tracking-widest text-xs">Accessing Secure Vault...</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0b0b0b] text-white p-6 md:p-10 font-sans">
      <div className="max-w-7xl mx-auto space-y-10">
        
        {/* --- HEADER --- */}
        <header className="flex flex-col md:flex-row justify-between items-center gap-6">
            <div>
                <h1 className="text-3xl font-black italic tracking-tighter uppercase leading-none">
                    Security <span className="text-teal-500">Terminal</span>
                </h1>
                <p className="text-[10px] text-gray-500 font-bold uppercase tracking-[0.3em] mt-2">Driver Identity Issuance System</p>
            </div>

            {selectedDriver ? (
                <button onClick={() => setSelectedDriver(null)} className="flex items-center gap-3 px-6 py-3 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-all">
                    <ArrowLeft size={18} className="text-teal-500" />
                    <span className="text-[10px] font-black uppercase tracking-widest">Back to List</span>
                </button>
            ) : (
                <div className="relative w-full md:w-96 group">
                    <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-teal-500" size={18} />
                    <input 
                        type="text" placeholder="Search Name, Phone, Plate or GSR-ID..."
                        className="w-full bg-[#111] border border-gray-800 p-4 pl-14 rounded-2xl outline-none focus:ring-2 ring-teal-500/20 text-sm transition-all"
                        value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
            )}
        </header>

        <AnimatePresence mode="wait">
          {!selectedDriver ? (
            /* --- LIST VIEW --- */
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {filteredDrivers.map(d => (
                <div key={d._id} className="bg-[#161616] border border-white/5 p-6 rounded-3xl hover:border-teal-500 transition-all cursor-pointer group" onClick={() => setSelectedDriver(d)}>
                    <div className="flex items-center gap-4">
                        <img src={d.profilePhoto?.url} className="w-14 h-14 rounded-xl object-cover border-2 border-white/10" alt="" />
                        <div>
                            <h3 className="font-bold text-lg group-hover:text-teal-400 transition-colors">{d.fullName}</h3>
                            <p className="text-[10px] text-gray-400 font-mono">GSR-{d._id.slice(-8).toUpperCase()}</p>
                            <p className="text-[9px] text-gray-500 font-black uppercase tracking-widest mt-1">{d.vehicle?.plateNumber}</p>
                        </div>
                    </div>
                </div>
              ))}
            </motion.div>
          ) : (
            /* --- GENERATOR VIEW --- */
            <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center gap-10">
                
                {/* ID CARD PREVIEW */}
                <div ref={cardRef} className="print:m-0">
                    <div className="w-[850px] min-h-[530px] bg-white rounded-[2.5rem] overflow-hidden flex flex-col relative border border-gray-200 shadow-2xl font-sans text-black">
                        
                        {/* 1. GUILLOCHE PATTERN */}
                        <div className="absolute inset-0 opacity-[0.05] pointer-events-none" 
                             style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M54.627 0l.83.83L.83 55.457 0 54.627 54.627 0zm5.373 54.627l-.83.83L3.83 0l.83-.83 55.37 55.457z' fill='%23000' fill-rule='evenodd'/%3E%3C/svg%3E")` }}>
                        </div>

                        {/* 2. SECURITY THAPA (WATERMARK) */}
                        <div className="absolute inset-0 flex flex-wrap gap-14 rotate-[-25deg] scale-150 opacity-[0.06] pointer-events-none select-none content-center justify-center">
                            {Array(40).fill("GO SAFE ").map((text, i) => (
                                <span key={i} className="text-[11px] font-black uppercase whitespace-nowrap">{text}</span>
                            ))}
                        </div>

                        {/* TOP DECOR */}
                        <div className="h-2.5 bg-[#006064] w-full" />

                        {/* HEADER */}
                        <div className="px-14 py-10 flex justify-between items-start z-10">
                            <div className="flex items-center gap-5">
                                <div className="p-2.5 bg-[#006064] rounded-2xl shadow-lg">
                                    <ShieldCheck size={50} className="text-white" />
                                </div>
                                <div>
                                    <h1 className="text-[#006064] font-black text-5xl tracking-tighter italic leading-none">GoSafe</h1>
                                    <p className="text-[12px] font-black text-gray-400 uppercase tracking-widest mt-1">Ride Securely. Arrive Safely.</p>
                                </div>
                            </div>
                            <div className="text-right">
                                <h2 className="text-[#1a237e] font-black text-2xl uppercase tracking-tighter">Verified Rider ID</h2>
                                <p className="text-sm font-bold text-gray-500">ID No: <span className="text-black font-mono font-black">GSR-{selectedDriver._id.slice(-8).toUpperCase()}</span></p>
                            </div>
                        </div>

                        {/* CONTENT AREA */}
                        <div className="flex-1 flex px-14 gap-14 z-10">
                            <div className="relative">
                                <div className="w-[260px] h-[300px] rounded-[2.5rem] border-[6px] border-white shadow-2xl overflow-hidden bg-gray-100">
                                    <img src={selectedDriver.profilePhoto?.url} alt="Profile" className="w-full h-full object-cover" />
                                </div>
                                
                                {/* 3. STAMP OVER PHOTO */}
                                <div className="absolute -bottom-6 -right-6 w-32 h-32 bg-teal-600/10 border-2 border-dashed border-teal-600/40 rounded-full flex items-center justify-center rotate-12 backdrop-blur-[1px]">
                                    <div className="text-center">
                                        <p className="text-[9px] font-black uppercase text-teal-800 leading-none">OFFICIAL</p>
                                        <p className="text-[11px] font-black uppercase text-teal-900">APPROVED</p>
                                        <p className="text-[8px] font-bold text-teal-700">GoSafe Auth</p>
                                    </div>
                                </div>
                            </div>

                            <div className="flex-1 space-y-4 pt-2">
                                <InfoRow label="Captain Name" value={selectedDriver.fullName} isName />
                                <InfoRow label="Vehicle Number" value={selectedDriver.vehicle?.plateNumber} mono />
                                <InfoRow label="Vehicle Type" value={selectedDriver.vehicle?.type?.toUpperCase()} />
                                <InfoRow label="Contact Number" value={selectedDriver.phone.slice(0, 10) } />
                                <InfoRow label="Service Area" value={selectedDriver.currentAddress?.split(',')[1]?.trim() || 'LUDHIANA CENTRAL'} />

                                <div className="flex items-center gap-4 py-2">
                                    <span className="w-36 text-gray-400 font-bold text-[10px] uppercase">Verification Status:</span>
                                    <span className="flex items-center gap-2 text-[#2e7d32] font-black text-xs uppercase italic">
                                        <CheckCircle2 size={18} className="fill-[#2e7d32] text-white" /> Verified Rider
                                    </span>
                                </div>

                                {/* METADATA BOXES */}
                                <div className="pt-6 grid grid-cols-2 gap-x-10 border-t border-gray-100 mt-4">
                                    <MetaBox label="Issued By" value="Go Safe Ride Operations" />
                                    <MetaBox label="Issue Date" value={new Date().toLocaleDateString('en-GB')} />
                                    <div className="mt-2"><MetaBox label="Valid Until" value={getValidUntil(1)} /></div>
                                    <div className="mt-2"><MetaBox label="Security Level" value="Authorized" /></div>
                                </div>
                            </div>
                        </div>

                        {/* FOOTER STRIP */}
                        <div className="h-[75px] bg-gradient-to-r from-[#004d40] to-[#00838f] px-14 flex items-center justify-between text-white z-10">
                            <div className="flex items-center gap-4">
                                <Phone size={22} className="text-white/60" />
                                <p className="font-black text-base tracking-widest">Emergency Helpline: +91 9534757076</p>
                            </div>
                            <div className="text-right">
                                <p className="font-bold text-[10px] uppercase tracking-[0.3em] opacity-80">Ride Securely. Arrive Safely.</p>
                                <p className="font-black text-[9px] uppercase tracking-widest">Security Clearance Level A</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* ACTION BUTTON */}
                <div className="flex flex-col items-center gap-4 mb-20">
                    <button 
                        onClick={handlePrint} 
                        className="bg-teal-500 hover:bg-teal-400 text-black px-16 py-6 rounded-2xl font-black uppercase text-sm flex items-center gap-4 transition-all shadow-xl shadow-teal-500/20 active:scale-95"
                    >
                        <Printer size={24} /> Print Secure Rider ID
                    </button>
                    <p className="text-gray-500 text-[10px] font-bold uppercase tracking-widest">* Search by Name, Phone, Plate, or ID above</p>
                </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

// --- HELPER COMPONENTS ---

const InfoRow = ({ label, value, isName, mono }) => (
    <div className="flex items-center gap-4">
        <span className="w-36 text-gray-400 font-bold text-[11px] uppercase tracking-tighter shrink-0">{label}:</span>
        <span className={`uppercase font-black truncate ${isName ? 'text-[#1a237e] text-3xl italic tracking-tighter' : 'text-gray-900 text-[16px]'} ${mono ? 'font-mono' : ''}`}>
            {value || '---'}
        </span>
    </div>
);

const MetaBox = ({ label, value }) => (
    <div className="flex flex-col">
        <span className="text-[9px] font-black text-gray-400 uppercase tracking-wider">{label}</span>
        <span className="text-[12px] font-bold text-gray-800">{value}</span>
    </div>
);

export default AdminAdmitCardCenter;