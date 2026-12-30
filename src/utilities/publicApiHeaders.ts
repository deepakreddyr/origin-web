// Headers the browser sends on every API call (see useAxiosFetch). Server-side fetches in getServerSideProps
// must send them too: without `delivery-type` / `mm-device-type` the backend returns a different catalogue
// (e.g. shop-all lists only some categories), so the server HTML would not match what the visitor's call returns.
export const PUBLIC_API_HEADERS: Record<string, string> = {
  Accept: 'application/json',
  'mm-device-type': 'web',
  'mm-build-version': '1.0.0',
  'delivery-type': 'instant'
};
