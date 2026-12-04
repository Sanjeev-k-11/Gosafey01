import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Mic, MicOff, Sparkles, Volume2, ShieldCheck,
  CheckCircle2, AlertTriangle, Info, Play, Save, Settings as SettingsIcon
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useVoiceAssistant } from '../../context/VoiceAssistantContext';
import { isAndroidWebView } from '../../utils/androidPermissions';

const VoiceAssistantSettings = () => {
  const navigate = useNavigate();
  const voice = useVoiceAssistant();

  const [wakeWord, setWakeWord] = useState(voice?.settings?.wakeWord || 'hello do it');
  const [closeWord, setCloseWord] = useState(voice?.settings?.closeWord || 'close');
  const [language, setLanguage] = useState(voice?.settings?.language || 'en-IN');
  const [speakReplies, setSpeakReplies] = useState(voice?.settings?.speakReplies ?? true);

  if (!voice) return null;

  const {
    settings,
    updateSettings,
    micStatus,
    speechSupported,
    isListening,
    requestMicPermission,
    openAppSettings,
    wakeUpAssistant,
  } = voice;

  const handleToggleEnabled = async () => {
    const next = !settings.enabled;
    const ok = await updateSettings({ enabled: next });
    if (ok) {
      toast.success(next ? 'Voice Assistant Enabled' : 'Voice Assistant Disabled');
    }
  };

  const handleSave = async () => {
    const cleanWake = wakeWord.trim();
    const cleanClose = closeWord.trim();
    if (!cleanWake) {
      toast.error('Please enter a Wake-up Name');
      return;
    }
    if (!cleanClose) {
      toast.error('Please enter a Close Name');
      return;
    }
    await updateSettings({
      wakeWord: cleanWake,
      closeWord: cleanClose,
      language,
      speakReplies,
    });
    toast.success('Voice settings saved!');
  };

  const micGranted = micStatus === 'granted';

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-slate-900 pb-28 font-sans">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-xl border-b border-slate-100 px-5 py-4">
        <div className="max-w-xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate(-1)}
              className="p-2.5 bg-slate-100 hover:bg-slate-200 rounded-2xl transition-colors active:scale-95"
            >
              <ArrowLeft size={20} className="text-slate-700" />
            </button>
            <div>
              <h1 className="text-lg font-black tracking-tight text-slate-900">Voice Assistant</h1>
              <p className="text-[11px] font-semibold text-slate-400">Hands-free Wake & Close Control</p>
            </div>
          </div>

          <span
            className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
              settings.enabled && isListening
                ? 'bg-emerald-100 text-emerald-700'
                : 'bg-slate-100 text-slate-500'
            }`}
          >
            {settings.enabled && isListening ? 'Listening' : settings.enabled ? 'Standby' : 'Off'}
          </span>
        </div>
      </header>

      <div className="max-w-xl mx-auto p-5 space-y-5">
        {!speechSupported && (
          <div className="bg-amber-50 border border-amber-200 rounded-3xl p-4 flex items-start gap-3">
            <AlertTriangle size={20} className="text-amber-600 shrink-0 mt-0.5" />
            <p className="text-xs font-semibold text-amber-800 leading-relaxed">
              Speech recognition is not supported in this browser/WebView version. Please update Android System WebView or Chrome.
            </p>
          </div>
        )}

        {/* Master Enable Card */}
        <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white rounded-[2rem] p-6 shadow-xl">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-amber-400/20 border border-amber-400/30 flex items-center justify-center">
                <Sparkles size={24} className="text-amber-400" />
              </div>
              <div>
                <h2 className="text-base font-black">Enable Voice Assistant</h2>
                <p className="text-xs text-slate-300 mt-0.5">
                  Works whenever the app is open
                </p>
              </div>
            </div>

            <button
              onClick={handleToggleEnabled}
              className={`w-14 h-8 rounded-full transition-all p-1 flex items-center ${
                settings.enabled ? 'bg-emerald-500 justify-end' : 'bg-slate-700 justify-start'
              }`}
            >
              <span className="w-6 h-6 rounded-full bg-white shadow-md" />
            </button>
          </div>
        </div>

        {/* Microphone Permission Card */}
        <div className="bg-white rounded-[2rem] p-5 border border-slate-100 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
                  micGranted ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
                }`}
              >
                {micGranted ? <Mic size={20} /> : <MicOff size={20} />}
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800">Microphone Permission</h3>
                <p className="text-xs text-slate-500">
                  {micGranted
                    ? 'Mic access is active & ready'
                    : 'Required to hear your wake-up word'}
                </p>
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                micGranted ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
              }`}
            >
              {micGranted ? <CheckCircle2 size={13} /> : <AlertTriangle size={13} />}
              {micGranted ? 'Enabled' : micStatus === 'denied' ? 'Denied' : 'Needed'}
            </span>
          </div>

          {!micGranted && (
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                onClick={requestMicPermission}
                className="flex-1 py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all active:scale-95"
              >
                Enable Mic Permission
              </button>
              {isAndroidWebView() && (
                <button
                  onClick={openAppSettings}
                  className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all"
                >
                  <SettingsIcon size={14} />
                  App Settings
                </button>
              )}
            </div>
          )}
        </div>

        {/* Wake-up & Close Name Configuration */}
        <div className="bg-white rounded-[2rem] p-5 border border-slate-100 shadow-sm space-y-4">
          <h3 className="text-sm font-black uppercase tracking-wider text-slate-700">
            Custom Voice Names
          </h3>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">
              Wake-up Name (Bolkar start karne ke liye)
            </label>
            <input
              type="text"
              value={wakeWord}
              onChange={(e) => setWakeWord(e.target.value)}
              placeholder="e.g. hello do it"
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-semibold outline-none focus:ring-2 focus:ring-indigo-500/30"
            />
            <p className="text-[11px] text-slate-400 mt-1">
              Koi bhi naam rakh sakte hain (e.g. "hello do it", "hey gosafey", "jarvis").
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">
              Close Name (Bolkar band karne ke liye)
            </label>
            <input
              type="text"
              value={closeWord}
              onChange={(e) => setCloseWord(e.target.value)}
              placeholder="e.g. close"
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-semibold outline-none focus:ring-2 focus:ring-indigo-500/30"
            />
            <p className="text-[11px] text-slate-400 mt-1">
              Jab tak yeh word nahi bolenge ya Close button nahi dabayenge, animation screen open rahega.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5">
                Voice Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-semibold outline-none"
              >
                <option value="en-IN">English (India)</option>
                <option value="hi-IN">Hindi (India)</option>
              </select>
            </div>

            <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 mt-auto">
              <span className="text-xs font-bold text-slate-700 flex items-center gap-2">
                <Volume2 size={16} className="text-indigo-600" />
                Voice Replies
              </span>
              <input
                type="checkbox"
                checked={speakReplies}
                onChange={(e) => setSpeakReplies(e.target.checked)}
                className="w-4 h-4 accent-indigo-600"
              />
            </div>
          </div>

          <div className="flex gap-3 pt-1">
            <button
              onClick={handleSave}
              className="flex-1 py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-indigo-200 transition-all active:scale-95"
            >
              <Save size={16} />
              Save Settings
            </button>

            <button
              onClick={() => wakeUpAssistant('Testing Voice Assistant animation...')}
              className="py-3.5 px-4 bg-amber-100 hover:bg-amber-200 text-amber-800 rounded-2xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all active:scale-95"
            >
              <Play size={15} />
              Test UI
            </button>
          </div>
        </div>

        {/* All Details & User Guide */}
        <div className="bg-white rounded-[2rem] p-5 border border-slate-100 shadow-sm space-y-3">
          <div className="flex items-center gap-2 text-slate-800">
            <Info size={18} className="text-indigo-600" />
            <h3 className="text-sm font-black uppercase tracking-wider">
              How Voice Assistant Works (All Details)
            </h3>
          </div>

          <ul className="space-y-2.5 text-xs text-slate-600 leading-relaxed">
            <li className="flex items-start gap-2">
              <ShieldCheck size={15} className="text-emerald-600 shrink-0 mt-0.5" />
              <span>
                <strong>App Open Requirement:</strong> Voice Assistant tabhi listen karta hai jab app open ho aur Microphone permission enabled ho.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <Sparkles size={15} className="text-amber-500 shrink-0 mt-0.5" />
              <span>
                <strong>Wake-up Animation:</strong> Jaise hi aap apna Wake-up Name (jaise <em>"{wakeWord || 'hello do it'}"</em>) bolenge, screen par ek glowing animated voice screen open ho jayega.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <Mic size={15} className="text-indigo-600 shrink-0 mt-0.5" />
              <span>
                <strong>Close by Voice:</strong> Animation screen tab tak open rahega jab tak aap apna Close Name (jaise <em>"{closeWord || 'close'}"</em>) nahi bolte ya Close button par tap nahi karte.
              </span>
            </li>
          </ul>

          <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-100">
            <p className="text-[11px] font-black uppercase tracking-wider text-slate-500 mb-2">
              Supported Voice Commands
            </p>
            <div className="flex flex-wrap gap-1.5">
              {[
                'Book ride',
                'My rides / History',
                'Open wallet',
                'Open profile',
                'Open settings',
                'Safety / SOS',
                'Support / Help',
                'Offers',
                'Go back',
              ].map((cmd) => (
                <span
                  key={cmd}
                  className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-[11px] font-semibold text-slate-700"
                >
                  "{cmd}"
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VoiceAssistantSettings;
