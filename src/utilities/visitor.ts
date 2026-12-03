import { v4 as uuidv4 } from 'uuid';

const VISITOR_KEY = 'origin_visitor_id';

/**
 * Random, anonymous id for this browser. It carries no creator data; the backend uses it to
 * remember which creator link this visitor opened and to move that onto their account at login.
 */
export function getVisitorId(): string | null {
  if (typeof window === 'undefined') return null;

  try {
    let visitorId = localStorage.getItem(VISITOR_KEY);
    if (!visitorId) {
      visitorId = uuidv4();
      localStorage.setItem(VISITOR_KEY, visitorId);
    }
    return visitorId;
  } catch {
    return null;
  }
}
