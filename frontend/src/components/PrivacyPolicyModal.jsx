import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, Trash2, X, Lock, Clock, Database, AlertTriangle, Loader2 } from 'lucide-react';
import { apiFetch } from '../utils';

export default function PrivacyPolicyModal({ isOpen, onClose, user, onAccountDeleted, showToast }) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (!isOpen) return null;

  async function handleDeleteMyData() {
    setDeleting(true);
    try {
      const res = await apiFetch('/api/auth/me', { method: 'DELETE' });
      showToast?.(res.message || 'Your account and data have been permanently deleted.', 'success');
      setConfirmDelete(false);
      onAccountDeleted?.();
      onClose();
    } catch (err) {
      showToast?.(err.message || 'Failed to delete account data', 'error');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0, y: 15 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 15 }}
          className="glass rounded-3xl p-6 sm:p-8 max-w-2xl w-full max-h-[88vh] overflow-y-auto border border-white/80 shadow-2xl"
          onClick={e => e.stopPropagation()}
        >
          <div className="flex items-start justify-between pb-4 border-b border-gray-200/80 mb-5">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full mb-1.5">
                <ShieldCheck className="w-3.5 h-3.5" /> Security &amp; Compliance
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900">
                Privacy Policy &amp; Data Deletion
              </h2>
            </div>
            <button onClick={onClose} className="p-2 rounded-xl hover:bg-gray-100 transition-colors text-gray-500">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-4 text-xs sm:text-sm text-gray-700 leading-relaxed">
            <div className="p-4 rounded-2xl bg-white/80 border border-gray-200/80 space-y-2">
              <div className="font-bold text-gray-900 flex items-center gap-2">
                <Lock className="w-4 h-4 text-emerald-600" /> 1. Data We Collect &amp; Sensitive Data Encryption
              </div>
              <p>
                TaxGlobe collects account information (name, business email, phone number), cross-border corridor preferences, and optional tax compliance fields (PAN, Aadhaar, GSTIN, bank details, and PDF/JPG KYC documents).
              </p>
              <p className="text-emerald-800 font-medium">
                All sensitive identifiers (PAN, Aadhaar, and bank account details) are encrypted at rest using <strong>AES-256-GCM</strong> before storage, passwords are hashed with <strong>bcrypt</strong>, and all traffic is protected over HTTPS/TLS with CSRF tokens.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-white/80 border border-gray-200/80 space-y-2">
              <div className="font-bold text-gray-900 flex items-center gap-2">
                <Clock className="w-4 h-4 text-emerald-600" /> 2. Data Retention &amp; Deletion Schedule (When Your Data Is Deleted)
              </div>
              <ul className="list-disc pl-5 space-y-1.5">
                <li><strong>Verification OTPs:</strong> Automatically deleted after <strong>5 minutes</strong> (or immediately after 3 failed guesses / single use).</li>
                <li><strong>Password Reset Tokens:</strong> Automatically deleted after <strong>15 minutes</strong> or immediately upon password reset.</li>
                <li><strong>Active Login Sessions:</strong> Automatically signed out after <strong>20 minutes of inactivity</strong>.</li>
                <li><strong>Encrypted Off-Site Backups:</strong> Daily snapshots are rotated and automatically pruned after <strong>30 days</strong>.</li>
                <li><strong>Account, Onboarding &amp; KYC Documents:</strong> Retained only while your account is active. When you request deletion (below or via email), your live profile, onboarding leads, and uploaded files are <strong>deleted immediately</strong>, and residual encrypted backups purge within <strong>30 days</strong>.</li>
              </ul>
            </div>

            <div className="p-4 rounded-2xl bg-white/80 border border-gray-200/80 space-y-2">
              <div className="font-bold text-gray-900 flex items-center gap-2">
                <Database className="w-4 h-4 text-emerald-600" /> 3. Self-Service Account &amp; Data Deletion
              </div>
              {user ? (
                !confirmDelete ? (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                    <span className="text-xs text-gray-600">
                      Signed in as <strong>{user.email}</strong>. You can permanently delete your account and all stored tax records anytime.
                    </span>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="px-4 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 font-bold text-xs border border-red-200 flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete My Account &amp; Data
                    </button>
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 space-y-2.5">
                    <div className="flex items-start gap-2 text-red-800 text-xs font-semibold">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>This permanently deletes your user account, onboarding leads, and KYC documents immediately. This cannot be undone.</span>
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="px-3 py-1.5 rounded-lg bg-white text-gray-600 text-xs font-semibold border border-gray-200"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={handleDeleteMyData}
                        className="px-4 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1.5"
                      >
                        {deleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                        Confirm Permanent Deletion
                      </button>
                    </div>
                  </div>
                )
              ) : (
                <p className="text-xs text-gray-500">
                  Sign in to trigger instant self-service account deletion, or contact support with your registered email to erase your records within 30 days.
                </p>
              )}
            </div>
          </div>

          <div className="mt-6 flex justify-end">
            <button onClick={onClose} className="btn-primary px-6 py-2.5 text-xs sm:text-sm">
              Close
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
