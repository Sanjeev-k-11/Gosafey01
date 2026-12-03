import React, { useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { NavLink } from 'react-router-dom';
import {
  Users, Car, Settings, LogOut, MessageSquare, User,
  ShieldCheck, History, LayoutDashboard, Wallet,
  CreditCard, AlertCircle, BadgePercent, Landmark,
  Globe, Lock, FileText, Activity, Megaphone, FileSpreadsheet,
  ShieldAlert, BarChart3, Headphones, ReceiptIndianRupee, MessageCircle,
  UserPlus,Briefcase,Calendar
} from 'lucide-react';
import { AppContext } from '../context/AppContext';

const Sidebar = ({ closeSidebar }) => {
  const { logoutAdmin, logoutStaff, staffToken } = useContext(AppContext);
  const handleSignOut = () => {
    if (staffToken) logoutStaff();
    else logoutAdmin();
  };

  const menuGroups = [
    {
      group: "Operational Insights",
      items: [
        { icon: <LayoutDashboard size={18} />, label: "Admin Dashboard", path: "/dashboard" },
        { icon: <BarChart3 size={18} />, label: "Ride Analytics", path: "/Dashboard/ride" },
        { icon: <History size={18} />, label: "Ride History", path: "/admin/ride" },
        { icon: <Activity size={18} />, label: "Payment Summary", path: "/summary" },
        { icon: <FileSpreadsheet size={18} />, label: "Reports Export", path: "/Excel-download" },
        { icon: <User size={18} />, label: "All Details", path: "/all/details" },
      ]
    },
    {
      group: "Fleet & Captains",
      items: [
        { icon: <ShieldCheck size={18} />, label: "Verify Drivers", path: "/verifyDriver" },
        { icon: <Car size={18} />, label: "Captain Registry", path: "/AllDriver" },
        { icon: <CreditCard size={18} />, label: "Captain Cards", path: "/Driver/Card" },
        { icon: <BadgePercent size={18} />, label: "Incentive Plans", path: "/AdminIncentive" },
        { icon: <ShieldCheck size={18} />, label: "Safety Protocols", path: "/driver/safety" },
      ]
    },
    {
      group: "Financial Terminal",
      items: [
        { icon: <Landmark size={18} />, label: "Razorpay Intelligence", path: "/your/secret" },
        { icon: <ReceiptIndianRupee size={18} />, label: "Financial Ledger", path: "/IncoExpen" },
        { icon: <Wallet size={18} />, label: "Captain Payouts", path: "/DriverPayout" },
        { icon: <CreditCard size={18} />, label: "Salary Payouts", path: "/Salary" },
        { icon: <CreditCard size={18} />, label: "Refund Management", path: "/Refund" },
        { icon: <BadgePercent size={18} />, label: "Pricing Matrix", path: "/priceadd" },
        { icon: <Wallet size={18} />, label: "Bus Commission", path: "/Bus/Com" },
        { icon: <CreditCard size={18} />, label: "Payment", path: "/AdminPayment" },
        { icon: <CreditCard size={18} />, label: "UserWallet Payout", path: "/UserWallet" },
        { icon: <CreditCard size={18} />, label: "Payment Adjust", path: "/payment-adjust" },
        { icon: <MessageCircle size={18} />, label: "Fast2sms Wallet", path: "/fast2smsdetals" },

      ]
    },
    {
      group: "Staff Administration",
      items: [
        { icon: <Users size={18} />, label: "Staff Registry", path: "/staffvalue" },
        { icon: <UserPlus size={18} />, label: "Add Staff", path: "/staffadds" },
        { icon: <Briefcase size={18} />, label: "Departments", path: "/staff/departments" },
        { icon: <Calendar size={18} />, label: "Attendance Logs", path: "/staff/attendance" },
        { icon: <BarChart3 size={18} />, label: "Performance Metrics", path: "/staff/performance" },
        { icon: <Landmark size={18} />, label: "Payroll Management", path: "/staff/payroll" },
        { icon: <ShieldCheck size={18} />, label: "Access Control", path: "/staff/security" },
        { icon: <FileText size={18} />, label: "Staff Reports", path: "/staff/reports" }
      ]
    },
    {
      group: "Support & CRM",
      items: [
        { icon: <Users size={18} />, label: "User Management", path: "/UserManag" },
        { icon: <MessageSquare size={18} />, label: "User Live Chat", path: "/adminChat" },
        { icon: <MessageSquare size={18} />, label: "Captain Live Chat", path: "/driver/chat" },
        { icon: <Headphones size={18} />, label: "Support History", path: "/admin/support" },
        { icon: <BadgePercent size={18} />, label: "Campaign Offers", path: "/manage-offers" },
        { icon: <MessageSquare size={18} />, label: "Driver ChatHistory", path: "/driverchat/history" },
        { icon: <FileText size={18} />, label: "Reports", path: "/admin/report" },

      ]
    },
    {
      group: "Security & Fraud",
      items: [
        { icon: <AlertCircle size={18} />, label: "Emergency (SOS)", path: "/Emergency" },
        { icon: <ShieldAlert size={18} />, label: "Fraud Detection (User)", path: "/fraud" },
        { icon: <ShieldAlert size={18} />, label: "Fraud Detection (Driver)", path: "/Drifraud" },
      ]
    },
    {
      group: "System Control",
      items: [
        { icon: <Megaphone size={18} />, label: "Ad Management", path: "/Ads" },
        { icon: <Megaphone size={18} />, label: "Add palace", path: "/famouspalaces" },
        { icon: <Globe size={18} />, label: "Language", path: "/Language" },
        { icon: <Globe size={18} />, label: "Website Settings", path: "/Website" },
        { icon: <User size={18} />, label: "Admin Profile", path: "/admin-profile" },
        { icon: <Lock size={18} />, label: "Legal & Privacy", path: "/App-Privicy" },
        { icon: <Settings size={18} />, label: "System Details", path: "/details" },
      ]
    }
  ];

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={closeSidebar}
        className="fixed inset-0 bg-slate-900/10 backdrop-blur-sm z-40 lg:z-40"
      />

      <motion.aside
        initial={{ x: -300 }}
        animate={{ x: 0 }}
        exit={{ x: -300 }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="fixed top-0 left-0 w-[280px] h-screen z-50
                   bg-white/80 backdrop-blur-2xl border-r border-white/40 
                   p-6 flex flex-col shadow-[20px_0_40px_rgba(0,0,0,0.05)]"
      >
        <div className="mb-8 mt-2 px-2">
          <h1 className="text-2xl font-black italic text-emerald-600 tracking-tighter uppercase">
            Rapido <span className="text-slate-900 not-italic">Core</span>
          </h1>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Admin Terminal</p>
        </div>

        <nav className="flex-1 space-y-6 overflow-y-auto no-scrollbar pr-2">
          {menuGroups.map((group, gIdx) => (
            <div key={gIdx} className="space-y-1">
              <p className="px-4 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-600/60 mb-2">
                {group.group}
              </p>
              {group.items.map((item, idx) => (
                <NavLink
                  key={idx}
                  to={item.path}
                  onClick={() => window.innerWidth < 1024 && closeSidebar()}
                  className={({ isActive }) =>
                    `flex items-center gap-4 p-3 rounded-2xl transition-all duration-300 group
                     ${isActive
                      ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-200'
                      : 'text-slate-500 hover:bg-emerald-50 hover:text-emerald-600'}`
                  }
                >
                  <span className="shrink-0">{item.icon}</span>
                  <span className="text-sm font-bold tracking-tight">{item.label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="pt-6 mt-4 border-t border-slate-100">
          <button
            onClick={handleSignOut}
            className="flex items-center gap-4 p-4 text-red-500 hover:bg-red-50 rounded-2xl w-full transition-all group"
          >
            <div className="p-2 rounded-xl group-hover:bg-red-500 group-hover:text-white transition-colors">
              <LogOut size={20} />
            </div>
            <span className="text-sm font-black uppercase tracking-widest">Sign Out</span>
          </button>
        </div>
      </motion.aside>
    </>
  );
};

export default Sidebar;