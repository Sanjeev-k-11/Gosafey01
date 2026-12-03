import { Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { useState, useContext, useEffect } from 'react';
import { AnimatePresence } from 'framer-motion';
import { AppContext } from './context/AppContext';
import toast, { Toaster } from 'react-hot-toast';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { generateToken, messaging } from './firebase';
import { onMessage } from 'firebase/messaging';

// Components
import Header from './component/Header';
import Sidebar from './component/Sidebar';
import Footer from './component/footer';

// Pages
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/Admindashboard';
import UserManagement from './pages/UserManagement';
import AdminDriverVerify from './pages/AdminDriverVerify';
import AdminPricing from './pages/AdminPricing';
import AdminChatPanel from './pages/AdminChatPanel';
import AdminHistoryPanel from './pages/AdminHistoryPanel';
import AdminSupportPanel from './pages/AdminSupportPanel';
import AdminRides from './pages/AdminRides';
import AdminDashboardRide from './pages/AdminDashboardRide';
import DriverManagement from './pages/DriverManagement';
import AdminIncentives from './pages/AdminIncentives';
import AdminPanicMonitor from './pages/AdminPanicMonitor';
import AdminPaymentLogs from './pages/AdminPaymentLogs';
import AdminPayouts from './pages/AdminPayouts';
import AdminSettlement from './pages/AdminSettlement';
import AdminPayoutHistory from './pages/AdminPayoutHistory';
import PayoutReceipt from './pages/PayoutReceipt';
import AdminSafetyCenter from './pages/AdminSafetyCenter';
import LanguageSettings from './pages/LanguageSettings';
import AdminAppDetails from './pages/AdminAppDetails';
import PrivacyApp from './pages/PrivacyApp';
import AdminFleetOverview from './pages/AdminFleetOverview';
import AdminAnalytics from './pages/AdminAnalytics';
import AdminMasterFleet from './pages/AdminMasterFleet';
import AdminPayoutManagement from './pages/AdminPayoutManagement';
import DriverFullProfile from './pages/DriverFullProfile';
import AdminAdmitCardCenter from './pages/DriverAdmitCardGenerator';
import AdminDriverChatPanel from './pages/AdminDriverChatPanel';
import AdminDriverChathisory from './pages/AdminDriverChathisory';
import ManageOffers from './pages/ManageOffers';
 import BannerManager from './pages/BannerManager';
import FraudManagement from './pages/FraudManagement';
import BlockedManagement from './pages/BlockedManagement';
import ExternalLinksManager from './pages/ExternalLinksManager';
import AdminWalletMonitor from './pages/AdminWalletMonitor';
import AdminRefundManager from './pages/AdminRefundManager';
import AdminRefundHistory from './pages/AdminRefundHistory';
import AdminFinancialDashboard from './pages/AdminFinancialDashboard';
import ManageDestinations from './pages/ManageDestinations';
import DriverAgreement from './pages/DriverAgreement';
import AgreementPage from './pages/AgreementPage';
import AdminProfile from './pages/AdminProfile';
import DataExportCenter from './pages/DataExportCenter';
import LedgerManagement from './pages/LedgerManagement';
import AdminFinancials from './pages/AdminFinancials';
import RazorpayDashboard from './pages/RazorpayDashboard';
import MasterAudit from './pages/MasterAudit';
import WalletAdjustment from './pages/WalletAdjustment';
import SystemHealth from './pages/SystemHealth';
import StaffManagement from './pages/staff/StaffManagement';
import AddStaff from './pages/staff/AddStaff';
import EditStaffNode from './pages/staff/EditStaffNode';
import StaffDepartments from './pages/staff/StaffDepartments';
import StaffAttendance from './pages/staff/StaffAttendance';
import StaffPerformance from './pages/staff/StaffPerformance';
import StaffPayroll from './pages/staff/StaffPayroll';
import StaffSecurity from './pages/staff/StaffSecurity';
import StaffReports from './pages/staff/StaffReports';
    
function App() {
  const location = useLocation();
  const { adminToken, staffToken } = useContext(AppContext);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const isAuthenticated = Boolean(adminToken || staffToken);

  const isLoginPage = location.pathname === '/';
useEffect(() => {
  const registerFCM = async () => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator && 'Notification' in window) {
      try {
        await navigator.serviceWorker.register('/firebase-messaging-sw.js');
        await generateToken();
      } catch (err) {
        console.error('SW Registration failed', err);
      }
    }
  };

  registerFCM();

  let unsubscribe = () => {};
  try {
    if (messaging) {
      unsubscribe = onMessage(messaging, (payload) => {
        const title = payload?.notification?.title || payload?.data?.title || 'Notification';
        const body = payload?.notification?.body || payload?.data?.body || '';
        toast.success(body ? `${title}: ${body}` : title);
      });
    }
  } catch (err) {
    console.warn('FCM foreground listener unavailable:', err);
  }

  return () => {
    if (typeof unsubscribe === 'function') unsubscribe();
  };
}, []);
  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <Toaster position="top-right" />
      <ToastContainer position="top-right" autoClose={4000} />
      {!isLoginPage && (
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
      )}

<div className="flex min-h-screen bg-[#050505] overflow-x-hidden">
        {/* SIDEBAR RENDER LOGIC */}
        <AnimatePresence>
          {sidebarOpen && !isLoginPage && (
            <Sidebar closeSidebar={() => setSidebarOpen(false)} />
          )}
        </AnimatePresence>

        {/* MAIN CONTENT: Sidebar ke liye margin adjust kiya gaya hai */}
        <main className={`flex-1 min-h-screen transition-all duration-300 pt-20 
          ${sidebarOpen && !isLoginPage ? 'lg:pl-[260px]' : 'pl-0'}`}>
          <Routes>
            <Route path="/" element={!isAuthenticated ? <AdminLogin /> : <Navigate to={adminToken ? "/dashboard" : "/staff/dashboard"} replace />} />
            {!isAuthenticated ? (
              <Route path="*" element={<Navigate to="/" replace />} />
            ) : (
              <>
            
            {/* Syncing paths with Sidebar */}
            <Route path='/dashboard' element={<AdminDashboard />} />
            <Route path='/UserManag' element={<UserManagement />} />
            <Route path='/verifyDriver' element={<AdminDriverVerify />} />
            <Route path='/priceadd' element={<AdminPricing />} />
            <Route path='/adminChat' element={<AdminChatPanel />} />
            <Route path='/admin/support' element={<AdminHistoryPanel />} />
            <Route path='/admin/report' element={<AdminSupportPanel />} />
            <Route path='/admin/ride' element={<AdminRides/>}/>
            <Route path='/Dashboard/ride' element={<AdminDashboardRide/>}/>
            <Route path='/AllDriver' element={<DriverManagement/>}/>
            <Route path='/AdminIncentive' element={<AdminIncentives/>}/>
            <Route path='/Emergency' element={<AdminPanicMonitor/>}/>
            <Route path='/AdminPayment' element={<AdminPaymentLogs/>}/>
            <Route path='/DriverPayout' element={<AdminPayouts/>}/>
            <Route path='/Salary' element={<AdminSettlement/>}/>
            <Route path='/Salary/History' element={<AdminPayoutHistory/>}/>
            <Route path="/driver/payout-receipt/:id" element={<PayoutReceipt />} />
            <Route path="/driver/safety" element={<AdminSafetyCenter />} />
            <Route path="/Language" element={<LanguageSettings />} />
            <Route path='/details' element={<AdminAppDetails/>}/>
            <Route path='/App-Privicy' element={<PrivacyApp/>}/>
            <Route path='/ridebus' element={<AdminFleetOverview/>}/>
            <Route path='/busride' element={<AdminAnalytics/>}/>
            <Route path='/Bus/Com' element={<AdminMasterFleet/>}/>
            <Route path='/Rezopay/Verify' element={<AdminPayoutManagement/>}/>
            <Route path="/driver-profile/:id" element={<DriverFullProfile />} />
            <Route path="/Driver/Card" element={<AdminAdmitCardCenter />} />
            <Route path="/driver/chat" element={<AdminDriverChatPanel />} />
            <Route path="/driverchat/history" element={<AdminDriverChathisory />} />
            <Route path="/manage-offers" element={<ManageOffers />} />
            <Route path='/Ads' element={<BannerManager/>}/>
            <Route path='/fraud' element={<FraudManagement/>}/>
            <Route path='/Drifraud' element={<BlockedManagement/>}/>
            <Route path='/Website' element={<ExternalLinksManager/>}/>
            <Route path='/UserWallet' element={<AdminWalletMonitor/>}/>
            <Route path='/refund' element={<AdminRefundManager/>}/>
            <Route path='/history/a/refund' element={<AdminRefundHistory/>}/>
            <Route path='/summary' element={<AdminFinancialDashboard/>}/>
            <Route path='/famouspalaces' element={<ManageDestinations/>}/>
            <Route path='/driver/agreement' element={<DriverAgreement/>}/>
            <Route path="/agreement" element={<AgreementPage />} />
            <Route path="/admin-profile" element={<AdminProfile />} />
            <Route path="/Excel-download" element={<DataExportCenter />} />
            <Route path="/IncoExpen" element={<LedgerManagement />} />
            <Route path='/paymentsumm' element={<AdminFinancials/>}/>
            <Route path='/your/secret' element={<RazorpayDashboard/>}/>
            <Route path='/all/details' element={<MasterAudit/>}/>
            <Route path='/payment-adjust' element={<WalletAdjustment/>}/>
            <Route path='/fast2smsdetals' element={<SystemHealth/>}/>
            <Route path='/staffvalue' element={<StaffManagement/>}/>
            <Route path='/staffadds' element={<AddStaff/>}/>
            <Route path='/staff/edit/:id' element={<EditStaffNode/>}/>
            <Route path='/staff/departments' element={<StaffDepartments/>}/>
            <Route path='/staff/attendance' element={<StaffAttendance/>}/>
            <Route path='/staff/performance' element={<StaffPerformance/>}/>
            <Route path='/staff/payroll' element={<StaffPayroll/>}/>
            <Route path='/staff/security' element={<StaffSecurity/>}/>
            <Route path='/staff/reports' element={<StaffReports/>}/>
            <Route path='/staff/dashboard' element={<StaffManagement/>}/>
            <Route path="*" element={<Navigate to={adminToken ? "/dashboard" : "/staff/dashboard"} replace />} />
              </>
            )}
           </Routes>
        </main>
      </div>
      {isLoginPage && <Footer />}
    </div>
  );
}
export default App;