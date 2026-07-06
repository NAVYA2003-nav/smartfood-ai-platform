import { createSlice } from '@reduxjs/toolkit';

const THEME_KEY = 'sf_theme';

const getInitialTheme = () => {
  if (typeof window === 'undefined') return 'light';
  const stored = localStorage.getItem(THEME_KEY);
  if (stored === 'light' || stored === 'dark') return stored;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

const applyThemeClass = (theme) => {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('dark', theme === 'dark');
};

const initialTheme = getInitialTheme();
applyThemeClass(initialTheme);

const LANG_KEY = 'sf_language';

const initialState = {
  theme: initialTheme,
  isMobileNavOpen: false,
  language: localStorage.getItem(LANG_KEY) || 'en',
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toggleTheme: (state) => {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      localStorage.setItem(THEME_KEY, state.theme);
      applyThemeClass(state.theme);
    },
    setTheme: (state, action) => {
      state.theme = action.payload;
      localStorage.setItem(THEME_KEY, state.theme);
      applyThemeClass(state.theme);
    },
    toggleMobileNav: (state) => {
      state.isMobileNavOpen = !state.isMobileNavOpen;
    },
    closeMobileNav: (state) => {
      state.isMobileNavOpen = false;
    },
    setLanguage: (state, action) => {
      state.language = action.payload;
      localStorage.setItem(LANG_KEY, action.payload);
    },
  },
});

export const { toggleTheme, setTheme, toggleMobileNav, closeMobileNav, setLanguage } = uiSlice.actions;
export default uiSlice.reducer;
