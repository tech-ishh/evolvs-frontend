
const API_BASE_URL = import.meta.env?.VITE_API_BASE_URL;
const TOKEN_KEY = "evolv_auth_token";
import { forceLogout } from './sessionService.js';
import { unwrapProfile } from './profileFetch.js';

const getToken = () =>
  localStorage.getItem(TOKEN_KEY) ||
  sessionStorage.getItem(TOKEN_KEY);

export const getProfile = {
  async getProfile() {
    const token = getToken();

    const response = await fetch(`${API_BASE_URL}/api/profile`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    if (response.status === 401 && token) {
      forceLogout();
    }

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
      const error = new Error(
        result?.message || `Failed to fetch profile (${response.status})`
      );
      error.status = response.status;
      error.payload = result;
      throw error;
    }

    // Support common backend response formats.
    return unwrapProfile(result);
  },
};

export default getProfile;
