"use client";

import React from "react";
import { AlertIcon, CheckIcon, CloseIcon, InfoIcon } from "./Icons";
import { AnimatePresence, motion } from "motion/react";
import { useStore } from "../store/useStore";

export default function ToastContainer() {
  const toasts = useStore((s) => s.toasts);
  const dismissToast = useStore((s) => s.dismissToast);

  const visibleToasts = toasts.slice(-1);

  return (
    <div
      aria-live="polite"
      className="fixed bottom-32 md:bottom-20 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-2 max-w-[calc(100vw-2rem)] sm:max-w-md pointer-events-none"
    >
      <AnimatePresence mode="wait">
        {visibleToasts.map((toast) => (
          <motion.div
            key={toast.id}
            role="status"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.14 }}
            className={`pointer-events-auto flex items-center justify-between gap-3 px-3.5 py-2 rounded-xl text-[11px] font-medium ${
              toast.type === "error"
                ? "bg-red-950/92 border border-red-400/35 text-red-100"
                : "vibe-glass-modal text-[#F4F7FA]"
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              {toast.type === "success" ? (
                <CheckIcon size={14} className="shrink-0 text-[#FF6B4A]" />
              ) : toast.type === "error" ? (
                <AlertIcon size={14} className="text-red-400 shrink-0" />
              ) : (
                <InfoIcon size={14} className="text-[#8F9CAD] shrink-0" />
              )}
              <span className="break-words">{toast.message}</span>
            </div>

            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="p-1 text-[#8F9CAD] hover:text-[#F4F7FA] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B4A] shrink-0 transition-colors"
            >
              <CloseIcon size={13} />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
