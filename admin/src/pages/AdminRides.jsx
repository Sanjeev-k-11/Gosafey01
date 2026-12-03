import React, { useState, useEffect, useContext } from 'react';
import { AppContext } from '../context/AppContext';
import { ChevronLeft, ChevronRight, Search, Filter, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

const AdminRides = () => {
  const { authAxios } = useContext(AppContext);
  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ currentPage: 1, totalPages: 1 });
  const [filterStatus, setFilterStatus] = useState("");

  const fetchAllRides = async (page = 1) => {
    setLoading(true);
    try {
      const res = await authAxios.get(`/ride/admin/all-rides?page=${page}&status=${filterStatus}`);
      if (res.data.success) {
        setRides(res.data.rides);
        setPagination(res.data.pagination);
      }
    } catch (error) {
      toast.error("Failed to load rides");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllRides(1);
  }, [filterStatus]);

  const getStatusColor = (status) => {
    const colors = {
      completed: "bg-emerald-100 text-emerald-700",
      cancelled: "bg-red-100 text-red-700",
      ongoing: "bg-blue-100 text-blue-700",
      requested: "bg-amber-100 text-amber-700",
    };
    return colors[status] || "bg-gray-100 text-gray-700";
  };

  return (
    <div className="p-6 bg-slate-50 min-h-screen">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header & Filters */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <h1 className="text-2xl font-black text-slate-800 uppercase tracking-tight">Manage All Rides</h1>
          
          <div className="flex items-center gap-3">
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <select 
                className="pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-bold outline-none focus:ring-2 ring-emerald-500"
                onChange={(e) => setFilterStatus(e.target.value)}
              >
                <option value="">All Statuses</option>
                <option value="requested">Requested</option>
                <option value="ongoing">Ongoing</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>
        </div>

        {/* Table Content */}
        <div className="bg-white border border-slate-200 rounded-[2rem] overflow-hidden shadow-sm">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Ride ID</th>
                <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">User / Driver</th>
                <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Route</th>
                <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Fare</th>
                <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                <tr>
                  <td colSpan="5" className="p-20 text-center">
                    <Loader2 className="animate-spin mx-auto text-emerald-500" size={32} />
                  </td>
                </tr>
              ) : rides.map((ride) => (
                <tr key={ride._id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="p-4">
                    <p className="text-xs font-bold text-slate-400">#{ride._id.slice(-6).toUpperCase()}</p>
                    <p className="text-[10px] text-slate-400">{new Date(ride.createdAt).toLocaleDateString()}</p>
                  </td>
                  <td className="p-4">
                    <div className="flex flex-col">
                      <span className="text-xs font-black text-slate-800">{ride.user?.fullName || 'N/A'}</span>
                      <span className="text-[10px] font-bold text-emerald-600">D: {ride.driver?.fullName || 'Searching...'}</span>
                    </div>
                  </td>
                  <td className="p-4">
                    <p className="text-[10px] font-bold text-slate-500 truncate max-w-[150px]">From: {ride.pickup.address}</p>
                    <p className="text-[10px] font-bold text-slate-800 truncate max-w-[150px]">To: {ride.drop.address}</p>
                  </td>
                  <td className="p-4">
                    <span className="text-xs font-black text-slate-900">₹{ride.fare}</span>
                  </td>
                  <td className="p-4">
                    <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-tighter ${getStatusColor(ride.status)}`}>
                      {ride.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination UI (Matches your image) */}
        <div className="flex justify-center items-center gap-2 py-8">
          <button 
            disabled={pagination.currentPage === 1}
            onClick={() => fetchAllRides(pagination.currentPage - 1)}
            className="px-4 py-2 border border-slate-200 rounded-lg text-sm font-bold text-slate-500 bg-white hover:bg-slate-50 disabled:opacity-50"
          >
            Previous
          </button>

          {[...Array(pagination.totalPages)].map((_, i) => {
            const pageNum = i + 1;
            // Only show 3 pages then dots if there are many pages
            if (pageNum <= 3 || pageNum === pagination.totalPages) {
              return (
                <button
                  key={pageNum}
                  onClick={() => fetchAllRides(pageNum)}
                  className={`w-10 h-10 rounded-lg text-sm font-bold transition-all ${
                    pagination.currentPage === pageNum 
                    ? "bg-[#6366F1] text-white shadow-lg shadow-indigo-200" 
                    : "border border-slate-200 text-slate-600 hover:bg-slate-100 bg-white"
                  }`}
                >
                  {pageNum}
                </button>
              );
            }
            if (pageNum === 4) return <span key="dots" className="px-2 text-slate-400">...</span>;
            return null;
          })}

          <button 
            disabled={pagination.currentPage === pagination.totalPages}
            onClick={() => fetchAllRides(pagination.currentPage + 1)}
            className="px-4 py-2 border border-slate-200 rounded-lg text-sm font-bold text-slate-500 bg-white hover:bg-slate-50 disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
};

export default AdminRides;