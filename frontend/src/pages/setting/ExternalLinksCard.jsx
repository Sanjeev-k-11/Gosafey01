import React, { useState, useEffect, useContext } from 'react';
import { motion } from 'framer-motion';
import { AppContext } from '../../context/AppContext';
import { Globe, ArrowUpRight, Loader2, Link2 } from 'lucide-react';

const ExternalLinksCard = () => {
  const { authAxios } = useContext(AppContext);
  const [links, setLinks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLinks = async () => {
      try {
        // Keeping your path: 'admin/info'
        const res = await authAxios.get('admin/info');
        if (res.data?.success) {
          setLinks(res.data.data.externalLinks || []);
        }
      } catch (err) {
        console.error("Error fetching external links", err);
      } finally {
        setLoading(false);
      }
    };
    if(authAxios) fetchLinks();
  }, [authAxios]);

  if (loading) return (
    <div className="flex gap-4 overflow-hidden px-2">
      {[1, 2, 3].map((i) => (
        <div key={i} className="min-w-[140px] h-[160px] bg-white rounded-[2rem] animate-pulse flex items-center justify-center">
          <Loader2 className="animate-spin text-slate-100" />
        </div>
      ))}
    </div>
  );

  if (links.length === 0) return null;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between px-2">
        <div className="flex items-center gap-2">
           <div className="w-1.5 h-1.5 bg-amber-500 rounded-full animate-pulse" />
           <h2 className="text-[10px] font-black uppercase tracking-[0.25em] text-slate-400">
             Explore Ecosystem
           </h2>
        </div>
        <Link2 size={14} className="text-slate-300" />
      </div>

      {/* Horizontal Slider Container */}
      <div className="relative">
        <div className="flex overflow-x-auto gap-4 pb-4 px-2 no-scrollbar snap-x snap-mandatory scroll-smooth">
          {links.map((link, index) => (
            <motion.a
              key={link._id || index}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: index * 0.1 }}
              className="min-w-[150px] md:min-w-[180px] snap-center bg-white p-5 rounded-[2.2rem] border border-white shadow-[0_10px_30px_rgba(0,0,0,0.03)] hover:shadow-[0_15px_35px_rgba(0,0,0,0.06)] transition-all group relative overflow-hidden"
            >
              {/* Background Accent Gradient */}
              <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-amber-500/5 to-transparent rounded-bl-[3rem] -z-0" />

              <div className="relative z-10 flex flex-col h-full justify-between">
                {/* Icon/Logo */}
                <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center border border-slate-50 group-hover:scale-110 transition-transform duration-500">
                  {link.logo ? (
                    <img src={link.logo} alt="" className="w-full h-full object-contain p-2.5" />
                  ) : (
                    <Globe size={20} className="text-slate-300" />
                  )}
                </div>

                {/* Info */}
                <div className="mt-6">
                  <p className="text-[11px] font-black text-slate-900 uppercase tracking-tight line-clamp-1">
                    {link.name}
                  </p>
                  <div className="flex items-center justify-between mt-1">
                    <p className="text-[9px] text-slate-400 font-bold uppercase tracking-tighter">
                      Open Site
                    </p>
                    <div className="w-6 h-6 bg-slate-900 text-white rounded-full flex items-center justify-center scale-0 group-hover:scale-100 transition-all duration-300">
                      <ArrowUpRight size={12} />
                    </div>
                  </div>
                </div>
              </div>
            </motion.a>
          ))}
        </div>
      </div>

      {/* Custom Scrollbar CSS (Add this to your Global CSS or index.css) */}
      <style jsx>{`
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  );
};

export default ExternalLinksCard;