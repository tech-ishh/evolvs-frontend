import { useState, useEffect } from 'react';

// image names = file names in the public folder (without .png)
export const THEMES = [
  { id: 'developer', label: 'Developer', color: '#F5F7FD', mobile: 'developer', desktop: 'coding' },
  { id: 'music', label: 'Music', color: '#FDF5F9', mobile: 'music', desktop: 'musian' },
  { id: 'photography', label: 'Photography', color: '#F3F9F4', mobile: 'photography', desktop: 'photographer' },
  { id: 'book', label: 'Book', color: '#F9F6F0', mobile: 'book', desktop: 'writer' },
  { id: 'maths', label: 'Maths', color: '#F7F4FB', mobile: 'maths', desktop: 'mathematics' },
  { id: 'economics', label: 'Economics', color: '#F4F7FC', mobile: 'economics', desktop: 'economic' },
  { id: 'science', label: 'Science', color: '#F2F9F9', mobile: 'science', desktop: null },
  { id: 'artist', label: 'Artist', color: '#F8F5FC', mobile: 'artist', desktop: 'art' },
];

const src = (name) => `/${name}.png`;

export const mobileSrc = (id) => {
  const theme = THEMES.find((t) => t.id === id);
  return theme ? src(theme.mobile) : '';
};

// CSS variables for the selected theme (null = default background)
export function wallStyle(themeId) {
  const theme = THEMES.find((t) => t.id === themeId);
  if (!theme) return null;
  const mobile = src(theme.mobile);
  const desktop = theme.desktop ? src(theme.desktop) : mobile;
  return {
    '--wall-color': theme.color,
    '--wall-desktop': `url("${desktop}")`,
    '--wall-mobile': `url("${mobile}")`,
    // no landscape image: tile the portrait one so it is not zoomed in
    '--wall-size': theme.desktop ? 'cover' : '520px auto',
    '--wall-repeat': theme.desktop ? 'no-repeat' : 'repeat',
  };
}

// remembers the choice in this browser, separately for each logged-in user
export function useChatTheme(userId) {
  const key = `mp-theme-${userId ?? 'guest'}`;
  const [themeId, setThemeId] = useState(() => {
    try { return localStorage.getItem(key) || ''; } catch { return ''; }
  });

  useEffect(() => {
    try { localStorage.setItem(key, themeId); } catch { /* ignore */ }
  }, [key, themeId]);

  return [themeId, setThemeId];
}
