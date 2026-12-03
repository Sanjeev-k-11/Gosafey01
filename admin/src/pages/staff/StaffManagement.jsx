import React, { useState, useEffect, useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AppContext } from '../../context/AppContext';
import {
  UserPlus, Search, X, Briefcase, Landmark, ExternalLink,
  UserCheck, UserX, RefreshCw, Smartphone, BarChart3,
  Award, AlertTriangle, Zap, User, Terminal, ShieldCheck,
  ChevronRight, FileText, Mail, Phone, Calendar, MapPin, Edit3
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';
import { useSearchParams } from 'react-router-dom';

const StaffManagement = () => {
  const { authAxios } = useContext(AppContext);
  const navigate = useNavigate();

    const [searchParams] = useSearchParams();

  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [deptFilter, setDeptFilter] = useState("all");
  const [selectedStaff, setSelectedStaff] = useState(null);

  useEffect(() => { fetchStaff(); }, []);
  const deptFilterFromUrl = searchParams.get('department');

   useEffect(() => {
    if (deptFilterFromUrl) {
      setDeptFilter(deptFilterFromUrl);
    }
    fetchStaff();
  }, [deptFilterFromUrl]);

  const fetchStaff = async () => {
    try {
      setLoading(true);
      const res = await authAxios.get('/staffro/all');
      if (res.data.success) setStaff(res.data.data);
    } catch (err) {
      toast.error("Registry Sync Failed");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleBlock = async (id) => {
    try {
      const res = await authAxios.patch(`/staffro/block/${id}`);
      if (res.data.success) {
        toast.info(res.data.message);
        setStaff(prev => prev.map(s => s._id === id ? { ...s, status: res.data.status } : s));
        if (selectedStaff?._id === id) setSelectedStaff({ ...selectedStaff, status: res.data.status });
      }
    } catch (err) { toast.error("Update Failed"); }
  };

  const handleTerminate = async (id) => {
    if (!window.confirm("PERMANENT DELETE: Proceed with caution?")) return;
    try {
      const res = await authAxios.delete(`/staffro/delete/${id}`);
      if (res.data.success) {
        toast.success("Record Deleted");
        setStaff(prev => prev.filter(s => s._id !== id));
        setSelectedStaff(null);
      }
    } catch (err) { toast.error("Delete Failed"); }
  };

  const filteredStaff = staff.filter(s => {
    const matchesSearch = s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.employeeId?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole = roleFilter === "all" || s.role === roleFilter;
    const matchesDept = deptFilter === "all" || s.department === deptFilter;
    return matchesSearch && matchesRole && matchesDept;
  });

  return (
    <div className="min-h-screen bg-slate-50 font-sans pt-32 pb-10 px-6">
      <div className="max-w-[1600px] mx-auto">

        {/* --- TOP HUD --- */}
        <div className="flex flex-col lg:flex-row justify-between items-end mb-12 gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 bg-blue-600 rounded-full animate-pulse"></span>
              <p className="text-[10px] font-black uppercase tracking-[0.4em] text-slate-400">System Live / Personnel</p>
            </div>
            <h1 className="text-6xl font-black text-slate-900 tracking-tighter uppercase italic leading-none">
              Staff <span className="text-blue-600">Nodes</span>
            </h1>
          </div>

          <div className="flex flex-wrap gap-4">
            <StatWidget label="Active" value={staff.filter(s => s.status === 'active').length} color="text-green-600" />
            <StatWidget label="Total" value={staff.length} color="text-slate-900" />
            <button onClick={() => navigate('/staffadds')} className="bg-blue-600 text-white px-10 py-5 rounded-3xl font-black text-xs uppercase tracking-widest hover:bg-slate-900 transition-all shadow-2xl shadow-blue-200 flex items-center gap-3">
              <UserPlus size={20} /> Enroll Member
            </button>
          </div>
        </div>

        {/* --- COMMAND CENTER (SEARCH) --- */}
        <div className="bg-white p-3 rounded-[2.5rem] shadow-xl shadow-slate-200/50 mb-12 flex flex-col lg:flex-row gap-3 border border-slate-100">
          <div className="relative flex-1">
            <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300" size={22} />
            <input
              type="text"
              placeholder="Search Identity or ID Code..."
              className="w-full bg-slate-50 border-none rounded-[1.8rem] py-5 pl-16 pr-6 text-slate-900 font-bold text-sm focus:ring-2 focus:ring-blue-500/20 outline-none"
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <select className="bg-slate-50 text-slate-500 px-8 py-5 rounded-[1.8rem] font-black text-[10px] uppercase tracking-widest border-none outline-none cursor-pointer hover:bg-slate-100 transition-all" onChange={(e) => setRoleFilter(e.target.value)}>
              <option value="all">All Roles</option>
              <option value="staff">Staff</option>
              <option value="manager">Manager</option>
              <option value="admin">Admin</option>
            </select>
            <select className="bg-slate-50 text-slate-500 px-8 py-5 rounded-[1.8rem] font-black text-[10px] uppercase tracking-widest border-none outline-none cursor-pointer hover:bg-slate-100 transition-all" onChange={(e) => setDeptFilter(e.target.value)}>
              <option value="all">All Units</option>
              {["HR", "Operations", "Support", "Finance", "Technical"].map(d => <option key={d} value={d}>{d} Unit</option>)}
            </select>
          </div>
        </div>

        {/* --- REGISTRY GRID --- */}
        {loading ? (
          <div className="h-96 flex flex-col items-center justify-center">
            <RefreshCw size={50} className="animate-spin text-blue-500 mb-6" />
            <p className="text-slate-400 font-black uppercase tracking-[0.5em] text-xs">Accessing Encrypted Registry</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
            <AnimatePresence>
              {filteredStaff.map((member) => (
                <StaffNode key={member._id} member={member} onClick={() => setSelectedStaff(member)} />
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* --- HORIZONTAL DOSSIER MODAL --- */}
      <AnimatePresence>
        {selectedStaff && (
          <DossierModal
            staff={selectedStaff}
            navigate={navigate}
            onClose={() => setSelectedStaff(null)}
            onToggleBlock={() => handleToggleBlock(selectedStaff._id)}
            onTerminate={() => handleTerminate(selectedStaff._id)}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

/* --- ENHANCED STAFF CARD --- */
const StaffNode = ({ member, onClick }) => (
  <motion.div
    layout initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
    whileHover={{ y: -10 }}
    onClick={onClick}
    className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm hover:shadow-2xl hover:border-blue-100 transition-all cursor-pointer group relative overflow-hidden"
  >
    <div className="flex items-start justify-between mb-8">
      <div className="relative">
        <img src={member.profileImage} className="w-20 h-20 rounded-3xl object-cover border-4 border-slate-50 group-hover:border-blue-500 transition-all" alt="" />
        <div className={`absolute -bottom-1 -right-1 w-6 h-6 rounded-full border-4 border-white ${member.status === 'active' ? 'bg-green-500' : 'bg-red-500'}`} />
      </div>
      <div className="text-right">
        <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">{member.employeeId}</p>
        <div className="mt-2 flex flex-col items-end gap-1">
          <span className="text-[9px] font-black text-blue-600 bg-blue-50 px-2 py-1 rounded-lg uppercase tracking-tighter">{member.role}</span>
        </div>
      </div>
    </div>

    <div className="space-y-1 mb-6">
      <h3 className="text-2xl font-black text-slate-900 uppercase tracking-tighter leading-none group-hover:text-blue-600 transition-colors">{member.name}</h3>
      <p className="text-[11px] font-bold text-slate-400 flex items-center gap-1.5 uppercase tracking-wider">
        <Briefcase size={12} className="text-blue-500" /> {member.designation}
      </p>
    </div>

    <div className="space-y-3 pt-6 border-t border-slate-50">
      <div className="flex items-center gap-3 text-slate-500">
        <Mail size={14} /> <span className="text-[10px] font-bold truncate">{member.email}</span>
      </div>
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">{member.department} Unit</span>
        <div className="flex items-center gap-1">
          <Award size={14} className="text-amber-500" />
          <span className="text-xs font-black text-slate-900">{member.performanceRating || 0}/5</span>
        </div>
      </div>
    </div>
  </motion.div>
);

/* --- HORIZONTAL MODAL (THE BIG FIX) --- */
const DossierModal = ({ staff, navigate, onClose, onToggleBlock, onTerminate }) => {
  const [tab, setTab] = useState('sheet-1');
  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 md:p-8 bg-slate-900/40 backdrop-blur-xl">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
        className="bg-white w-full max-w-7xl h-full max-h-[850px] rounded-[4rem] shadow-2xl flex flex-row overflow-hidden border-[12px] border-white"
      >
        {/* LEFT SIDEBAR (FIXED WIDTH) */}
        <div className="w-80 bg-slate-50 border-r border-slate-100 p-10 flex flex-col shrink-0">
          <div className="flex flex-col items-center mb-10">
            <div className="relative mb-6">
              <img src={staff.profileImage} className="w-40 h-40 rounded-[3.5rem] object-cover border-8 border-white shadow-2xl" alt="" />
              <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 bg-blue-600 text-white px-5 py-2 rounded-2xl text-[10px] font-black uppercase tracking-widest whitespace-nowrap shadow-xl">
                ID: {staff.employeeId}
              </div>
            </div>
            <h2 className="text-3xl font-black text-slate-900 text-center uppercase tracking-tighter leading-tight mt-4">{staff.name}</h2>
            <p className="text-blue-600 text-[10px] font-black uppercase tracking-[0.4em] mt-2 italic">{staff.role} Portal</p>
          </div>

          <div className="space-y-2 flex-1 overflow-y-auto pr-2 custom-scroll">
            <SidebarLink active={tab === 'sheet-1'} label="Identity Profile" icon={<User size={18} />} onClick={() => setTab('sheet-1')} />
            <SidebarLink active={tab === 'sheet-2'} label="Service Assignment" icon={<Terminal size={18} />} onClick={() => setTab('sheet-2')} />
            <SidebarLink active={tab === 'sheet-3'} label="Financial/KYC" icon={<Landmark size={18} />} onClick={() => setTab('sheet-3')} />
            <SidebarLink active={tab === 'sheet-4'} label="Efficiency Intel" icon={<BarChart3 size={18} />} onClick={() => setTab('sheet-4')} />
            <SidebarLink active={tab === 'sheet-5'} label="Security Access" icon={<ShieldCheck size={18} />} onClick={() => setTab('sheet-5')} />
          </div>

          <div className="mt-8 pt-8 border-t border-slate-200 flex flex-col gap-3">
            <button onClick={onToggleBlock} className="w-full p-5 rounded-3xl bg-white border border-slate-200 text-slate-800 font-black text-[10px] uppercase tracking-widest hover:bg-slate-900 hover:text-white transition-all shadow-sm">
              {staff.status === 'active' ? 'Suspend Node' : 'Activate Node'}
            </button>
            <button onClick={onTerminate} className="w-full p-5 rounded-3xl bg-red-50 text-red-600 font-black text-[10px] uppercase tracking-widest hover:bg-red-600 hover:text-white transition-all">
              Purge Record
            </button>
            <button
              onClick={() => {
                onClose();
                navigate(`/staff/edit/${staff._id}`);
              }}
              className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-blue-600 transition-all"
            >
              <Edit3 size={14} /> Full Edit Details
            </button>
          </div>
        </div>

        {/* RIGHT CONTENT (SCROLLABLE AREA) */}
        <div className="flex-1 bg-white p-14 overflow-y-auto relative scroll-smooth">
          <button onClick={onClose} className="absolute top-10 right-10 p-4 bg-slate-50 text-slate-400 rounded-3xl hover:bg-blue-600 hover:text-white transition-all z-50 shadow-sm">
            <X size={24} />
          </button>

          <AnimatePresence mode="wait">
            <motion.div key={tab} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
              {tab === 'sheet-1' && (
                <div className="space-y-12 pb-10">
                  <Header title="Identity Profile" sub="Legal documentation and contact data" />
                  <div className="grid grid-cols-2 gap-10">
                    <Data label="Full Legal Name" value={staff.name} />
                    <Data label="Official Email" value={staff.email} />
                    <Data label="Mobile Registry" value={staff.phone} />
                    <Data label="Current Status" value={staff.status} highlight />
                  </div>
                  <div className="p-10 bg-slate-50 rounded-[3.5rem] border border-slate-100">
                    <div className="flex items-center gap-3 mb-8">
                      <MapPin size={20} className="text-blue-600" />
                      <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Geolocation & Address</p>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
                      <Data label="Street" value={staff.address?.street} />
                      <Data label="City" value={staff.address?.city} />
                      <Data label="State" value={staff.address?.state} />
                      <Data label="Pincode" value={staff.address?.pincode} />
                    </div>
                  </div>
                  <div className="p-10 bg-blue-50 rounded-[3.5rem] border border-blue-100/50">
                    <p className="text-[11px] font-black text-blue-400 uppercase tracking-widest mb-8">Emergency Protocols</p>
                    <div className="grid grid-cols-3 gap-8">
                      <Data label="Guardian/Contact" value={staff.emergencyContact?.name} />
                      <Data label="Relationship" value={staff.emergencyContact?.relationship} />
                      <Data label="Priority Phone" value={staff.emergencyContact?.phone} />
                    </div>
                  </div>
                </div>
              )}

              {tab === 'sheet-2' && (
                <div className="space-y-12">
                  <Header title="Service Assignment" sub="Organization role and contract terms" />
                  <div className="grid grid-cols-3 gap-12">
                    <Data label="Node ID" value={staff.employeeId} />
                    <Data label="Unit Assignment" value={staff.department} />
                    <Data label="Designation" value={staff.designation} />
                    <Data label="Contract Basis" value={staff.employmentType} />
                    <Data label="Joining Epoch" value={new Date(staff.joiningDate).toDateString()} />
                    <Data label="Annual Compensation" value={`₹ ${staff.salary?.toLocaleString()}`} highlight />
                  </div>
                  <div className="p-10 border-4 border-dashed border-slate-100 rounded-[3.5rem]">
                    <p className="text-[11px] font-black text-slate-300 uppercase tracking-widest mb-4">Official Bio / Description</p>
                    <p className="text-slate-500 font-medium leading-relaxed">System recorded data for professional history. No specific bio updated for this personnel node yet.</p>
                  </div>
                </div>
              )}

              {tab === 'sheet-3' && (
                <div className="space-y-12">
                  <Header title="Financial & KYC" sub="Banking core and government validation" />
                  <div className="grid grid-cols-2 gap-8 p-12 bg-slate-900 rounded-[4rem] text-white shadow-2xl">
                    <Data label="Bank Entity" value={staff.bankDetails?.bankName} dark />
                    <Data label="Account Identification" value={staff.bankDetails?.accountNumber} dark />
                    <Data label="Electronic Route (IFSC)" value={staff.bankDetails?.ifscCode} dark />
                    <Data label="Signature Name" value={staff.bankDetails?.accountHolderName} dark />
                  </div>
                  <div className="flex items-center justify-between p-10 bg-slate-50 rounded-[3.5rem] border border-slate-100">
                    <div className="flex items-center gap-6">
                      <div className="w-16 h-16 bg-white rounded-3xl flex items-center justify-center shadow-sm text-blue-600">
                        <FileText size={32} />
                      </div>
                      <div>
                        <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest">{staff.governmentIdType}</p>
                        <p className="text-2xl font-black text-slate-900 mt-1 tracking-tighter">{staff.governmentIdNumber}</p>
                      </div>
                    </div>
                    <a href={staff.governmentIdPhoto} target="_blank" className="bg-slate-900 text-white px-10 py-5 rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] shadow-lg hover:bg-blue-600 transition-all">
                      Audit Document
                    </a>
                  </div>
                </div>
              )}

              {tab === 'sheet-4' && (
                <div className="space-y-12">
                  <Header title="Efficiency Intel" sub="Performance metrics and attendance logs" />
                  <div className="grid grid-cols-4 gap-6">
                    <Metric label="Service Rating" value={staff.performanceRating} icon={<Award />} color="text-amber-500" />
                    <Metric label="Tasks Executed" value={staff.totalTasksCompleted} icon={<Zap />} color="text-blue-500" />
                    <Metric label="Uptime (Days)" value={staff.totalPresentDays} icon={<UserCheck />} color="text-green-500" />
                    <Metric label="Incidents" value={staff.warnings} icon={<AlertTriangle />} color="text-red-500" />
                  </div>
                  <div className="bg-slate-50 p-12 rounded-[4rem] flex justify-around items-center text-center">
                    <div><p className="text-5xl font-black text-slate-900 tracking-tighter">{staff.totalWorkingDays}</p><p className="text-[10px] font-bold text-slate-400 uppercase mt-2 tracking-widest">Days Assigned</p></div>
                    <div className="w-px h-16 bg-slate-200"></div>
                    <div><p className="text-5xl font-black text-green-600 tracking-tighter">{staff.totalPresentDays}</p><p className="text-[10px] font-bold text-slate-400 uppercase mt-2 tracking-widest">Days Present</p></div>
                    <div className="w-px h-16 bg-slate-200"></div>
                    <div><p className="text-5xl font-black text-red-500 tracking-tighter">{staff.totalAbsentDays}</p><p className="text-[10px] font-bold text-slate-400 uppercase mt-2 tracking-widest">Days Absent</p></div>
                  </div>
                </div>
              )}

              {tab === 'sheet-5' && (
                <div className="space-y-12">
                  <Header title="Security Access" sub="Logon history and system encryption keys" />
                  <div className="grid grid-cols-2 gap-10">
                    <Data label="Last Access Timestamp" value={staff.lastLogin ? new Date(staff.lastLogin).toLocaleString() : 'Never'} />
                    <Data label="Login Attempts" value={staff.loginAttempts} />
                    <Data label="2FA Protocol" value={staff.twoFactorEnabled ? 'Active' : 'Bypassed'} />
                    <Data label="Encryption Key Reset" value={staff.passwordChangedAt ? new Date(staff.passwordChangedAt).toDateString() : 'Initial'} />
                  </div>
                  <div className="p-10 bg-slate-900 text-blue-400 rounded-[3rem] shadow-2xl">
                    <p className="text-[11px] font-black text-slate-500 uppercase tracking-widest mb-4">Device Linking Token</p>
                    <p className="text-xs font-mono break-all leading-relaxed bg-slate-800/50 p-6 rounded-2xl border border-slate-700">{staff.deviceToken || 'Token Not Synchronized'}</p>
                  </div>
                  <div className="p-10 border-4 border-slate-100 rounded-[3rem]">
                    <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-4">Supervisory Notes</p>
                    <p className="text-slate-600 italic font-medium leading-relaxed">"{staff.adminNotes || 'No administrative incidents or observations recorded for this personnel node.'}"</p>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
};

/* --- SHARED COMPONENTS --- */
const StatWidget = ({ label, value, color }) => (
  <div className="bg-white px-8 py-4 rounded-3xl border border-slate-100 shadow-sm flex flex-col justify-center min-w-[140px]">
    <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">{label}</p>
    <p className={`text-2xl font-black mt-1 ${color}`}>{value}</p>
  </div>
);

const SidebarLink = ({ active, label, icon, onClick }) => (
  <button onClick={onClick} className={`w-full flex items-center gap-4 p-5 rounded-3xl font-black text-[11px] uppercase tracking-widest transition-all ${active ? 'bg-blue-600 text-white shadow-2xl shadow-blue-200 translate-x-3' : 'text-slate-400 hover:bg-white hover:text-slate-900'}`}>
    {icon} {label}
  </button>
);

const Header = ({ title, sub }) => (
  <div className="border-b-4 border-slate-900 pb-8 mb-10">
    <h3 className="text-5xl font-black text-slate-900 uppercase tracking-tighter italic leading-none">{title}</h3>
    <p className="text-blue-600 text-[11px] font-black uppercase tracking-[0.4em] mt-3">{sub}</p>
  </div>
);

const Data = ({ label, value, highlight, dark }) => (
  <div className="space-y-2">
    <p className={`text-[10px] font-black uppercase tracking-[0.2em] ${dark ? 'text-slate-500' : 'text-slate-400'}`}>{label}</p>
    <p className={`text-sm font-black uppercase tracking-tight ${dark ? 'text-white' : highlight ? 'text-blue-600' : 'text-slate-800'}`}>{value || 'NULL'}</p>
  </div>
);

const Metric = ({ label, value, icon, color }) => (
  <div className="bg-white border-2 border-slate-50 p-8 rounded-[3.5rem] text-center shadow-sm hover:border-blue-100 transition-all">
    <div className={`flex justify-center mb-4 ${color}`}>{icon}</div>
    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{label}</p>
    <p className={`text-3xl font-black text-slate-900`}>{value || 0}</p>
  </div>
);

export default StaffManagement;