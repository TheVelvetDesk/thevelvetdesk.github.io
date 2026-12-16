// The one place to change the support email. Every link marked data-support-email uses it.
// data-support-email="show" also shows the address as the link text.
(() => {
  const SUPPORT_EMAIL = 'velvetdesk@dotmail.com';
  const fill = () => {
    for (const link of document.querySelectorAll('[data-support-email]')) {
      link.href = 'mailto:' + SUPPORT_EMAIL;
      if (link.dataset.supportEmail === 'show') link.textContent = SUPPORT_EMAIL;
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fill);
  else fill();
})();
