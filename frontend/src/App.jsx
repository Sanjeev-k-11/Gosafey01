import React, { useState, useEffect, useContext } from 'react';
import { Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import io from 'socket.io-client';
import toast, { Toaster } from 'react-hot-toast';
import { Bell, Zap } from 'lucide-react';

// Context & Assets
import { AppContext } from './context/AppContext';
import { VoiceAssistantProvider } from './context/VoiceAssistantContext';
import VoiceAssistantOverlay from './component/VoiceAssistantOverlay';
import VoiceAssistantSettings from './pages/setting/VoiceAssistantSettings';
import './index.css';

// Components
import Header from './component/Header';
import Sidebar from './component/Sidebar';

// Pages - Basic & Auth
import { Login } from './pages/Login';
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import DriverRegister from './pages/DriverRegister';

// Pages - Driver Specific
import DriverDashboard from './pages/DriverDashboard';
import DriverProfile from './pages/DriverProfile';
import DriverStats from './pages/DriverStats';
import DriverIncentivesMenu from './pages/DriverIncentivesMenu';
import DriverSettings from './pages/DriverSettings';
import DriverProfiles from './pages/DriverSettingFile/DriverProfiles';
import DriverVehicle from './pages/DriverSettingFile/DriverVehicle';
import DriverDocuments from './pages/DriverSettingFile/DriverDocuments';
import DriverPayoutSettings from './pages/DriverSettingFile/DriverPayoutSettings';
import DriverNotifications from './pages/DriverSettingFile/DriverNotifications';
import DriverSafety from './pages/setting/DriverSafety';

// Pages - Ride & Payment
import BookRide from './pages/BookRide';
import MyRides from './pages/MyRides';
import RideSummary from './pages/RideSummary';
import PaymentSummary from './pages/Payment/PaymentSummary';
import DriverWallet from './pages/Payment/DriverWallet';
import PayoutHistory from './pages/Payment/PayoutHistory';
import PayoutReceipt from './pages/Payment/PayoutReceipt';

// Pages - Settings & Safety
import Settings from './pages/Settings';
import SavedLocations from './pages/setting/SavedLocations';
import SafetyCenter from './pages/setting/SafetyCenter';
import NotificationSettings from './pages/setting/NotificationSettings';
import RidePreferences from './pages/setting/RidePreferences';
import SafetyUserView from './pages/setting/SafetyUserView';
import AppDetails from './pages/setting/AppDetails';
// Pages - Support & Help
import HelpCenter from './pages/setting/HelpCenter';
import ReportIssue from './pages/setting/ReportIssue';
import SupportHistory from './pages/setting/SupportHistory';
import RideComplaint from './pages/setting/RideComplaint';
import HelpAll from './pages/setting/helpall';
import SupportChat from './pages/setting/SupportChat';
import LostItem from './pages/setting/LostItem';
import DriverRouteManager from './pages/DriverRouteManager';
import UserRouteSearch from './pages/UserRouteSearch';
import Booktrip from './pages/booktrip';
import DriverManifest from './pages/DriverManifest';
import RideHistory from './pages/RideHistory';
import BookParcel from './pages/BookParcel';
import MobileNav from './component/footer';
import CancellationHelp from './pages/Help/CancellationHelp';
import Skycenter from './pages/Help/SafetyCenter';
import MobileNumberHelp from './pages/Help/MobileNumberHelp';
import ProfileUpdateHelp from './pages/Help/ProfileUpdateHelp';
import AccountDeletionHelp from './pages/Help/AccountDeletionHelp';
import DriverMyComplaints from './pages/DriverSettingFile/DriverIssueTerminal';
import DriverHelpSupport from './pages/DriverSettingFile/DriverHelpSupport';
import DriverSupportChat from './pages/DriverSettingFile/DriverSupportChat';
import TermsAndConditions from './pages/setting/TermsAndConditions';
import OffersPage from './pages/OffersPage';
import LoginAdOverlay from './pages/setting/LoginAdOverlay';
import DeleteAccount from './pages/DeleteAccount';
import UserWallet from './pages/Payment/UserWallet';
import RequestRefund from './pages/Payment/RequestRefund';
import RefundStatus from './pages/Payment/RefundStatus';
import RefundPolicy from './pages/setting/RefundPolicy';
import TermsAndConditionss from './pages/setting/TermsAndConditionss';
import ContactUs from './pages/setting/ContactUs';
import PrivacyPolicy from './pages/setting/PrivacyPolicy';
import { generateToken, messaging } from './firebase';
import { onMessage } from 'firebase/messaging';
import AgreementPage from './pages/setting/AgreementPage';
import Security from './pages/Security';
import DriverHistory from './pages/DriverHistory';
function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { userData, token, driverData, driverToken, authAxios } = useContext(AppContext);
  const [showAd, setShowAd] = useState(false);
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);

  // Android WebView Network & Back Button Bridge
  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);

    window.onAndroidDeepLink = (targetUrl) => {
      if (targetUrl && typeof targetUrl === 'string') {
        navigate(targetUrl);
      }
    };

    window.onAndroidBackPressed = () => {
      if (sidebarOpen) {
        setSidebarOpen(false);
        return true;
      }
      const rootPaths = ['/', '/login', '/dashboard', '/driver/dashboard'];
      if (!rootPaths.includes(location.pathname)) {
        navigate(-1);
        return true;
      }
      return false;
    };

    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, [location.pathname, navigate, sidebarOpen]);

  // Sync Native Android WebView FCM Token automatically when logged in
  useEffect(() => {
    const activeToken = token || driverToken;
    const activeAccount = userData || driverData;
    if (!activeToken || !activeAccount?._id) return;

    const syncAndroidToken = async () => {
      try {
        if (window.AndroidInterface && typeof window.AndroidInterface.getAndroidFCMToken === 'function') {
          const nativeToken = window.AndroidInterface.getAndroidFCMToken();
          if (nativeToken) {
            await authAxios.post('/user/update', { deviceToken: nativeToken });
          }
        }
      } catch (err) {
        console.warn("Android FCM sync skipped:", err?.message);
      }
    };
    syncAndroidToken();
  }, [token, driverToken, userData, driverData, authAxios]);

  const hideLayoutRoutes = ['/', '/login', '/driverR','/agreement'];
  const hideLayout = hideLayoutRoutes.includes(location.pathname);



  // useEffect(() => {
  //   // Read user preferences (Default to true if never set)
  //   const isRightClickDisabled = JSON.parse(localStorage.getItem('sec_rightClick') ?? 'true');
  //   const isInspectDisabled = JSON.parse(localStorage.getItem('sec_inspect') ?? 'true');
  //   const isZoomDisabled = JSON.parse(localStorage.getItem('sec_zoom') ?? 'true');

  //   const handleContextMenu = (e) => isRightClickDisabled && e.preventDefault();

  //   const handleKeyDown = (e) => {
  //     // Logic for Disabling Inspect (F12, Ctrl+Shift+I/J/C, Ctrl+U)
  //     if (isInspectDisabled) {
  //       if (e.keyCode === 123) e.preventDefault(); // F12
  //       if (e.ctrlKey && e.shiftKey && [73, 74, 67].includes(e.keyCode)) e.preventDefault(); // I, J, C
  //       if (e.ctrlKey && e.keyCode === 85) e.preventDefault(); // Ctrl+U
  //     }

  //     // Logic for Disabling Zoom (Ctrl + Plus, Minus, Zero)
  //     if (isZoomDisabled) {
  //       if (e.ctrlKey && [187, 189, 107, 109, 48].includes(e.keyCode)) e.preventDefault();
  //     }
  //   };

  //   const handleWheel = (e) => {
  //     if (isZoomDisabled && e.ctrlKey) e.preventDefault();
  //   };

  //   // Attach Listeners
  //   document.addEventListener('contextmenu', handleContextMenu);
  //   document.addEventListener('keydown', handleKeyDown);
  //   window.addEventListener('wheel', handleWheel, { passive: false });

  //   return () => {
  //     document.removeEventListener('contextmenu', handleContextMenu);
  //     document.removeEventListener('keydown', handleKeyDown);
  //     window.removeEventListener('wheel', handleWheel);
  //   };
  // }, []);

 // App.jsx ke andar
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

  // Foreground messages ke liye (with null-safe payload & cleanup)
  let unsubscribe = () => {};
  try {
    if (messaging) {
      unsubscribe = onMessage(messaging, (payload) => {
        const title = payload?.notification?.title || payload?.data?.title || "GoSafe Alert";
        const body = payload?.notification?.body || payload?.data?.body || "";
        toast.success(body ? `${title}: ${body}` : title);
      });
    }
  } catch (err) {
    console.warn("FCM foreground listener unavailable:", err);
  }

  return () => {
    if (typeof unsubscribe === 'function') unsubscribe();
  };
}, []);

  useEffect(() => {
    const setupPushNotifications = async () => {
      if (
        typeof window === 'undefined' ||
        !('serviceWorker' in navigator) ||
        !('PushManager' in window) ||
        !('Notification' in window)
      ) {
        return;
      }

      const activeAuthToken = token || driverToken;
      const activeAccount = userData || driverData;
      if (!activeAuthToken || !activeAccount) return;

      try {
        const registration = await navigator.serviceWorker.register('/sw.js');

        const permission = await Notification.requestPermission();
        if (permission !== 'granted') {
          return;
        }

        let subscription = await registration.pushManager.getSubscription();

        if (!subscription) {
          const publicVapidKey = import.meta.env.VITE_VAPID_PUBLIC_KEY;
          if (!publicVapidKey) return;

          subscription = await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(publicVapidKey)
          });
        }

        const subscribeEndpoint = driverToken && !token ? '/driver/subscribe' : '/safety/subscribe';
        await authAxios.post(subscribeEndpoint, { subscription });
      } catch (err) {
        console.error("Failed to setup Push:", err);
      }
    };

    setupPushNotifications();
  }, [token, userData, driverToken, driverData, authAxios]);

  function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }



  useEffect(() => {
    // 1️⃣ Session check (sirf ek baar)
    const hasSeenThisSession = sessionStorage.getItem('banner_shown_session');

    if (!hasSeenThisSession) {
      setShowAd(true);
    }
  }, []); // 👈 sirf app load par chale



  useEffect(() => {
    const activeToken = token || driverToken;
    const activeAccount = userData || driverData;
    if (!activeToken || !activeAccount?._id) return;

    const socket = io(import.meta.env.VITE_BACKEND_URL || 'http://localhost:4000', {
      auth: { token: activeToken }
    });

    // Join private room on initial connect & automatic reconnects
    const joinRoom = () => socket.emit('join_private', activeAccount._id);
    joinRoom();
    socket.on('connect', joinRoom);

    // Listener for Ride Status Updates
    socket.on('ride_status_update', (data) => {
      showTopNotification(
        "Trip Update",
        data.message || `Status changed to ${(data.status || "").toUpperCase()}`,
        <Zap className="text-amber-500" size={20} />
      );
    });

    // Listener for Generic Notifications
    socket.on('new_notification', (data) => {
      showTopNotification(
        data.title || "Message",
        data.message,
        <Bell className="text-indigo-400" size={20} />
      );
    });

    return () => {
      socket.off('connect', joinRoom);
      socket.off('ride_status_update');
      socket.off('new_notification');
      socket.disconnect();
    };
  }, [token, userData, driverToken, driverData]);

  // Premium Top Message UI
  const showTopNotification = (title, message, icon) => {
    toast.custom((t) => (
      <div className={`${t.visible ? 'animate-enter' : 'animate-leave'} 
        max-w-md w-full bg-slate-900 shadow-[0_30px_60px_rgba(0,0,0,0.4)] 
        rounded-[2.5rem] pointer-events-auto flex ring-1 ring-white/10 p-5 mt-4 border border-white/5`}>
        <div className="flex-1 w-0">
          <div className="flex items-center gap-5">
            <div className="p-3.5 bg-white/5 rounded-2xl shadow-inner">
              {icon}
            </div>
            <div className="flex-1">
              <p className="text-[10px] font-black text-amber-500 uppercase tracking-[0.4em]">
                {title}
              </p>
              <p className="mt-1 text-[13px] font-bold text-white italic leading-tight">
                {message}
              </p>
            </div>
          </div>
        </div>
        <div className="flex ml-4 border-l border-white/10 pl-4">
          <button
            onClick={() => toast.dismiss(t.id)}
            className="text-[9px] font-black text-slate-500 hover:text-white uppercase tracking-widest transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    ), { position: 'top-center', duration: 6000 });
  };

  const handleAdComplete = () => {
    // 3. Flag Set: Ab is session me dobara nahi dikhega
    sessionStorage.setItem('banner_shown_session', 'true');
    setShowAd(false);
  };
  return (
    <VoiceAssistantProvider>
    <div className="min-h-screen bg-[#FAFAFB] dark:bg-gray-900 transition-colors duration-300">
      <VoiceAssistantOverlay />
      {!isOnline && (
        <div className="fixed top-0 left-0 right-0 z-[9999] bg-rose-600 text-white text-center py-1.5 text-xs font-bold uppercase tracking-widest shadow-md">
          No Internet Connection — Reconnecting...
        </div>
      )}
      {/* Required for Global Notifications */}

      <Toaster position="top-center" gutter={12} containerStyle={{ top: window.innerWidth < 768 ? '80px' : '100px', }} toastOptions={{ duration: 6000, }} />

      {showAd && <LoginAdOverlay onComplete={handleAdComplete} />}


      {!hideLayout && (
        <>
          <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
        </>
      )}


      {!hideLayout && sidebarOpen && (
        <Sidebar closeSidebar={() => setSidebarOpen(false)} />
      )}

      <main className={`transition-all duration-300 pb-15 ${!hideLayout ? 'pt-20' : ''} ${sidebarOpen && !hideLayout ? 'lg:ml-[260px]' : 'ml-0'}`}>
        <Routes>
          {/* Auth & Dashboard */}
          <Route path="/" element={<Login />} />
          <Route path="/login" element={<Login />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/driverR" element={<DriverRegister />} />

          {/* User Specific */}
          <Route path="/bookride" element={<BookRide />} />
          <Route path="/myridehist" element={<MyRides />} />
          <Route path="/ride-summary" element={<RideSummary />} />

          {/* Settings & Privacy */}
          <Route path='/setting5' element={<Settings />} />
          <Route path='/setting5/location' element={<SavedLocations />} />
          <Route path='/setting5/safty' element={<SafetyCenter />} />
          <Route path='/setting5/safety' element={<SafetyCenter />} />
          <Route path='/setting5/notification' element={<NotificationSettings />} />
          <Route path='/setting5/Preferences' element={<RidePreferences />} />
          <Route path='/setting5/voice' element={<VoiceAssistantSettings />} />
          <Route path='/privicy' element={<SafetyUserView />} />
          <Route path='/details' element={<AppDetails />} />

          {/* Support & Help */}
          <Route path='/helpcenters' element={<HelpCenter />} />
          <Route path='/Report' element={<ReportIssue />} />
          <Route path='/support' element={<SupportHistory />} />
          <Route path='/complaint' element={<RideComplaint />} />
          <Route path='/help' element={<HelpAll />} />
          <Route path='/support/lost-item' element={<LostItem />} />
          <Route path='/support/chat' element={<SupportChat />} />

          {/* Driver Specific */}
          <Route path="/driver/dashboard" element={<DriverDashboard />} />
          <Route path="/profile/driver" element={<DriverProfile />} />
          <Route path='/myhistory' element={<DriverStats />} />
          <Route path='/driverIncentive' element={<DriverIncentivesMenu />} />
          <Route path='/Setting' element={<DriverSettings />} />

          {/* Driver Settings Folder */}
          <Route path='/driver/profiles' element={<DriverProfiles />} />
          <Route path='/driver/vehicle' element={<DriverVehicle />} />
          <Route path='/driver/documents' element={<DriverDocuments />} />
          <Route path='/driver/payouts' element={<DriverPayoutSettings />} />
          <Route path='/payout-settings' element={<DriverPayoutSettings />} />
          <Route path='/driver/notifications' element={<DriverNotifications />} />
          <Route path='/driver/safety' element={<DriverSafety />} />

          {/* Payments & Payouts */}
          <Route path="/payment-summary" element={<PaymentSummary />} />
          <Route path="/driver/wallet" element={<DriverWallet />} />
          <Route path='/payout-history' element={<PayoutHistory />} />
          <Route path='/driver/payout-receipt/:id' element={<PayoutReceipt />} />
          <Route path='/driverRide' element={<DriverRouteManager />} />
          <Route path='/ridetrip' element={<UserRouteSearch />} />
          <Route path='/book-trip' element={<Booktrip />} />
          <Route path='/DriverBooked' element={<DriverManifest />} />
          <Route path='/driver-ride-history' element={<RideHistory />} />
          <Route path='/parcel/page' element={<BookParcel />} />
          <Route path='/cancel/help' element={<CancellationHelp />} />
          <Route path='/help/safety' element={<Skycenter />} />
          <Route path='/help/change-number' element={<MobileNumberHelp />} />
          <Route path='/help/profile-update' element={<ProfileUpdateHelp />} />
          <Route path='/help/delete-account' element={<AccountDeletionHelp />} />
          <Route path='/driver/complaints' element={<DriverMyComplaints />} />
          <Route path='/driver/support' element={<DriverHelpSupport />} />
          <Route path='/driver/chat' element={<DriverSupportChat />} />
          <Route path="/terms" element={<TermsAndConditions />} />
          <Route path="/offers" element={<OffersPage />} />
          <Route path="/delete" element={<DeleteAccount />} />
          <Route path="/wallet" element={<UserWallet />} />
          <Route path="/rewallet" element={<RequestRefund />} />
          <Route path="/statusrewallet" element={<RefundStatus />} />
          <Route path="/refund-policy" element={<RefundPolicy />} />
          <Route path="/privacy-policy" element={<PrivacyPolicy />} />
          <Route path="/terms-and-conditions" element={<TermsAndConditionss />} />
          <Route path="/contact-us" element={<ContactUs />} />
          <Route path="/agreement" element={<AgreementPage />} />
          <Route path="/driver/security" element={<Security />} />
          <Route path="/driver/voice" element={<VoiceAssistantSettings />} />
          <Route path="/driver-history" element={<DriverHistory />} />

 

        </Routes>
      </main>
      <MobileNav />
    </div>
    </VoiceAssistantProvider>
  );
}

export default App;
