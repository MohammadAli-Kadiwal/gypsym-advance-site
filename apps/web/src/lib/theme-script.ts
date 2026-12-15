export type ThemeMode = 'dark' | 'light' | 'system';

const STORAGE_KEY = 'gypsym_theme';

/**
 * Script injected into <head> to prevent theme flash (FOUC) before hydration.
 */
export function getThemeInitScript(defaultTheme: ThemeMode = 'light'): string {
  const safeDefault =
    defaultTheme === 'dark' || defaultTheme === 'system' ? defaultTheme : 'light';
  return `
(function() {
  try {
    var stored = localStorage.getItem('${STORAGE_KEY}');
    var systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    var defaultSetting = '${safeDefault}';
    try {
      var brandRaw = localStorage.getItem('gypsym_branding_settings');
      if (brandRaw) {
        var parsed = JSON.parse(brandRaw);
        if (parsed.defaultTheme) {
          defaultSetting = parsed.defaultTheme;
        }
      }
    } catch(err) {}

    var active = '${safeDefault === 'dark' ? 'dark' : 'light'}';
    if (stored === 'light') {
      active = 'light';
    } else if (stored === 'dark') {
      active = 'dark';
    } else if (stored === 'system') {
      active = systemDark ? 'dark' : 'light';
    } else if (defaultSetting === 'light') {
      active = 'light';
    } else if (defaultSetting === 'system') {
      active = systemDark ? 'dark' : 'light';
    } else if (defaultSetting === 'dark') {
      active = 'dark';
    }
    document.documentElement.classList.remove('light', 'dark');
    document.documentElement.classList.add(active);
    document.documentElement.style.colorScheme = active;
  } catch (e) {}
})();
`;
}
