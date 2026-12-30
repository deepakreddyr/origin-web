import axios from 'axios';
import { header } from '../request';
import { resolveStoreId } from '../storeId';

export const axiosFetch = async (url: string, data: any, method: string, additionalHeaders: any) => {
  let locationHeaders: Record<string, any> = {};
  if (typeof window !== 'undefined') {
    const selectedAddress = localStorage.getItem('selected_address');

    if (selectedAddress) {
      try {
        const parsed = JSON.parse(selectedAddress);
        locationHeaders = { latitude: parsed.latitude, longitude: parsed.longitude };
      } catch (e) {
        console.error('Error parsing selected_address', e);
      }
    }

    // No store-id for logged-out visitors without a selected address (the API returns the default catalogue)
    const storeId = resolveStoreId();
    if (storeId) locationHeaders['store-id'] = storeId;
  }

  try {
    const response = await axios({
      url: url,
      method: method,
      data: data,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'mm-build-version': '1.0.0',
        'mm-device-type': 'web',
        'delivery-type': 'instant',
        ...locationHeaders,
        ...additionalHeaders
      }
    });

    return { ...response, status: response?.status };
  } catch (error: any) {
    return {
      ...error.response?.data,
      status: error.response?.status,
      success: false
    };
  }
};
