import { useCallback, useEffect, useState } from 'react';
import { fetchActiveSurvey } from './services/surveyApi';
import { ActiveSurvey } from './types';
import { getRenderableQuestions } from './utils';

const dismissedKey = (orderId: string | number) => `survey_dismissed_${orderId}`;

const readDismissed = (orderId: string | number) => {
  try {
    return sessionStorage.getItem(dismissedKey(orderId)) === '1';
  } catch {
    return false;
  }
};

const writeDismissed = (orderId: string | number) => {
  try {
    sessionStorage.setItem(dismissedKey(orderId), '1');
  } catch {}
};

/**
 * Loads the active survey once the order is delivered, auto-opens it once per
 * order per session, and lets the "Drop a review" card reopen it later.
 */
export const useOrderSurvey = (orderId: string | number | undefined, status: string | undefined) => {
  const [survey, setSurvey] = useState<ActiveSurvey | null>(null);
  const [open, setOpen] = useState(false);
  const delivered = status?.toLowerCase() === 'delivered';

  useEffect(() => {
    if (!orderId || !delivered) {
      setSurvey(null);
      setOpen(false);
      return;
    }
    let cancelled = false;
    fetchActiveSurvey()
      .then((data) => {
        if (cancelled) return;
        if (!data || getRenderableQuestions(data.survey).length === 0) {
          setSurvey(null);
          return;
        }
        setSurvey(data);
        if (!readDismissed(orderId)) setOpen(true);
      })
      .catch(() => {
        if (!cancelled) setSurvey(null);
      });
    return () => {
      cancelled = true;
    };
  }, [orderId, delivered]);

  const openPopup = useCallback(() => setOpen(true), []);

  const closePopup = useCallback(() => {
    setOpen(false);
    if (orderId) writeDismissed(orderId);
  }, [orderId]);

  const markSubmitted = useCallback(() => {
    setOpen(false);
    setSurvey(null);
  }, []);

  return { survey, open, openPopup, closePopup, markSubmitted };
};
