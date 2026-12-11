import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import toast from 'react-hot-toast';
import ProgressRing from './ProgressRing';
import { submitSurvey } from './services/surveyApi';
import { ActiveSurvey, SurveyAnswers } from './types';
import { MAX_TEXT_LENGTH, buildPayload, getQuestionKind, getRenderableQuestions, isAnswered } from './utils';

interface Props {
  survey: ActiveSurvey | null;
  open: boolean;
  onClose: () => void;
  onSubmitted: () => void;
}

const SurveyPopup = ({ survey, open, onClose, onSubmitted }: Props) => {
  const [mounted, setMounted] = useState(false);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<SurveyAnswers>({});
  const [showRequiredHint, setShowRequiredHint] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const questions = useMemo(() => getRenderableQuestions(survey?.survey), [survey]);
  const total = questions.length;
  const question = questions[step];

  useEffect(() => setMounted(true), []);

  // a different survey starts from scratch; closing/reopening keeps answers
  useEffect(() => {
    setStep(0);
    setAnswers({});
    setError('');
    setShowRequiredHint(false);
  }, [survey?.id]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!mounted || !survey || total === 0) return null;

  const kind = question ? getQuestionKind(question) : null;
  const current = question ? answers[question.id] : undefined;
  const isLast = step === total - 1;
  const percent = Math.round((step / total) * 100);
  const blocked = !!question?.required && !isAnswered(question, answers);

  const setSelected = (optionId: number) => {
    if (!question) return;
    setShowRequiredHint(false);
    setAnswers((prev) => {
      const old = prev[question.id]?.selected ?? [];
      const selected =
        kind === 'multiple'
          ? old.includes(optionId)
            ? old.filter((id) => id !== optionId)
            : [...old, optionId]
          : [optionId];
      return { ...prev, [question.id]: { text: '', selected } };
    });
  };

  const setText = (text: string) => {
    if (!question) return;
    setShowRequiredHint(false);
    setAnswers((prev) => ({
      ...prev,
      [question.id]: { selected: [], text: text.slice(0, MAX_TEXT_LENGTH) }
    }));
  };

  const goNext = () => {
    if (blocked) return setShowRequiredHint(true);
    setShowRequiredHint(false);
    setStep((s) => Math.min(s + 1, total - 1));
  };

  const goPrev = () => {
    setShowRequiredHint(false);
    setStep((s) => Math.max(s - 1, 0));
  };

  const payload = buildPayload(questions, answers);

  const handleSubmit = async () => {
    if (blocked) return setShowRequiredHint(true);
    if (submitting || payload.length === 0) return;
    setSubmitting(true);
    setError('');
    try {
      await submitSurvey(survey.id, payload);
      toast.success('Thanks for your feedback!');
      onSubmitted();
    } catch (e: any) {
      setError(e?.message || 'Could not submit your review. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[1000] flex items-end justify-center bg-black/50"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            className="relative w-full max-w-[520px] rounded-t-[28px] bg-white px-5 pb-6 pt-16 shadow-xl"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white p-1">
              <ProgressRing percent={percent} />
            </div>
            <button type="button" onClick={onClose} className="absolute right-5 top-5 text-sm text-gray-500">
              close
            </button>

            <p className="mt-2 text-xs text-gray-500">
              Question {step + 1} of {total}
              {question?.required ? <span className="text-red-500"> *</span> : null}
            </p>
            <h3 className="mb-3 text-lg font-semibold text-[#1b1f1d]">{question.question}</h3>

            <div className="max-h-[38vh] overflow-y-auto">
              {kind === 'text' ? (
                <div>
                  <textarea
                    value={current?.text ?? ''}
                    maxLength={MAX_TEXT_LENGTH}
                    onChange={(e) => setText(e.target.value)}
                    placeholder={question.placeholder || 'Share your experience...'}
                    className="h-28 w-full resize-none rounded-xl border border-gray-300 p-3 text-sm outline-none focus:border-[#2E8B4A]"
                  />
                  <p className="mt-1 text-right text-xs text-gray-400">
                    {(current?.text ?? '').length} / {MAX_TEXT_LENGTH.toLocaleString()}
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-2" role={kind === 'multiple' ? 'group' : 'radiogroup'}>
                  {question.options?.map((opt) => {
                    const checked = current?.selected.includes(opt.id) ?? false;
                    return (
                      <label
                        key={opt.id}
                        className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm ${
                          checked ? 'border-[#2E8B4A] bg-[#F1F8F3]' : 'border-gray-300'
                        }`}
                      >
                        <input
                          type={kind === 'multiple' ? 'checkbox' : 'radio'}
                          name={`survey-q-${question.id}`}
                          checked={checked}
                          onChange={() => setSelected(opt.id)}
                          className="h-4 w-4 accent-[#2E8B4A]"
                        />
                        {opt.option}
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            {showRequiredHint && <p className="mt-2 text-xs text-red-500">This question is required.</p>}
            {error && <p className="mt-2 text-xs text-red-500">{error}</p>}

            <div className="mt-4 flex gap-3">
              {step > 0 && (
                <button
                  type="button"
                  onClick={goPrev}
                  disabled={submitting}
                  className="flex-1 rounded-full border border-gray-300 py-3 text-sm font-semibold text-[#1b1f1d]"
                >
                  ‹ Previous
                </button>
              )}
              <button
                type="button"
                onClick={isLast ? handleSubmit : goNext}
                disabled={submitting || (isLast && payload.length === 0)}
                className="flex-[1.6] rounded-full bg-[#1b1f1d] py-3 text-sm font-semibold text-white disabled:opacity-50"
              >
                {isLast ? (submitting ? 'Submitting...' : 'Submit') : 'Next'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};

export default SurveyPopup;
