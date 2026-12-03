import React, { useState, useEffect, useContext } from 'react';
import { AppContext } from '../../context/AppContext';
import { 
  Bell, ChevronLeft, Loader2, Navigation, 
  Gift, Wallet, Zap, ShieldCheck, MapPin, Mic 
} from 'lucide-react';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import { requestAndroidPermission, openAndroidAppSettings } from '../../utils/androidPermissions';

const NotificationSettings = () => {
  const { authAxios, isAuthLoading } = useContext(AppContext);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  
  const [settings, setSettings] = useState({
    rideUpdates: false,
    driverArrival: false,
    walletAlerts: false,
    promotions: false
  });

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await authAxios.get('/safety/settingval');
        if (res.data.success && res.data.settings?.notificationSettings) {
          setSettings(res.data.settings.notificationSettings);
        }
      } catch (err) {
        console.error("Fetch error:", err);
      } finally {
        setLoading(false);
        setLoaded(true);
      }
    };

    if (!isAuthLoading && !loaded) fetchSettings();
  }, [isAuthLoading, loaded, authAxios]);

  const toggleSetting = async (field) => {
    const newValue = !settings[field];
    const updatedPayload = { ...settings, [field]: newValue };

    if (newValue) {
      requestAndroidPermission("notifications");
      if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "default") {
        Notification.requestPermission().catch(() => {});
      }
    }

    const previousSettings = { ...settings };
    setSettings(updatedPayload);

    try {
      const res = await authAxios.patch('/safety/settingval', updatedPayload);
      if (res.data.success && res.data.settings?.notificationSettings) {
        setSettings(res.data.settings.notificationSettings);
        toast.success(`${field.replace(/([A-Z])/g, ' $1')} updated`, {
          style: { borderRadius: '10px', background: '#333', color: '#fff' }
        });
      }
    } catch (err) {
      setSettings(previousSettings);
      toast.error("Connection failed");
    }
  };

  if (loading || isAuthLoading) return (
    <div className="h-screen flex items-center justify-center bg-white">
      <Loader2 className="animate-spin text-amber-500" size={32} />
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-10 mt-5">
      {/* Sticky Header */}
      <header className="sticky top-0 z-10 bg-[#F8FAFC]/80 backdrop-blur-md p-6 flex items-center gap-4">
        <motion.button 
          whileTap={{ scale: 0.9 }}
          onClick={() => window.history.back()} 
          className="p-3 bg-white rounded-2xl shadow-sm border border-slate-100"
        >
          <ChevronLeft size={22} className="text-slate-700" />
        </motion.button>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Settings</h1>
      </header>

      <div className="max-w-md mx-auto px-6 space-y-8">
        
        {/* Profile/Status Card (Optional Visual Polish) */}
        <div className="bg-amber-500 rounded-[2rem] p-6 text-white shadow-lg shadow-amber-200 flex items-center justify-between overflow-hidden relative">
            <div className="relative z-10">
                <h2 className="text-lg font-bold">Preferences</h2>
                <p className="text-amber-100 text-sm">Manage how we contact you</p>
            </div>
            <Zap className="absolute -right-4 -bottom-4 text-white/20" size={100} />
        </div>

        {/* Settings Container */}
        <div className="space-y-4">
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-2">App Notifications</p>
          
          <div className="bg-white rounded-[2.5rem] border border-slate-100 overflow-hidden shadow-2xl shadow-slate-200/50">
            <ModernNotifyRow 
              icon={Navigation} 
              label="Ride Updates" 
              description="Live tracking & trip status"
              color="blue" 
              enabled={settings.rideUpdates} 
              onToggle={() => toggleSetting('rideUpdates')} 
            />
            <ModernNotifyRow 
              icon={Bell} 
              label="Driver Arrival" 
              description="Alerts when driver is at pickup"
              color="amber" 
              enabled={settings.driverArrival} 
              onToggle={() => toggleSetting('driverArrival')} 
            />
            <ModernNotifyRow 
              icon={Wallet} 
              label="Payment Alerts" 
              description="Transaction status & bills"
              color="emerald" 
              enabled={settings.walletAlerts} 
              onToggle={() => toggleSetting('walletAlerts')} 
            />
            <ModernNotifyRow 
              icon={Gift} 
              label="Promotions" 
              description="Exclusive offers & discounts"
              color="purple" 
              enabled={settings.promotions} 
              onToggle={() => toggleSetting('promotions')} 
            />
          </div>
        </div>

        {/* Device Permissions (Android WebView + Browser Sync) */}
        <div className="space-y-4">
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-2">Device Permissions</p>
          <div className="bg-white rounded-[2.5rem] border border-slate-100 overflow-hidden shadow-2xl shadow-slate-200/50 p-4 space-y-3">
            <div className="flex items-center justify-between p-2">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-2xl bg-blue-50 text-blue-600"><MapPin size={20} /></div>
                <div>
                  <p className="text-sm font-bold text-slate-800">Location Access</p>
                  <p className="text-[11px] text-slate-400">Required for rides &amp; live GPS</p>
                </div>
              </div>
              <button
                onClick={() => {
                  const handled = requestAndroidPermission("location");
                  if (!handled && navigator.geolocation) {
                    navigator.geolocation.getCurrentPosition(
                      () => toast.success("Location permission active"),
                      () => toast.error("Enable Location in device settings")
                    );
                  }
                }}
                className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold"
              >
                Allow / Manage
              </button>
            </div>
            <div className="flex items-center justify-between p-2">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-2xl bg-rose-50 text-rose-600"><Mic size={20} /></div>
                <div>
                  <p className="text-sm font-bold text-slate-800">Microphone (SOS)</p>
                  <p className="text-[11px] text-slate-400">Used for emergency panic audio</p>
                </div>
              </div>
              <button
                onClick={async () => {
                  requestAndroidPermission("microphone");
                  try {
                    const s = await navigator.mediaDevices?.getUserMedia({ audio: true });
                    s?.getTracks().forEach(t => t.stop());
                    toast.success("Microphone permission active");
                  } catch {
                    if (!openAndroidAppSettings()) toast.error("Enable Microphone in device settings");
                  }
                }}
                className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold"
              >
                Allow / Manage
              </button>
            </div>
            <div className="flex items-center justify-between p-2">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-2xl bg-amber-50 text-amber-600"><Bell size={20} /></div>
                <div>
                  <p className="text-sm font-bold text-slate-800">System Notifications</p>
                  <p className="text-[11px] text-slate-400">Open device notification settings</p>
                </div>
              </div>
              <button
                onClick={() => {
                  const handled = requestAndroidPermission("notifications");
                  if (!handled) openAndroidAppSettings();
                  if ("Notification" in window) Notification.requestPermission().catch(() => {});
                }}
                className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold"
              >
                Allow / Manage
              </button>
            </div>
          </div>
        </div>

        {/* Footer Info */}
        <div className="flex items-center gap-3 px-4 py-4 bg-slate-100/50 rounded-2xl border border-dashed border-slate-200">
            <ShieldCheck className="text-slate-400" size={20} />
            <p className="text-[12px] text-slate-500 leading-tight">
                Your data is encrypted. These settings affect push notifications on this device.
            </p>
        </div>
      </div>
    </div>
  );
};

// Row Component
const ModernNotifyRow = ({ icon: Icon, label, description, enabled, onToggle, color }) => {
  const colorMap = {
    blue: "text-blue-600 bg-blue-50",
    amber: "text-amber-600 bg-amber-50",
    emerald: "text-emerald-600 bg-emerald-50",
    purple: "text-purple-600 bg-purple-50",
  };

  return (
    <motion.div 
      whileTap={{ scale: 0.98 }}
      onClick={onToggle} 
      className="p-5 flex items-center justify-between cursor-pointer border-b border-slate-50 last:border-0 active:bg-slate-50 transition-colors"
    >
      <div className="flex items-center gap-4">
        <div className={`p-3.5 rounded-2xl ${colorMap[color] || 'bg-slate-50 text-slate-600'}`}>
          <Icon size={22} strokeWidth={2.5} />
        </div>
        <div>
          <p className="text-[15px] font-bold text-slate-800 leading-none mb-1">{label}</p>
          <p className="text-[12px] font-medium text-slate-400">{description}</p>
        </div>
      </div>

      {/* Modern Toggle Switch */}
      <div className={`w-14 h-7.5 rounded-full p-1 transition-all duration-300 flex items-center ${enabled ? 'bg-emerald-500' : 'bg-slate-200'}`}>
        <motion.div
          animate={{ x: enabled ? 26 : 0 }}
          transition={{ type: "spring", stiffness: 500, damping: 30 }}
          className="w-5.5 h-5.5 bg-white rounded-full shadow-md"
        />
      </div>
    </motion.div>
  );
};

export default NotificationSettings;