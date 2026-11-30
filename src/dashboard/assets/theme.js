// A remembered choice wins over the setting of the system. Runs before the page is painted.
try {
  const saved = localStorage.getItem('theme');
  if (saved === 'light' || saved === 'dark') {
    document.documentElement.dataset.theme = saved;
  }
} catch {
  // storage can be blocked; the system setting is used then
}
