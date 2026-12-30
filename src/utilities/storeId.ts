// Which store the visitor's API calls are for. A store comes from the selected address; the standalone
// `store-id` key (set during registration / serviceability checks) only counts for logged-in users.
// Logged-out visitors without a selected address get no store-id, so the API returns the default catalogue.

const parseStoreId = (raw: unknown): string | null => {
  if (raw === null || raw === undefined) return null;
  let value: unknown = raw;
  if (typeof raw === 'string') {
    try {
      value = JSON.parse(raw);
    } catch {
      value = raw;
    }
  }
  if (value === null || value === undefined || value === '' || value === 'null' || value === 'undefined') return null;
  return String(value);
};

export const resolveStoreId = (): string | null => {
  if (typeof window === 'undefined') return null;
  try {
    const selected = localStorage.getItem('selected_address');
    if (selected) {
      const fromAddress = parseStoreId(JSON.parse(selected)?.store_id);
      if (fromAddress) return fromAddress;
    }
  } catch {
    // unreadable selected_address: fall through
  }
  if (!localStorage.getItem('user_token')) return null;
  return parseStoreId(localStorage.getItem('store-id'));
};
