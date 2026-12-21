import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquarePlus, Star, X, Loader2, CheckCircle2, Send } from 'lucide-react';
import { apiFetch } from '../utils';
import { trackEvent } from '../utils/analytics';

const CATEGORIES = ['Bug', 'Feature', 'UI', 'Other'];

export default function FeedbackWidget({ showToast, user }) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [category, setCategory] = useState('Feature');
  const [comment, setComment] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  function openModal() {
    setError('');
    setSubmitted(false);
    if (!name && user?.name) {
      setName(user.name);
    }
    setOpen(true);
  }

  function closeModal() {
    if (loading) return;
    setOpen(false);
    setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (rating < 1 || rating > 5) {
      setError('Please select a star rating between 1 and 5.');
      return;
    }
    if (comment.trim().length < 3) {
      setError('Please write a brief feedback comment.');
      return;
    }

    setLoading(true);
    try {
      const res = await apiFetch('/api/feedback', {
        method: 'POST',
        body: JSON.stringify({
          rating,
          category,
          comment: comment.trim(),
          name: name.trim(),
          pageUrl: typeof window !== 'undefined' ? window.location.href : '',
        }),
      });

      if (res?.success) {
        trackEvent('feedback_submitted', { rating, category });
        setSubmitted(true);
        setComment('');
        setRating(5);
        setCategory('Feature');
        showToast?.('Thank you for sharing your feedback!', 'success');
      }
    } catch (err) {
      setError(err.message || 'Unable to submit feedback right now.');
    } finally {
      setLoading(false);
    }
  }

  const activeStars = hoverRating || rating;

  return (
    <>
      <button
        type="button"
        onClick={openModal}
        aria-label="Give Feedback"
        className="fixed bottom-[4.75rem] right-4 sm:bottom-[5.25rem] sm:right-6 z-40 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/95 hover:bg-emerald-50 text-gray-800 hover:text-emerald-800 border border-emerald-200 shadow-lg backdrop-blur-md text-xs font-bold transition-all active:scale-95"
      >
        <MessageSquarePlus className="w-3.5 h-3.5 text-emerald-600" />
        <span>Give Feedback</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeModal}
            className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/45 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0, y: 16 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0, y: 16 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              onClick={e => e.stopPropagation()}
              className="bg-white/95 backdrop-blur-2xl rounded-3xl shadow-2xl border border-white max-w-md w-full overflow-hidden"
            >
              <div className="bg-gradient-to-br from-emerald-500 to-teal-600 p-5 text-white relative">
                <button
                  type="button"
                  onClick={closeModal}
                  aria-label="Close feedback modal"
                  className="absolute top-4 right-4 w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
                <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-100 mb-1">
                  TaxGlobe Feedback
                </div>
                <h3 className="text-lg font-extrabold">Share Your Experience</h3>
                <p className="text-xs text-emerald-100 mt-0.5">
                  Report a bug, request a feature, or help us improve.
                </p>
              </div>

              <div className="p-6">
                {submitted ? (
                  <div className="text-center py-4 space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                      <CheckCircle2 className="w-7 h-7" />
                    </div>
                    <h4 className="text-base font-extrabold text-gray-900">Feedback Saved!</h4>
                    <p className="text-xs text-gray-500">
                      Thank you — your feedback has been recorded for the TaxGlobe team.
                    </p>
                    <button
                      type="button"
                      onClick={closeModal}
                      className="btn-primary py-2 px-6 text-xs"
                    >
                      Done
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-4">
                    {error && (
                      <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                        {error}
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-2">
                        Rate Your Experience *
                      </label>
                      <div className="flex items-center gap-1.5">
                        {[1, 2, 3, 4, 5].map(star => (
                          <button
                            key={star}
                            type="button"
                            onMouseEnter={() => setHoverRating(star)}
                            onMouseLeave={() => setHoverRating(0)}
                            onClick={() => setRating(star)}
                            aria-label={`Rate ${star} star${star === 1 ? '' : 's'}`}
                            className="p-1.5 rounded-xl hover:bg-amber-50 transition-colors"
                          >
                            <Star
                              className={`w-7 h-7 transition-colors ${
                                star <= activeStars
                                  ? 'text-amber-400 fill-amber-400'
                                  : 'text-gray-300'
                              }`}
                            />
                          </button>
                        ))}
                        <span className="ml-2 text-xs font-bold text-gray-500">
                          {rating}/5
                        </span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1.5">
                        Category *
                      </label>
                      <select
                        value={category}
                        onChange={e => setCategory(e.target.value)}
                        className="input-field py-2.5 text-sm font-semibold"
                      >
                        {CATEGORIES.map(cat => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1.5">
                        Comment *
                      </label>
                      <textarea
                        rows={4}
                        required
                        maxLength={2000}
                        placeholder="Write your feedback here..."
                        value={comment}
                        onChange={e => setComment(e.target.value)}
                        className="input-field py-2.5 text-sm resize-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1.5">
                        Name (Optional)
                      </label>
                      <input
                        type="text"
                        maxLength={120}
                        placeholder="Enter your name"
                        value={name}
                        onChange={e => setName(e.target.value)}
                        className="input-field py-2.5 text-sm"
                      />
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={closeModal}
                        className="px-4 py-2 rounded-xl text-xs font-semibold text-gray-600 hover:bg-gray-100 transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={loading}
                        className="btn-primary py-2.5 px-5 text-xs flex items-center gap-1.5 disabled:opacity-60"
                      >
                        {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                        Submit Feedback
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
