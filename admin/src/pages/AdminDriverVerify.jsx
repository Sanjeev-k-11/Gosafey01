import React, { useState, useEffect, useContext, useMemo } from "react";
import { toast } from "react-hot-toast";
import { motion, AnimatePresence } from "framer-motion";
import { AppContext } from "../context/AppContext";
import {
  Bike, XCircle, Search, CheckCircle, ChevronLeft, ChevronRight,
  ShieldCheck, FileText, Smartphone, Truck, Check, Star, Wallet,
  Eye, Download, Mail, Phone, Calendar, MoreHorizontal, Globe, FileSignature
} from "lucide-react";

const AdminDriverVerify = () => {
  const { adminToken, authAxios } = useContext(AppContext);

  // States
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedDriver, setSelectedDriver] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [filter, setFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  // --- UPDATED: 100 items per page as requested ---
  const itemsPerPage = 100;

  // --- STEP 1: FETCH & NORMALIZE ---
  const fetchDrivers = async () => {
    try {
      setLoading(true);
      const { data } = await authAxios.get(`/driver/drivers`);

      if (data.success) {
        // NORMALIZE: Ensure status is always lowercase for comparison
        const normalized = data.drivers.map(d => ({
          ...d,
          accountStatus: d.accountStatus?.toLowerCase() || 'pending'
        }));
        setDrivers(normalized);
      }
    } catch (error) {
      toast.error("Telemetry Link Failure");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (adminToken) fetchDrivers();
  }, [adminToken]);

  // --- STEP 2: FRONTEND FILTERING (Tabs + Omni-Search) ---
  const filteredDrivers = useMemo(() => {
    return drivers.filter(d => {
      const matchesTab = filter === "all" || d.accountStatus === filter;
      const q = searchTerm.toLowerCase();
      const matchesSearch =
        (d.fullName || "").toLowerCase().includes(q) ||
        (d.phone || "").includes(q) ||
        (d._id || "").toLowerCase().includes(q) ||
        (d.vehicle?.plateNumber || "").toLowerCase().includes(q);

      return matchesTab && matchesSearch;
    });
  }, [drivers, filter, searchTerm]);

  // --- STEP 3: PAGINATE FILTERED DATA (Slicing 100 items) ---
  const paginatedDrivers = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredDrivers.slice(start, start + itemsPerPage);
  }, [filteredDrivers, currentPage]);

  // --- STEP 4: CALC TOTAL PAGES ---
  const totalPages = Math.ceil(filteredDrivers.length / itemsPerPage);

  // Reset to page 1 when filter or search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [filter, searchTerm]);

  // --- STEP 5: VIEW SIGNED AGREEMENT ---
  const viewAgreement = (driver,e) => {
     if (e) e.stopPropagation();
    const name = encodeURIComponent(driver.fullName);
    const id = encodeURIComponent(driver._id || "N/A");
  const phone = encodeURIComponent(driver.phone || "N/A");
    const date = encodeURIComponent(driver.legalAcceptance?.acceptedAt || "");
    const ip = encodeURIComponent(driver.legalAcceptance?.ipAddress || "");
    window.open(
      `/agreement?name=${name}&id=${id}&phone=${phone}&date=${date}&ip=${ip}&adminView=true`,
      '_blank'
    );
  };

  const updateStatus = async (driverId, status) => {
    const toastId = toast.loading(`Synchronizing Handshake...`);
    try {
      const { data } = await authAxios.post('/driver/verify-driver', { driverId, status });
      if (data.success) {
        toast.success(`Captain Protocol: ${status.toUpperCase()}`, { id: toastId });
        fetchDrivers();
        setSelectedDriver(null);
      }
    } catch (error) {
      toast.error("Handshake Aborted", { id: toastId });
    }
  };

  return (
    <div className="p-6 md:p-12 bg-[#F8FAFC] min-h-screen text-slate-800 font-sans relative overflow-x-hidden">
      {/* Background Decor */}
      <div className="fixed top-0 right-0 w-[600px] h-[600px] bg-amber-50 rounded-full blur-[150px] -z-10 opacity-60" />
      <div className="fixed bottom-0 left-0 w-[500px] h-[500px] bg-blue-50 rounded-full blur-[150px] -z-10 opacity-60" />

      <div className="max-w-[1600px] mx-auto">
        {/* Header */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-8 mb-16">
          <div>
            <div className="flex items-center gap-4 mb-3">
              <div className="p-3.5 bg-slate-950 rounded-2xl shadow-2xl"><Bike size={32} className="text-amber-400" /></div>
              <h1 className="text-4xl font-black tracking-tighter text-slate-950 italic uppercase">Fleet <span className="text-amber-500">Audit</span></h1>
            </div>
            <div className="flex items-center gap-3 ml-1 text-slate-400 font-bold uppercase text-[10px] tracking-[0.2em]">
              <span className="flex items-center gap-1.5 text-emerald-500"><ShieldCheck size={14} /> Handshake Active</span>
              <span>•</span>
              <span>{filteredDrivers.length} Profiles in View</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 w-full lg:w-auto">
            <div className="relative group sm:w-96">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-amber-500" size={20} />
              <input
                type="text" placeholder="Omni-Search ID, Name, Plate..."
                value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-[22px] py-4 pl-12 pr-4 text-xs font-black shadow-sm focus:ring-8 ring-amber-500/5 outline-none transition-all"
              />
            </div>

            <div className="flex gap-1 bg-white p-1.5 rounded-[26px] border border-slate-200 shadow-sm">
              {["all", "pending", "approved", "rejected"].map((s) => (
                <button
                  key={s} onClick={() => setFilter(s)}
                  className={`px-7 py-2.5 rounded-[20px] text-[10px] font-black uppercase tracking-widest transition-all duration-300 ${filter === s ? "bg-slate-950 text-amber-400 shadow-xl scale-105" : "text-slate-400 hover:text-slate-900"
                    }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Listing */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
            {[...Array(8)].map((_, i) => <div key={i} className="h-46 bg-white animate-pulse rounded-[3.5rem]" />)}
          </div>
        ) : filteredDrivers.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 ">
            {paginatedDrivers.map((driver) => (
              <DriverCard key={driver._id} driver={driver} onClick={() => setSelectedDriver(driver)} />
            ))}
          </div>
        )}

        {totalPages > 1 && <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />}
      </div>

      <AnimatePresence>
        {selectedDriver && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSelectedDriver(null)} className="fixed inset-0 bg-slate-950/40 backdrop-blur-3xl z-[60]" />
            <motion.div initial={{ opacity: 0, scale: 0.9, y: 40 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 40 }} className="fixed inset-4 md:inset-auto md:top-1/2 md:left-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:w-[750px] md:h-[90vh] bg-white border border-white rounded-[60px] shadow-2xl z-[70] flex flex-col overflow-hidden">
              {/* Header */}
              <div className="p-12 pb-8 flex justify-between items-start bg-slate-50/50 border-b border-slate-100">
                <div className="flex items-center gap-8">
                  <div className="relative">
                    <img src={selectedDriver.profilePhoto.url} className="w-28 h-28 rounded-[3rem] object-cover border-4 border-white shadow-2xl" alt="P" />
                    {selectedDriver.profilePhoto.verified && <div className="absolute -bottom-1 -right-1 bg-emerald-500 text-white p-2 rounded-full border-4 border-white"><Check size={16} strokeWidth={4} /></div>}
                  </div>
                  <div>
                    <h2 className="text-3xl font-black text-slate-950 uppercase italic tracking-tighter leading-none">{selectedDriver.fullName}</h2>
                    <div className="flex items-center gap-3 mt-3">
                      <span className="flex items-center gap-1.5 text-[10px] font-black text-amber-500 bg-amber-50 px-3 py-1.5 rounded-xl border border-amber-100 uppercase tracking-widest"><Star size={14} fill="currentColor" /> {selectedDriver.rating?.average || '5.0'}</span>
                      <span className="flex items-center gap-1.5 text-[10px] font-black text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-100 uppercase tracking-widest"><Wallet size={14} /> ₹{selectedDriver.walletBalance}</span>
                      <span className="text-[9px] font-mono text-slate-400 uppercase tracking-tighter">ID: {selectedDriver._id}</span>
                    </div>
                  </div>
                </div>
                <button onClick={() => setSelectedDriver(null)} className="p-4 bg-white text-slate-400 hover:text-rose-500 rounded-3xl transition-all"><XCircle size={32} /></button>
              </div>

              <div className="flex-1 overflow-y-auto p-12 custom-scrollbar space-y-10">

                {/* NEW: LEGAL COMPLIANCE SECTION */}
                <section>
                  <h3 className="text-[10px] font-black uppercase tracking-[0.4em] text-slate-300 mb-6 ml-2 flex items-center gap-2">
                    <FileSignature size={16} className="text-amber-500" /> Compliance Tracking
                  </h3>
                  <div className={`p-8 rounded-[3rem] border-2 transition-all flex flex-col md:flex-row justify-between items-center gap-6 ${selectedDriver.legalAcceptance?.accepted ? 'bg-emerald-50/30 border-emerald-100' : 'bg-rose-50/30 border-rose-100'}`}>
                    <div className="text-center md:text-left">
                      <div className="flex items-center gap-2 justify-center md:justify-start mb-2">
                        <span className={`text-sm font-black uppercase italic ${selectedDriver.legalAcceptance?.accepted ? 'text-emerald-600' : 'text-rose-500'}`}>
                          {selectedDriver.legalAcceptance?.accepted ? 'Master SLA Signed' : 'Legal Signature Pending'}
                        </span>
                        {selectedDriver.legalAcceptance?.accepted && <span className="bg-emerald-500 text-white text-[8px] font-bold px-1.5 rounded">VERIFIED</span>}
                      </div>
                      <div className="flex items-center gap-4 opacity-50 ml-0.5">
                        <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase"><Calendar size={12} /> {selectedDriver.legalAcceptance?.acceptedAt ? new Date(selectedDriver.legalAcceptance.acceptedAt).toLocaleDateString() : '--'}</span>
                        <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase"><Globe size={12} /> {selectedDriver.legalAcceptance?.ipAddress || 'IP Not Captured'}</span>
                      </div>
                    </div>
                    <button
                      onClick={() => viewAgreement(selectedDriver)}
                      className="px-8 py-3 bg-slate-950 text-amber-400 rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-2xl hover:scale-105 transition-all"
                    >
                      View Signed Document
                    </button>
                  </div>
                </section>

                <section>
                  <h3 className="text-[10px] font-black uppercase tracking-[0.4em] text-slate-300 mb-6 ml-2">Verification Protocols</h3>
                  <div className="grid grid-cols-1 gap-5">
                    <DocPreview label="Driving License" status={selectedDriver.documents.license.status} onPreview={() => setPreviewDoc({ url: selectedDriver.documents.license.url, title: "Driving License" })} />
                    <DocPreview label="Identity Proof" status={selectedDriver.documents.aadhar.status} onPreview={() => setPreviewDoc({ url: selectedDriver.documents.aadhar.url, title: "Aadhaar Identity" })} />
                    <DocPreview label="Vehicle RC Book" status={selectedDriver.documents.rcBook.status} onPreview={() => setPreviewDoc({ url: selectedDriver.documents.rcBook.url, title: "Vehicle RC Book" })} />
                  </div>
                </section>

                <div className="bg-slate-950 rounded-[4rem] p-10 text-white relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-48 h-48 bg-amber-500 blur-[100px] opacity-20 -mr-20 -mt-20" />
                  <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 mb-8 flex items-center gap-2"><Truck size={18} className="text-amber-500" /> Machine Telemetry</h3>
                  <div className="grid grid-cols-2 gap-12">
                    <InfoItem icon={Calendar} label="Machine Model" value={selectedDriver.vehicle.model} />
                    <InfoItem icon={Smartphone} label="Plate Token" value={selectedDriver.vehicle.plateNumber} isMono />
                    <InfoItem icon={Mail} label="Registry Contact" value={selectedDriver.email} />
                    <InfoItem icon={Phone} label="Satellite Line" value={selectedDriver.phone} />
                  </div>
                </div>
              </div>

              {/* Footer Actions */}
              {selectedDriver.accountStatus === "pending" && (
                <div className="p-12 bg-white/80 backdrop-blur-xl border-t border-slate-100 flex gap-6">
                  <button onClick={() => updateStatus(selectedDriver._id, "approved")} className="flex-1 bg-emerald-500 text-white py-5 rounded-[2rem] font-black text-xs uppercase tracking-[0.2em] hover:bg-emerald-600 transition-all flex items-center justify-center gap-3 shadow-xl shadow-emerald-500/20"><ShieldCheck size={22} /> Verify & Enroll</button>
                  <button onClick={() => updateStatus(selectedDriver._id, "rejected")} className="flex-1 bg-white border-2 border-rose-100 text-rose-500 py-5 rounded-[2rem] font-black text-xs uppercase tracking-[0.2em] hover:bg-rose-50 transition-all">Decline Access</button>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* LEVEL 2 MODAL: DOC PREVIEW */}
      <AnimatePresence>
        {previewDoc && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setPreviewDoc(null)} className="fixed inset-0 bg-white/20 backdrop-blur-[40px] z-[80]" />
            <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[90vw] h-[90vh] bg-white border border-slate-100 rounded-[5rem] shadow-2xl z-[90] flex flex-col overflow-hidden">
              <div className="p-8 border-b border-slate-100 flex justify-between items-center">
                <span className="font-black text-xs uppercase tracking-widest text-slate-400">Inspecting: <span className="text-slate-950 italic">{previewDoc.title}</span></span>
                <div className="flex gap-4">
                  <a href={previewDoc.url} download className="p-4 bg-slate-100 text-slate-600 rounded-3xl hover:text-slate-950 transition-all"><Download size={24} /></a>
                  <button onClick={() => setPreviewDoc(null)} className="p-4 bg-rose-50 text-rose-500 rounded-3xl hover:bg-rose-500 hover:text-white transition-all"><XCircle size={24} /></button>
                </div>
              </div>
              <div className="flex-1 bg-[#F1F5F9] flex items-center justify-center p-12 overflow-hidden">
                <img src={previewDoc.url} className="max-w-full max-h-full object-contain rounded-[3rem] shadow-2xl border-[12px] border-white" alt="Doc" />
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

// --- HELPERS ---

const DriverCard = ({ driver, onClick }) => {
  const isPending = driver.accountStatus === 'pending';
  const statusStyles = {
    pending: "bg-amber-50 text-amber-600 border-amber-200",
    approved: "bg-emerald-50 text-emerald-600 border-emerald-100",
    rejected: "bg-rose-50 text-rose-600 border-rose-100",
  };

  return (
    <motion.div
      whileHover={{}}
      onClick={onClick}
      className={`group relative flex items-center gap-8 p-6 rounded-[2.5rem] bg-white border transition-all cursor-pointer
      ${isPending
          ? 'border-amber-400 shadow-[0_20px_50px_rgba(251,191,36,0.15)] ring-1 ring-amber-200'
          : 'border-slate-100 shadow-[0_10px_40px_rgba(0,0,0,0.03)] hover:shadow-[0_30px_60px_rgba(0,0,0,0.08)]'
        }`}
    >
      {/* 1. Large Profile Section */}
      <div className="relative shrink-0">
        <div className="absolute inset-0 bg-amber-500 rounded-[2rem] blur-2xl opacity-0 group-hover:opacity-20 transition-opacity" />
        <img
          src={driver.profilePhoto?.url}
          className="relative w-24 h-24 rounded-[2rem] object-cover border-4 border-white shadow-xl rotate-[-2deg] group-hover:rotate-0 transition-transform duration-500"
          alt="Driver"
        />
        {isPending && (
          <span className="absolute -top-2 -right-2 flex h-6 w-6">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-6 w-6 bg-amber-500 border-2 border-white"></span>
          </span>
        )}
      </div>

      {/* 2. Main Identity (The "Big" Text) */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-4 mb-2">
          <h3 className="text-4xl font-black text-slate-950 uppercase tracking-tighter leading-none truncate">
            {driver.fullName}
          </h3>
          <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-[0.2em] border shadow-sm ${statusStyles[driver.accountStatus]}`}>
            {driver.accountStatus}
          </span>
        </div>

        {/* Sub-info Row */}
        <div className="flex items-center gap-6">
          <div className="flex flex-col">
            <span className="text-[10px] font-black text-amber-500 uppercase tracking-widest mb-0.5">Vehicle Type</span>
            <span className="text-sm font-bold text-slate-500">{driver.vehicle.type}</span>
          </div>

          <div className="h-8 w-[1px] bg-slate-100" /> {/* Vertical Divider */}

          <div className="flex flex-col">
            <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-0.5">Plate Number</span>
            <span className="text-base font-black text-slate-700 font-mono tracking-tighter">
              {driver.vehicle.plateNumber || 'FLEET_ID'}
            </span>
          </div>
          {driver.legalAcceptance?.accepted && (
            <div className="ml-auto text-emerald-500" title="SLA SIGNED"><FileSignature size={24} /></div>
          )}
        </div>
      </div>

      {/* 3. Action Icon */}
      <div className="shrink-0 flex items-center justify-center w-16 h-16 rounded-3xl bg-slate-50 group-hover:bg-slate-950 text-slate-300 group-hover:text-amber-500 transition-all duration-300">
        <ChevronRight size={32} strokeWidth={3} />
      </div>
    </motion.div>
  );
};

const DocPreview = ({ label, status, onPreview }) => {
  const isApproved = status === 'approved';
  return (
    <div className={`p-7 rounded-[2.5rem] border transition-all flex justify-between items-center group ${isApproved ? 'bg-emerald-50/40 border-emerald-200' : 'bg-white border-slate-100 hover:border-amber-400'}`}>
      <div className="flex items-center gap-6">
        <div className={`w-16 h-16 rounded-[1.5rem] flex items-center justify-center transition-all border ${isApproved ? 'bg-emerald-500 text-white' : 'bg-slate-50 text-slate-400'}`}><FileText size={28} /></div>
        <div>
          <div className="flex items-center gap-3 mb-1.5">
            <span className="text-base font-black text-slate-950 italic uppercase tracking-tighter">{label}</span>
            <span className={`text-[9px] font-black px-2.5 py-1 rounded-lg uppercase tracking-widest ${isApproved ? 'bg-emerald-100 text-emerald-600' : 'bg-amber-50 text-amber-500'}`}>{isApproved ? 'Verified ✓' : 'Pending'}</span>
          </div>
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-300">{isApproved ? 'Handshake Complete' : 'Manual Audit Required'}</span>
        </div>
      </div>
      <button onClick={onPreview} className="p-5 rounded-[1.2rem] bg-slate-50 text-slate-400 hover:bg-slate-950 hover:text-white transition-all shadow-md"><Eye size={24} /></button>
    </div>
  );
};

const InfoItem = ({ icon: Icon, label, value, isMono }) => (
  <div>
    <span className="text-[11px] font-black uppercase tracking-[0.2em] text-slate-500 flex items-center gap-2 mb-3"><Icon size={16} className="text-amber-500" /> {label}</span>
    <p className={`text-base font-black text-slate-100 leading-tight ${isMono ? 'font-mono text-amber-400 uppercase tracking-tighter' : ''}`}>{value}</p>
  </div>
);

const Pagination = ({ currentPage, totalPages, onPageChange }) => (
  <div className="flex items-center justify-center gap-5 mt-28 pb-20 overflow-x-auto px-4 no-scrollbar">
    <button disabled={currentPage === 1} onClick={() => onPageChange(currentPage - 1)} className="p-6 bg-white border border-slate-100 rounded-[1.5rem] text-slate-400 hover:text-slate-950 disabled:opacity-20 shadow-xl transition-all flex-shrink-0"><ChevronLeft size={32} /></button>

    <div className="flex gap-3">
      {[...Array(totalPages)].map((_, i) => (
        <button key={i} onClick={() => onPageChange(i + 1)} className={`w-16 h-16 md:w-20 md:h-20 rounded-[1.5rem] font-black text-lg transition-all shadow-2xl border flex-shrink-0 ${i + 1 === currentPage ? "bg-slate-950 text-white border-slate-950 scale-110 shadow-slate-300" : "bg-white border-slate-100 text-slate-400 hover:border-amber-400 hover:text-slate-950"}`}>{i + 1}</button>
      )).slice(Math.max(0, currentPage - 5), Math.min(totalPages, currentPage + 5))}
    </div>

    <button disabled={currentPage === totalPages} onClick={() => onPageChange(currentPage + 1)} className="p-6 bg-white border border-slate-100 rounded-[1.5rem] text-slate-400 hover:text-slate-950 disabled:opacity-20 shadow-xl transition-all flex-shrink-0"><ChevronRight size={32} /></button>
  </div>
);

const EmptyState = () => (
  <div className="py-32 text-center border-8 border-dashed border-slate-50 rounded-[6rem]">
    <ShieldCheck size={48} className="mx-auto text-slate-200 mb-8" />
    <p className="text-slate-300 font-black uppercase tracking-[0.4em] text-sm">Protocol Secure</p>
  </div>
);

export default AdminDriverVerify;