import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Info, AlertCircle, CheckCircle, Activity } from 'lucide-react';

const LogPanel = ({ logs }) => {
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const getLogStyle = (text) => {
    if (text.includes('[SUCCESS]')) return 'bg-green-50 text-green-700 border-green-200';
    if (text.includes('[WARNING]')) return 'bg-orange-50 text-orange-700 border-orange-200';
    if (text.includes('[ACTION]')) return 'bg-blue-50 text-blue-700 border-blue-200';
    if (text.includes('[ERROR]')) return 'bg-red-50 text-red-700 border-red-200';
    return 'bg-slate-50 text-slate-700 border-slate-200';
  };

  const getLogIcon = (text) => {
    if (text.includes('[SUCCESS]')) return <CheckCircle size={16} className="text-green-500" />;
    if (text.includes('[WARNING]')) return <AlertCircle size={16} className="text-orange-500" />;
    if (text.includes('[ACTION]')) return <Activity size={16} className="text-blue-500" />;
    if (text.includes('[ERROR]')) return <AlertCircle size={16} className="text-red-500" />;
    return <Info size={16} className="text-slate-400" />;
  };

  const cleanText = (text) => {
    return text.replace(/\[.*?\]\s*/, '');
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-2 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
      {logs.length === 0 ? (
        <div className="h-full flex flex-col items-center justify-center text-slate-400 space-y-2">
          <Activity size={32} className="opacity-50" />
          <p className="text-sm">Simulation ready. Awaiting actions.</p>
        </div>
      ) : (
        <AnimatePresence initial={false}>
          {logs.map((log) => (
            <motion.div
              key={log.id}
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              className={`p-3 rounded-lg border text-sm flex gap-3 items-start shadow-sm ${getLogStyle(log.text)}`}
            >
              <div className="mt-0.5">{getLogIcon(log.text)}</div>
              <div className="leading-relaxed font-medium">{cleanText(log.text)}</div>
            </motion.div>
          ))}
        </AnimatePresence>
      )}
      <div ref={endRef} />
    </div>
  );
};

export default LogPanel;
