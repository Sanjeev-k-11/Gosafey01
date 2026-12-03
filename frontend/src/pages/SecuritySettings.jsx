import React, { useState, useEffect } from 'react';
import { Shield, MousePointer2, ZoomIn, Terminal, Save } from 'lucide-react';
import toast from 'react-hot-toast';

const SecuritySettings = () => {
  // Load initial settings from localStorage or default to true
  const [settings, setSettings] = useState({
    disableRightClick: JSON.parse(localStorage.getItem('sec_rightClick') ?? 'true'),
    disableInspect: JSON.parse(localStorage.getItem('sec_inspect') ?? 'true'),
    disableZoom: JSON.parse(localStorage.getItem('sec_zoom') ?? 'true'),
  });

  const handleToggle = (key) => {
    const newVal = !settings[key];
    setSettings({ ...settings, [key]: newVal });
  };

  const saveSettings = () => {
    localStorage.setItem('sec_rightClick', settings.disableRightClick);
    localStorage.setItem('sec_inspect', settings.disableInspect);
    localStorage.setItem('sec_zoom', settings.disableZoom);
    
    toast.success("Security Settings Updated! Refreshing...", { icon: '🛡️' });
    
    // Refresh to apply global event listeners in App.jsx immediately
    setTimeout(() => window.location.reload(), 1000);
  };

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 shadow-xl border border-slate-100 dark:border-slate-700">
        <div className="flex items-center gap-4 mb-8">
          <div className="p-3 bg-indigo-500 rounded-2xl text-white">
            <Shield size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-black italic tracking-tight">App Protection</h2>
            <p className="text-sm text-slate-500">Manage source code and UI security</p>
          </div>
        </div>

        <div className="space-y-6">
          {/* Right Click Toggle */}
          <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900/50 rounded-2xl">
            <div className="flex items-center gap-4">
              <MousePointer2 className="text-slate-400" />
              <div>
                <p className="font-bold text-sm">Disable Right-Click</p>
                <p className="text-[11px] text-slate-500 uppercase font-bold tracking-wider">Prevents context menu</p>
              </div>
            </div>
            <button 
              onClick={() => handleToggle('disableRightClick')}
              className={`w-12 h-6 rounded-full transition-colors ${settings.disableRightClick ? 'bg-emerald-500' : 'bg-slate-300'}`}
            >
              <div className={`w-4 h-4 bg-white rounded-full transition-transform mx-1 ${settings.disableRightClick ? 'translate-x-6' : 'translate-x-0'}`} />
            </button>
          </div>

          {/* Inspect Toggle */}
          <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900/50 rounded-2xl">
            <div className="flex items-center gap-4">
              <Terminal className="text-slate-400" />
              <div>
                <p className="font-bold text-sm">Anti-Inspect Mode</p>
                <p className="text-[11px] text-slate-500 uppercase font-bold tracking-wider">Blocks F12, Ctrl+Shift+I</p>
              </div>
            </div>
            <button 
              onClick={() => handleToggle('disableInspect')}
              className={`w-12 h-6 rounded-full transition-colors ${settings.disableInspect ? 'bg-emerald-500' : 'bg-slate-300'}`}
            >
              <div className={`w-4 h-4 bg-white rounded-full transition-transform mx-1 ${settings.disableInspect ? 'translate-x-6' : 'translate-x-0'}`} />
            </button>
          </div>

          {/* Zoom Toggle */}
          <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900/50 rounded-2xl">
            <div className="flex items-center gap-4">
              <ZoomIn className="text-slate-400" />
              <div>
                <p className="font-bold text-sm">Lock Zoom Scale</p>
                <p className="text-[11px] text-slate-500 uppercase font-bold tracking-wider">Blocks Ctrl+/- & Scroll Zoom</p>
              </div>
            </div>
            <button 
              onClick={() => handleToggle('disableZoom')}
              className={`w-12 h-6 rounded-full transition-colors ${settings.disableZoom ? 'bg-emerald-500' : 'bg-slate-300'}`}
            >
              <div className={`w-4 h-4 bg-white rounded-full transition-transform mx-1 ${settings.disableZoom ? 'translate-x-6' : 'translate-x-0'}`} />
            </button>
          </div>
        </div>

        <button 
          onClick={saveSettings}
          className="w-full mt-10 bg-slate-900 text-white py-4 rounded-2xl font-black uppercase tracking-widest flex items-center justify-center gap-3 active:scale-95 transition-all shadow-lg shadow-slate-200"
        >
          <Save size={18} /> Apply Changes
        </button>
      </div>
    </div>
  );
};

export default SecuritySettings;