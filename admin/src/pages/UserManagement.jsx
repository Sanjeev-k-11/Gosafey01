import React, { useState, useEffect, useContext, useMemo } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { AppContext } from '../context/AppContext';
import { 
  Users, Search, Trash2, ShieldAlert, ShieldCheck, 
  ExternalLink, Mail, Phone, Hash, X, AlertTriangle, 
  RefreshCcw, ChevronRight , UserCheck, UserMinus, 
} from 'lucide-react';

const UserManagement = () => {
  const { backendUrl, adminToken } = useContext(AppContext);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [actionLoading, setActionLoading] = useState(null); // Track specific user being updated

  
  // Headers config for API calls
  const config = { headers: { token: adminToken } };

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const { data } = await axios.get(`${backendUrl}/admin/riders`, config);
          console.log("API Response Data:", data); // <--- ADD THIS LINE

      if (data.success) setUsers(data.riders);
    } catch (error) {
      console.error("Error fetching users", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchUsers(); }, []);
const stats = useMemo(() => ({
    total: users.length,
    active: users.filter(u => !u.isBlocked).length,
    blocked: users.filter(u => u.isBlocked).length
  }), [users]);
  
  const handleToggleBlock = async (id) => {
    setActionLoading(id);
    try {
      const { data } = await axios.patch(`${backendUrl}/admin/rider/toggle-block/${id}`, {}, config);
      if (data.success) {
        setUsers(users.map(u => u._id === id ? { ...u, isBlocked: data.isBlocked } : u));
        if(selectedUser?._id === id) setSelectedUser({...selectedUser, isBlocked: data.isBlocked});
      }
    } catch (error) {
      alert("Failed to update status");
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure? This action is permanent and will delete the user profile.")) return;
    try {
      const { data } = await axios.delete(`${backendUrl}/admin/rider/delete/${id}`, config);
      if (data.success) {
        setUsers(users.filter(u => u._id !== id));
        setSelectedUser(null);
      }
    } catch (error) {
      alert("Delete failed");
    }
  };

  const filteredUsers = users.filter(user => 
    user.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.phone.includes(searchQuery) ||
    user?.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="p-4 sm:p-8 bg-[#050505] min-h-screen text-gray-200">
      
      
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            <Users className="text-amber-500" size={32} />
            User Management
          </h1>
          <p className="text-gray-500 mt-1">Manage, monitor and moderate platform riders</p>
          <div className="flex flex-wrap gap-2 mt-4">
            <StatBadge icon={Users} label="Total" count={stats.total} color="bg-indigo-50 text-indigo-700" />
            <StatBadge icon={UserCheck} label="Active" count={stats.active} color="bg-emerald-50 text-emerald-700" />
            <StatBadge icon={UserMinus} label="Blocked" count={stats.blocked} color="bg-rose-50 text-rose-700" />
          
        </div>
        
        </div>
         

        <div className="relative group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-amber-500 transition-colors" size={20} />
          <input 
            type="text"
            placeholder="Search name, phone or email..."
            className="bg-gray-900/50 border border-gray-800 rounded-2xl py-3 pl-12 pr-6 w-full md:w-80 focus:outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20 transition-all text-sm"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

       {loading ? (
        <div className="h-64 flex flex-col items-center justify-center gap-4">
          <RefreshCcw className="animate-spin text-amber-500" size={40} />
          <p className="text-gray-500 font-medium animate-pulse">Decrypting User Data...</p>
        </div>
      ) : (
        <div className="bg-[#111]/80 backdrop-blur-xl border border-gray-800/50 rounded-3xl overflow-hidden shadow-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-900/40 text-gray-500 text-[11px] uppercase tracking-[0.2em] font-black">
                  <th className="px-8 py-5">Rider Information</th>
                  <th className="px-8 py-5">Verification</th>
                  <th className="px-8 py-5">Rides</th>
                  <th className="px-8 py-5">Status</th>
                  <th className="px-8 py-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/50">
                <AnimatePresence>
                  {filteredUsers.map((user) => (
                    <motion.tr 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      key={user._id} 
                      className="hover:bg-amber-500/[0.02] transition-colors group"
                    >
                      <td className="px-8 py-5">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700 flex items-center justify-center text-amber-500 font-bold text-lg shadow-inner">
                            {user.fullName.charAt(0)}
                          </div>
                          <div>
                            <div className="text-white font-bold text-sm tracking-wide">{user.fullName}</div>
                            <div className="text-gray-500 text-xs mt-0.5">{user.email || 'No email provided'}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-5">
                        <div className="text-gray-300 text-sm font-medium">{user.countryCode} {user.phone}</div>
                        {user.isPhoneVerified ? 
                          <span className="text-[10px] text-emerald-500 font-bold uppercase tracking-tighter">Verified</span> : 
                          <span className="text-[10px] text-gray-600 font-bold uppercase tracking-tighter">Pending</span>
                        }
                      </td>
                      <td className="px-8 py-5 text-sm font-mono text-amber-500 font-bold">
                        {user.totalRides || 0}
                      </td>
                      <td className="px-8 py-5">
                        {user.isBlocked ? (
                          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/10 text-red-500 border border-red-500/20 text-[10px] font-black uppercase">
                            <ShieldAlert size={12} /> Restricted
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 text-[10px] font-black uppercase">
                            <ShieldCheck size={12} /> Authorized
                          </div>
                        )}
                      </td>
                      <td className="px-8 py-5">
                        <div className="flex items-center justify-end gap-2">
                          <button 
                            onClick={() => setSelectedUser(user)}
                            className="p-2.5 rounded-xl bg-gray-900 border border-gray-800 text-gray-400 hover:text-white hover:border-amber-500/50 transition-all"
                            title="View Details"
                          >
                            <ExternalLink size={18} />
                          </button>
                          <button 
                            disabled={actionLoading === user._id}
                            onClick={() => handleToggleBlock(user._id)}
                            className={`p-2.5 rounded-xl border transition-all ${user.isBlocked 
                              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500 hover:bg-emerald-500/20' 
                              : 'bg-amber-500/10 border-amber-500/30 text-amber-500 hover:bg-amber-500/20'}`}
                            title={user.isBlocked ? "Unblock User" : "Block User"}
                          >
                            {actionLoading === user._id ? <RefreshCcw size={18} className="animate-spin" /> : user.isBlocked ? <ShieldCheck size={18} /> : <ShieldAlert size={18} />}
                          </button>
                          <button 
                            onClick={() => handleDelete(user._id)}
                            className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 hover:bg-red-500/20 transition-all"
                            title="Delete User"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
            {filteredUsers.length === 0 && (
              <div className="p-20 text-center">
                <AlertTriangle className="mx-auto text-gray-700 mb-4" size={48} />
                <p className="text-gray-500 font-medium">No users found matching your search criteria.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* User Detail Slide-over / Modal */}
      <AnimatePresence>
        {selectedUser && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setSelectedUser(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-lg bg-[#0f0f0f] border border-gray-800 rounded-[2.5rem] shadow-2xl overflow-hidden"
            >
              {/* Modal Top Bar */}
              <div className="h-24 bg-gradient-to-r from-amber-500 to-amber-600 relative">
                <button 
                  onClick={() => setSelectedUser(null)}
                  className="absolute top-6 right-6 p-2 bg-black/20 hover:bg-black/40 rounded-full text-white transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="px-8 pb-10 pt-0 relative">
                {/* Profile Pic overlap */}
                <div className="w-24 h-24 rounded-3xl bg-gray-900 border-4 border-[#0f0f0f] flex items-center justify-center text-amber-500 text-3xl font-black shadow-xl -mt-12 mb-6">
                  {selectedUser.fullName.charAt(0)}
                </div>

                <div className="mb-8">
                  <h2 className="text-2xl font-black text-white">{selectedUser.fullName}</h2>
                  <p className="text-gray-500 flex items-center gap-2 text-sm mt-1">
                    <Hash size={14} /> ID: {selectedUser._id}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 mb-8">
                  <DetailItem icon={Mail} label="Email Address" value={selectedUser.email || 'N/A'} />
                  <DetailItem icon={Phone} label="Contact Number" value={`${selectedUser.countryCode} ${selectedUser.phone}`} />
                  <DetailItem icon={RefreshCcw} label="Total Rides Completed" value={`${selectedUser.totalRides || 0} Trips`} highlight />
                </div>

                <div className="flex gap-3">
                  <button 
                    onClick={() => handleToggleBlock(selectedUser._id)}
                    className={`flex-1 py-4 rounded-2xl font-bold uppercase tracking-wider text-xs flex items-center justify-center gap-2 transition-all ${selectedUser.isBlocked 
                      ? 'bg-emerald-500 text-black hover:bg-emerald-400' 
                      : 'bg-white text-black hover:bg-gray-200'}`}
                  >
                    {selectedUser.isBlocked ? <ShieldCheck size={18} /> : <ShieldAlert size={18} />}
                    {selectedUser.isBlocked ? 'Restore Access' : 'Restrict Account'}
                  </button>
                  <button 
                    onClick={() => handleDelete(selectedUser._id)}
                    className="w-14 h-14 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-500 flex items-center justify-center hover:bg-red-500 transition-all hover:text-white"
                  >
                    <Trash2 size={20} />
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

const StatBadge = ({ icon: Icon, label, count, color }) => {
  return (
    <div
      className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold border border-black/5 ${color}`}
    >
      <Icon size={14} />
      <span className="uppercase tracking-wide">
        {label}: {count}
      </span>
    </div>
  );
};

// Helper Component
const DetailItem = ({ icon: Icon, label, value, highlight }) => (
  <div className="bg-gray-900/40 border border-gray-800/50 p-4 rounded-2xl flex items-center gap-4">
    <div className="p-2.5 bg-gray-900 rounded-xl text-amber-500">
      <Icon size={20} />
    </div>
    <div>
      <p className="text-[10px] uppercase tracking-widest text-gray-500 font-black">{label}</p>
      <p className={`text-sm font-bold mt-0.5 ${highlight ? 'text-amber-500' : 'text-gray-200'}`}>{value}</p>
    </div>
  </div>
);

export default UserManagement;