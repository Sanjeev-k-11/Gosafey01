import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, X, Volume2, Sparkles } from 'lucide-react';
import { useVoiceAssistant } from '../context/VoiceAssistantContext';

const QUICK_COMMANDS = [
  'Book Ride',
  'My Rides',
  'Open Wallet',
  'Open Profile',
  'Settings',
];

const VoiceAssistantOverlay = () => {
  const voice = useVoiceAssistant();
  if (!voice) return null;

  const { isAwake, settings, transcript, assistantReply, closeAssistant, executeCommand } = voice;

  return (
    <AnimatePresence>
      {isAwake && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-between bg-slate-950/92 backdrop-blur-2xl text-white p-6 select-none"
        >
          {/* Top Bar */}
          <div className="w-full max-w-md flex items-center justify-between pt-4">
            <div className="flex items-center gap-2 bg-white/10 border border-white/15 px-4 py-2 rounded-full">
              <Sparkles size={14} className="text-amber-400" />
              <span className="text-[11px] font-black uppercase tracking-[0.2em] text-amber-300">
                {settings.wakeWord || 'Hello Do It'}
              </span>
            </div>

            <button
              onClick={() => closeAssistant(false)}
              className="p-3 rounded-full bg-white/10 hover:bg-red-500/80 border border-white/15 transition-all active:scale-90"
              aria-label="Close Voice Assistant"
            >
              <X size={20} />
            </button>
          </div>

          {/* Center Animated Orb */}
          <div className="flex flex-col items-center justify-center text-center my-auto w-full max-w-md">
            <div className="relative flex items-center justify-center w-56 h-56 mb-8">
              {/* Outer Pulse Rings */}
              <motion.div
                animate={{ scale: [1, 1.38, 1], opacity: [0.45, 0.08, 0.45] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute inset-0 rounded-full bg-gradient-to-tr from-indigo-500/40 via-amber-400/30 to-cyan-400/40 blur-md"
              />
              <motion.div
                animate={{ scale: [1, 1.22, 1], opacity: [0.65, 0.2, 0.65] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut', delay: 0.2 }}
                className="absolute inset-5 rounded-full border-2 border-amber-400/50"
              />
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
                className="absolute inset-8 rounded-full border border-dashed border-cyan-300/60"
              />

              {/* Core Mic Orb */}
              <motion.div
                animate={{ scale: [1, 1.07, 1] }}
                transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
                className="relative w-28 h-28 rounded-full bg-gradient-to-br from-amber-400 via-orange-500 to-indigo-600 shadow-[0_0_50px_rgba(251,191,36,0.5)] flex items-center justify-center"
              >
                <Mic size={42} className="text-white drop-shadow-lg" />
              </motion.div>
            </div>

            {/* Equalizer Wave Bars */}
            <div className="flex items-center justify-center gap-1.5 h-8 mb-6">
              {[0.4, 0.9, 0.6, 1.0, 0.7, 0.85, 0.5].map((height, idx) => (
                <motion.span
                  key={idx}
                  animate={{ scaleY: [0.3, height, 0.3] }}
                  transition={{
                    duration: 0.7 + idx * 0.08,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                  className="w-1.5 h-7 rounded-full bg-gradient-to-t from-amber-400 to-cyan-300 origin-center"
                />
              ))}
            </div>

            <p className="text-xs font-black uppercase tracking-[0.28em] text-emerald-400 mb-3">
              Listening Active
            </p>

            {/* Transcript & Reply */}
            <div className="w-full bg-white/5 border border-white/10 rounded-3xl p-5 backdrop-blur-md space-y-2 min-h-[100px] flex flex-col justify-center">
              <p className="text-base font-bold text-white leading-snug">
                {transcript ? `"${transcript}"` : 'Speak a command now...'}
              </p>
              {assistantReply && (
                <p className="text-xs font-semibold text-amber-300 flex items-center justify-center gap-1.5">
                  <Volume2 size={14} />
                  {assistantReply}
                </p>
              )}
            </div>

            {/* Quick Command Chips */}
            <div className="flex flex-wrap justify-center gap-2 mt-6">
              {QUICK_COMMANDS.map((cmd) => (
                <button
                  key={cmd}
                  onClick={() => executeCommand(cmd)}
                  className="px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/10 text-xs font-semibold text-slate-200 transition-all active:scale-95"
                >
                  {cmd}
                </button>
              ))}
            </div>
          </div>

          {/* Bottom Close Hint */}
          <div className="w-full max-w-md text-center pb-4 space-y-3">
            <p className="text-xs text-slate-400">
              Say{' '}
              <span className="text-amber-300 font-bold">
                "{settings.closeWord || 'close'}"
              </span>{' '}
              to close voice assistant
            </p>
            <button
              onClick={() => closeAssistant(false)}
              className="w-full py-3.5 rounded-2xl bg-white/10 hover:bg-red-500/80 border border-white/15 font-black uppercase text-xs tracking-widest transition-all active:scale-95"
            >
              Close Assistant
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default VoiceAssistantOverlay;
