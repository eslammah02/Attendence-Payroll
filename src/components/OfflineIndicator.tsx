import React, { useState, useEffect } from 'react';
import { WifiOff, Wifi, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function OfflineIndicator() {
  const [status, setStatus] = useState<'online' | 'offline' | 'connecting'>(navigator.onLine ? 'online' : 'offline');

  useEffect(() => {
    const handleOnline = () => {
      setStatus('connecting');
      // Simulate sync tracking / connecting delay
      setTimeout(() => setStatus('online'), 2500);
    };
    const handleOffline = () => setStatus('offline');

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return (
    <AnimatePresence>
      {status !== 'online' && (
        <motion.div
          initial={{ y: -50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -50, opacity: 0 }}
          className="fixed top-0 left-0 right-0 z-50 flex justify-center pointer-events-none mt-4"
        >
          {status === 'offline' ? (
             <div className="bg-red-500 text-white px-4 py-2 rounded-full flex items-center gap-2 shadow-lg text-sm font-medium font-sans">
               <WifiOff className="w-4 h-4" />
               <span>Offline mode. Sync suspended.</span>
             </div>
          ) : (
             <div className="bg-amber-500 text-white px-4 py-2 rounded-full flex items-center gap-2 shadow-lg text-sm font-medium font-sans">
               <RefreshCw className="w-4 h-4 animate-spin" />
               <span>Connecting & Re-syncing...</span>
             </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
