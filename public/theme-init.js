// Pre-paint theme boot (external file: inline scripts are blocked by CSP).
(function () {
  try {
    var saved = localStorage.getItem('roxr-theme');
    var theme = saved === 'dark' || saved === 'light'
      ? saved
      : (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    document.documentElement.dataset.roxrTheme = theme;
    document.documentElement.style.colorScheme = theme;
  } catch (e) { /* default light tokens apply */ }
})();
