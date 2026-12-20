import React from 'react';
import { X } from 'lucide-react';
import { OFFICIAL_LOGO_SRC } from '../data/ranks';
import { MinecraftAuthForm } from './MinecraftAuthForm';

interface AuthModalProps {
  onClose: () => void;
  onSuccess?: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ onClose, onSuccess }) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md max-h-[92vh] flex flex-col rounded-2xl border border-[#242A36] bg-[#101319] overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#242A36]">
          <div className="flex items-center gap-2.5">
            <img
              src={OFFICIAL_LOGO_SRC}
              alt="APEX SMP S1"
              referrerPolicy="no-referrer"
              className="w-7 h-7 rounded object-cover"
            />
            <h2 id="auth-modal-title" className="font-display text-lg font-bold text-[#F5F6F8]">
              Minecraft Player Login
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-[#242A36] text-[#9AA3B2] hover:text-[#F5F6F8]"
            aria-label="Close sign in dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-6">
          <MinecraftAuthForm
            onSuccess={() => {
              onSuccess?.();
              onClose();
            }}
          />
        </div>
      </div>
    </div>
  );
};
