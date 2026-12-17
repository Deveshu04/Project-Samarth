const GEMINI = 'gemini_api_key';
const DATA_GOV = 'data_gov_api_key';

// Read on every call so keys entered in the UI take effect without a reload.
export const getGeminiKey = () =>
  localStorage.getItem(GEMINI) || import.meta.env.VITE_GEMINI_API_KEY || '';

export const getDataGovKey = () =>
  localStorage.getItem(DATA_GOV) || import.meta.env.VITE_DATA_GOV_API_KEY || '';

export const isLiveMode = () => Boolean(getGeminiKey() && getDataGovKey());

export function saveKeys(geminiKey: string, dataGovKey: string) {
  localStorage.setItem(GEMINI, geminiKey.trim());
  localStorage.setItem(DATA_GOV, dataGovKey.trim());
}

export function clearKeys() {
  localStorage.removeItem(GEMINI);
  localStorage.removeItem(DATA_GOV);
}
