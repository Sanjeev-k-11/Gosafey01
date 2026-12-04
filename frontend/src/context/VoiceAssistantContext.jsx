import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { AppContext } from './AppContext';
import {
  isAndroidWebView,
  checkAndroidPermission,
  requestAndroidPermission,
  openAndroidAppSettings,
  syncAndroidPermissionPref
} from '../utils/androidPermissions';

const STORAGE_KEY = 'gosafe_voice_settings';

const DEFAULT_SETTINGS = {
  enabled: false,
  wakeWord: 'hello do it',
  closeWord: 'close',
  language: 'en-IN',
  speakReplies: true,
};

export const VoiceAssistantContext = createContext(null);

export const VoiceAssistantProvider = ({ children }) => {
  const navigate = useNavigate();
  const appCtx = useContext(AppContext) || {};
  const isDriver = Boolean(appCtx.driverToken || appCtx.driverData);

  const [settings, setSettings] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  const [micStatus, setMicStatus] = useState('prompt'); // 'granted' | 'denied' | 'prompt' | 'unsupported'
  const [isListening, setIsListening] = useState(false);
  const [isAwake, setIsAwake] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [assistantReply, setAssistantReply] = useState('');

  const recognitionRef = useRef(null);
  const restartTimerRef = useRef(null);
  const settingsRef = useRef(settings);
  const isAwakeRef = useRef(isAwake);
  const isDriverRef = useRef(isDriver);

  useEffect(() => {
    settingsRef.current = settings;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {}
  }, [settings]);

  useEffect(() => {
    isAwakeRef.current = isAwake;
  }, [isAwake]);

  useEffect(() => {
    isDriverRef.current = isDriver;
  }, [isDriver]);

  const nativeVoiceSupported =
    typeof window !== 'undefined' &&
    Boolean(window.AndroidInterface && typeof window.AndroidInterface.startVoiceRecognition === 'function');

  const speechSupported =
    nativeVoiceSupported ||
    (typeof window !== 'undefined' &&
      Boolean(window.SpeechRecognition || window.webkitSpeechRecognition));

  const speak = useCallback((text) => {
    if (!settingsRef.current.speakReplies) return;
    if (typeof window === 'undefined') return;
    if (window.AndroidInterface && typeof window.AndroidInterface.speakText === 'function') {
      try {
        window.AndroidInterface.speakText(text, settingsRef.current.language || 'en-IN');
        return;
      } catch {}
    }
    if (!window.speechSynthesis) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = settingsRef.current.language || 'en-IN';
      utter.rate = 1.02;
      window.speechSynthesis.speak(utter);
    } catch {}
  }, []);

  const checkMicPermission = useCallback(async () => {
    if (isAndroidWebView()) {
      const granted = checkAndroidPermission('microphone');
      if (granted === true) {
        setMicStatus('granted');
        return 'granted';
      }
      if (granted === false) {
        setMicStatus('denied');
        return 'denied';
      }
    }

    if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
      try {
        const res = await navigator.permissions.query({ name: 'microphone' });
        setMicStatus(res.state);
        res.onchange = () => setMicStatus(res.state);
        return res.state;
      } catch {}
    }

    setMicStatus('prompt');
    return 'prompt';
  }, []);

  const requestMicPermission = useCallback(async () => {
    if (isAndroidWebView()) {
      requestAndroidPermission('microphone');
    }
    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((t) => t.stop());
        setMicStatus('granted');
        toast.success('Microphone permission enabled');
        return true;
      } catch (err) {
        setMicStatus('denied');
        toast.error('Microphone permission denied. Please allow mic access.');
        return false;
      }
    }
    const status = await checkMicPermission();
    return status === 'granted';
  }, [checkMicPermission]);

  useEffect(() => {
    checkMicPermission();
    const prevHandler = window.onAndroidPermissionResult;
    window.onAndroidPermissionResult = (granted) => {
      if (typeof prevHandler === 'function') prevHandler(granted);
      checkMicPermission();
    };
    return () => {
      window.onAndroidPermissionResult = prevHandler;
    };
  }, [checkMicPermission]);

  const closeAssistant = useCallback((silent = false) => {
    setIsAwake(false);
    setTranscript('');
    setAssistantReply('');
    if (!silent) {
      speak('Voice assistant closed');
    }
  }, [speak]);

  const wakeUpAssistant = useCallback((initialMsg = 'I am listening...') => {
    setIsAwake(true);
    setAssistantReply(initialMsg);
    speak('Yes, I am listening');
  }, [speak]);

  const executeCommand = useCallback((rawText) => {
    const cmd = rawText.toLowerCase().trim();
    if (!cmd) return;

    const closePhrase = (settingsRef.current.closeWord || 'close').toLowerCase().trim();
    if (closePhrase && cmd.includes(closePhrase)) {
      closeAssistant(false);
      return;
    }

    const driverMode = isDriverRef.current;

    const routes = [
      { keys: ['book ride', 'book a ride', 'new ride', 'ride book'], path: '/bookride', reply: 'Opening book ride' },
      { keys: ['my rides', 'ride history', 'my history', 'history'], path: driverMode ? '/driver-history' : '/myridehist', reply: 'Opening ride history' },
      { keys: ['wallet', 'balance', 'earnings', 'paisa', 'money'], path: driverMode ? '/driver/wallet' : '/wallet', reply: 'Opening wallet' },
      { keys: ['profile', 'my account', 'account'], path: driverMode ? '/driver/profiles' : '/profile', reply: 'Opening profile' },
      { keys: ['voice setting', 'voice assistant'], path: driverMode ? '/driver/voice' : '/setting5/voice', reply: 'Opening voice assistant settings' },
      { keys: ['setting', 'settings'], path: driverMode ? '/Setting' : '/setting5', reply: 'Opening settings' },
      { keys: ['home', 'dashboard'], path: driverMode ? '/driver/dashboard' : '/dashboard', reply: 'Opening dashboard' },
      { keys: ['offer', 'offers', 'discount', 'promo'], path: '/offers', reply: 'Opening offers' },
      { keys: ['safety', 'sos', 'emergency'], path: driverMode ? '/driver/safety' : '/setting5/safty', reply: 'Opening safety center' },
      { keys: ['support', 'help', 'complaint'], path: driverMode ? '/driver/support' : '/help', reply: 'Opening help and support' },
      { keys: ['notification', 'alerts'], path: driverMode ? '/driver/notifications' : '/setting5/notification', reply: 'Opening notifications' },
      { keys: ['saved location', 'saved address'], path: '/setting5/location', reply: 'Opening saved locations' },
    ];

    if (cmd.includes('go back') || cmd === 'back') {
      setAssistantReply('Going back');
      speak('Going back');
      navigate(-1);
      return;
    }

    for (const r of routes) {
      if (r.keys.some((k) => cmd.includes(k))) {
        setAssistantReply(r.reply);
        speak(r.reply);
        navigate(r.path);
        return;
      }
    }
  }, [closeAssistant, navigate, speak]);

  // Continuous speech recognition while app is open & Voice Assistant is enabled
  useEffect(() => {
    if (!settings.enabled || !speechSupported || micStatus === 'denied') {
      if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
      if (nativeVoiceSupported) {
        try {
          window.AndroidInterface.stopVoiceRecognition();
        } catch {}
        window.onAndroidSpeechResult = null;
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.onend = null;
          recognitionRef.current.stop();
        } catch {}
        recognitionRef.current = null;
      }
      setIsListening(false);
      return;
    }

    const processTranscript = (raw, isFinal) => {
      const clean = (raw || '').trim();
      if (!clean) return;

      const lower = clean.toLowerCase();
      const wakePhrase = (settingsRef.current.wakeWord || 'hello do it').toLowerCase().trim();
      const closePhrase = (settingsRef.current.closeWord || 'close').toLowerCase().trim();

      if (!isAwakeRef.current) {
        if (wakePhrase && lower.includes(wakePhrase)) {
          const afterWake = lower.split(wakePhrase).pop()?.trim() || '';
          wakeUpAssistant('Yes, I am listening...');
          if (afterWake && isFinal) {
            setTranscript(afterWake);
            executeCommand(afterWake);
          }
        }
      } else {
        setTranscript(clean);
        if (closePhrase && lower.includes(closePhrase)) {
          closeAssistant(false);
          return;
        }
        if (isFinal) {
          executeCommand(clean);
        }
      }
    };

    if (nativeVoiceSupported) {
      window.onAndroidSpeechResult = (text, isFinal) => {
        processTranscript(text, Boolean(isFinal));
      };
      try {
        window.AndroidInterface.startVoiceRecognition(settings.language || 'en-IN');
        setIsListening(true);
      } catch {
        setIsListening(false);
      }
      return () => {
        window.onAndroidSpeechResult = null;
        try {
          window.AndroidInterface.stopVoiceRecognition();
        } catch {}
        setIsListening(false);
      };
    }

    let cancelled = false;
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    const startRecognition = () => {
      if (cancelled || !settingsRef.current.enabled) return;
      if (document.visibilityState === 'hidden') return;

      try {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = settingsRef.current.language || 'en-IN';

        recognition.onstart = () => {
          if (!cancelled) setIsListening(true);
        };

        recognition.onresult = (event) => {
          if (cancelled) return;
          let latestTranscript = '';
          let isFinal = false;

          for (let i = event.resultIndex; i < event.results.length; i++) {
            latestTranscript += event.results[i][0].transcript;
            if (event.results[i].isFinal) isFinal = true;
          }

          processTranscript(latestTranscript, isFinal);
        };

        recognition.onerror = (event) => {
          if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
            setMicStatus('denied');
            setIsListening(false);
            cancelled = true;
          }
        };

        recognition.onend = () => {
          setIsListening(false);
          if (!cancelled && settingsRef.current.enabled && document.visibilityState === 'visible') {
            restartTimerRef.current = setTimeout(startRecognition, 500);
          }
        };

        recognitionRef.current = recognition;
        recognition.start();
      } catch {
        setIsListening(false);
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && settingsRef.current.enabled && !recognitionRef.current) {
        startRecognition();
      } else if (document.visibilityState === 'hidden' && recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    startRecognition();

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibility);
      if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.onend = null;
          recognitionRef.current.stop();
        } catch {}
        recognitionRef.current = null;
      }
      setIsListening(false);
    };
  }, [settings.enabled, settings.language, micStatus, speechSupported, wakeUpAssistant, closeAssistant, executeCommand]);

  const updateSettings = useCallback(async (patch) => {
    if (patch.enabled === true) {
      const ok = micStatus === 'granted' ? true : await requestMicPermission();
      if (!ok) {
        return false;
      }
      syncAndroidPermissionPref('microphone', true);
    } else if (patch.enabled === false) {
      setIsAwake(false);
      syncAndroidPermissionPref('microphone', false);
    }
    setSettings((prev) => ({ ...prev, ...patch }));
    return true;
  }, [micStatus, requestMicPermission]);

  return (
    <VoiceAssistantContext.Provider
      value={{
        settings,
        updateSettings,
        micStatus,
        speechSupported,
        isListening,
        isAwake,
        transcript,
        assistantReply,
        checkMicPermission,
        requestMicPermission,
        openAppSettings: openAndroidAppSettings,
        wakeUpAssistant,
        closeAssistant,
        executeCommand,
      }}
    >
      {children}
    </VoiceAssistantContext.Provider>
  );
};

export const useVoiceAssistant = () => useContext(VoiceAssistantContext);
