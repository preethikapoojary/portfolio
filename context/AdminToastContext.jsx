'use client';

import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { FiAlertCircle, FiCheckCircle, FiInfo, FiX } from 'react-icons/fi';

const AdminToastContext = createContext({
  showToast: () => {},
  success: () => {},
  error: () => {},
  info: () => {},
});

export function AdminToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = 'success') => {
      if (!message) return;
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3200);
    },
    []
  );

  const value = useMemo(
    () => ({
      showToast,
      success: (msg) => showToast(msg, 'success'),
      error: (msg) => showToast(msg, 'error'),
      info: (msg) => showToast(msg, 'info'),
    }),
    [showToast]
  );

  return (
    <AdminToastContext.Provider value={value}>
      {children}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          style={{ zIndex: 9999 }}
          className="pointer-events-none fixed bottom-5 right-5 flex max-w-sm flex-col gap-2"
        >
          {toasts.map((t) => {
            const styles =
              t.type === 'error'
                ? 'border-red-700 bg-red-600 text-white'
                : t.type === 'info'
                  ? 'border-[#22221F] bg-[#22221F] text-[#F6F4EF]'
                  : 'border-emerald-700 bg-emerald-600 text-white';
            const Icon =
              t.type === 'error'
                ? FiAlertCircle
                : t.type === 'info'
                  ? FiInfo
                  : FiCheckCircle;
            return (
              <div
                key={t.id}
                className={`pointer-events-auto flex items-center gap-2.5 border px-3.5 py-2.5 text-xs font-medium shadow-md transition-all ${styles}`}
              >
                <Icon size={15} className="shrink-0" />
                <span className="flex-1">{t.message}</span>
                <button
                  type="button"
                  onClick={() => dismiss(t.id)}
                  className="shrink-0 opacity-60 hover:opacity-100"
                  aria-label="Dismiss notification"
                >
                  <FiX size={14} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </AdminToastContext.Provider>
  );
}

export function useAdminToast() {
  return useContext(AdminToastContext);
}
