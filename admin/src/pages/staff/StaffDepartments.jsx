import React, { useEffect, useState, useContext } from "react";
import { AppContext } from "../../context/AppContext";
import { useNavigate } from "react-router-dom";
import {
    Users, UserCheck, UserX, Briefcase, Landmark,
    TrendingUp, Activity, ChevronRight, RefreshCw, DollarSign
} from "lucide-react";
import { motion } from "framer-motion";

const StaffDepartments = () => {
    const { authAxios } = useContext(AppContext);
    const navigate = useNavigate();
    const [stats, setStats] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => { fetchStats(); }, []);

    const fetchStats = async () => {
        try {
            setLoading(true);
            const res = await authAxios.get("/staffro/deptstats");
            if (res.data.success) setStats(res.data.data);
        } catch (err) {
            console.error("Stats Sync Failed");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 pt-32 pb-10 px-6">
            <div className="max-w-[1600px] mx-auto">

                {/* --- HEADER --- */}
                <div className="flex flex-col md:flex-row justify-between items-end mb-12 gap-6">
                    <div className="space-y-2">
                        <div className="flex items-center gap-2">
                            <span className="w-3 h-3 bg-blue-600 rounded-full animate-pulse"></span>
                            <p className="text-[10px] font-black uppercase tracking-[0.4em] text-slate-400">Unit Analytics / Real-time</p>
                        </div>
                        <h1 className="text-6xl font-black text-slate-900 tracking-tighter uppercase italic leading-none">
                            Department <span className="text-blue-600">Nodes</span>
                        </h1>
                    </div>
                    <div className="bg-white px-8 py-4 rounded-3xl border border-slate-100 shadow-sm">
                        <p className="text-[10px] font-black uppercase text-slate-400">Organization Health</p>
                        <p className="text-2xl font-black text-green-600">OPTIMAL</p>
                    </div>
                </div>

                {loading ? (
                    <div className="h-96 flex flex-col items-center justify-center">
                        <RefreshCw size={50} className="animate-spin text-blue-500 mb-6" />
                        <p className="text-slate-400 font-black uppercase tracking-widest text-xs">Aggregating Unit Data...</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
                        {stats.map((dept) => (
                            <DepartmentCard
                                key={dept._id}
                                dept={dept}
                                onClick={() => navigate(`/staffvalue?department=${dept._id}`)}
                            />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

/* --- ENHANCED DEPARTMENT CARD --- */
const DepartmentCard = ({ dept, onClick }) => {
    // Calculate a "Health Score" (0-100) based on active vs total
    const healthScore = Math.round((dept.activeStaff / dept.totalStaff) * 100);

    return (
        <motion.div
            whileHover={{ y: -10 }}
            onClick={onClick}
            className="bg-white p-10 rounded-[4rem] border border-slate-100 shadow-sm hover:shadow-2xl hover:border-blue-100 transition-all cursor-pointer group relative overflow-hidden"
        >
            {/* Background Icon Watermark */}
            <Landmark className="absolute -right-10 -bottom-10 w-64 h-64 text-slate-50 group-hover:text-blue-50 transition-colors" />

            <div className="relative z-10">
                <div className="flex justify-between items-start mb-10">
                    <div>
                        <h2 className="text-4xl font-black text-slate-900 uppercase tracking-tighter italic leading-none group-hover:text-blue-600 transition-colors">
                            {dept._id || "UNASSIGNED"}
                        </h2>
                        <p className="text-blue-600 text-[10px] font-black uppercase tracking-[0.3em] mt-2">Unit Operational HUD</p>
                    </div>
                    <div className={`px-4 py-2 rounded-2xl font-black text-[10px] uppercase tracking-widest ${healthScore > 80 ? 'bg-green-50 text-green-600' : 'bg-amber-50 text-amber-600'}`}>
                        Health: {healthScore}%
                    </div>
                </div>

                {/* STATS GRID */}
                <div className="grid grid-cols-2 gap-6 mb-10">
                    <MiniStat icon={<Users size={16} />} label="Total Staff" value={dept.totalStaff} color="text-slate-900" />
                    <MiniStat icon={<UserCheck size={16} />} label="Active" value={dept.activeStaff} color="text-green-600" />
                    <MiniStat icon={<Briefcase size={16} />} label="Managers" value={dept.managerCount} color="text-blue-600" />
                    <MiniStat icon={<UserX size={16} />} label="Suspended" value={dept.suspendedStaff} color="text-red-500" />
                </div>

                {/* ADVANCED ANALYTICS SECTION */}
                <div className="space-y-4 pt-8 border-t border-slate-50">
                    <div className="flex justify-between items-center">
                        <div className="flex items-center gap-2">
                            <TrendingUp size={14} className="text-slate-400" />
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Efficiency</span>
                        </div>
                        <span className="text-sm font-black text-slate-900">{Math.round(dept.avgPerformance)} / 5</span>
                    </div>

                    <div className="flex justify-between items-center">
                        <div className="flex items-center gap-2">
                            <Activity size={14} className="text-slate-400" />
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Attendance</span>
                        </div>
                        <span className="text-sm font-black text-slate-900">{Math.round(dept.avgAttendance)}%</span>
                    </div>

                    <div className="flex justify-between items-center">
                        <div className="flex items-center gap-2">
                            <DollarSign size={14} className="text-slate-400" />
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Expenditure</span>
                        </div>
                        <span className="text-sm font-black text-blue-600">
                            ₹ {dept.totalSalary ? dept.totalSalary.toLocaleString() : "0"}
                        </span>
                    </div>
                </div>

                <div className="mt-8 flex justify-end">
                    <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-all">
                        <ChevronRight size={20} />
                    </div>
                </div>
            </div>
        </motion.div>
    );
};

const MiniStat = ({ icon, label, value, color }) => (
    <div className="bg-slate-50 p-4 rounded-3xl">
        <div className="flex items-center gap-2 mb-1 text-slate-400">
            {icon}
            <span className="text-[8px] font-black uppercase tracking-widest">{label}</span>
        </div>
        <p className={`text-xl font-black ${color}`}>{value}</p>
    </div>
);

export default StaffDepartments;