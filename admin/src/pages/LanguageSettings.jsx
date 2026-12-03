import { Globe, Sparkles } from "lucide-react";
import GoogleTranslate from "../component/GoogleTranslate";

const LanguageSettings = () => {
  return (
    <div className="min-h-screen bg-[#050505] flex items-center justify-center px-4">
      
      <div className="w-full max-w-xl bg-gradient-to-br from-[#0d0d0d] to-[#050505] 
        border border-white/10 rounded-3xl p-8 shadow-2xl">

        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <div className="p-3 rounded-xl bg-indigo-500/10 text-indigo-400">
            <Globe size={28} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Language Settings
            </h1>
            <p className="text-sm text-gray-400">
              Choose your preferred system language
            </p>
          </div>
        </div>

        {/* Google Translate Card */}
        <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-black/40 p-6">
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 to-transparent pointer-events-none" />

          <div className="relative z-10 flex flex-col items-center gap-4">
            <div className="flex items-center gap-2 text-indigo-400 font-semibold text-sm">
              <Sparkles size={16} />
              <span>Auto Translation Enabled</span>
            </div>

            <GoogleTranslate />

            <p className="text-xs text-gray-400 text-center max-w-xs mt-2">
              Translated automatically. Acording To preference.
            </p>
          </div>
        </div>

        {/* Footer hint */}
        <p className="mt-6 text-xs text-gray-500 text-center">
          Changes apply instantly · No reload required
        </p>
      </div>
    </div>
  );
};

export default LanguageSettings;
