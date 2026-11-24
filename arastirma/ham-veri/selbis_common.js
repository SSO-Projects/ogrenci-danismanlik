// XSS Koruması: HTML escape yardımcısı (Güvenlik)
function escHtml(str) {
    if (!str) return '';
    return String(str).replace(/&/g,'&amp;')
                      .replace(/</g,'&lt;')
                      .replace(/>/g,'&gt;')
                      .replace(/"/g,'&quot;')
                      .replace(/'/g,'&#39;');
}
window.escapeHtml = escHtml;
window.escHtml = escHtml;

function hidePreloader() {
  const loaderBar = document.getElementById('topLoader');

  if (loaderBar) {
    loaderBar.style.width = '100%';
    setTimeout(() => { loaderBar.style.opacity = '0'; }, 150);
  }
}

// Skript sayfa sonunda yüklendiği için doğrudan ateşleyebiliriz
hidePreloader();

// bfcache (Geri tuşu) durumunda animasyonu gizle
window.addEventListener('pageshow', (event) => {
  if (event.persisted) {
    hidePreloader();
  }
});

// Güvenlik zaman aşımı: Animasyon hiçbir şekilde takılı kalmasın (2 sn)
setTimeout(hidePreloader, 2000);

// Sayfa geçişlerinde göster
window.addEventListener('beforeunload', () => {
  const loaderBar = document.getElementById('topLoader');
  if (loaderBar) {
    loaderBar.style.opacity = '1';
    loaderBar.style.width = '70%';
  }
});

// Global Toast Bildirimi (Modern & Glassmorphism)
function showToast(title, desc, type = 'info') {
  let container = document.querySelector(".toast-container");
  if (!container) {
    container = document.createElement("div");
    container.className = "toast-container";
    document.body.appendChild(container);
  }

  const toast = document.createElement("div");
  toast.className = "toast-msg show";
  toast.style.zIndex = "10050";

  let iconSvg = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>';
  let iconBg = 'var(--color-primary-light)';
  let iconColor = 'var(--selcuk-blue)';

  if (type === 'warning' || type === 'warn') {
    iconSvg = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>';
    iconBg = '#fffbeb';
    iconColor = '#d97706';
  } else if (type === 'error' || type === 'danger') {
    iconSvg = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>';
    iconBg = '#fef2f2';
    iconColor = '#ef4444';
  } else if (type === 'success') {
    iconSvg = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';
    iconBg = '#f0fdf4';
    iconColor = '#16a34a';
  }

  const safeEsc = typeof escHtml === 'function' ? escHtml : (s => s);

  toast.innerHTML = `
    <div class="toast-icon" style="background-color: ${iconBg}; color: ${iconColor};">
      ${iconSvg}
    </div>
    <div class="toast-content">
      <div class="toast-title" style="color: ${iconColor};">${safeEsc(title)}</div>
      <div class="toast-desc">${safeEsc(desc)}</div>
    </div>
    <button class="toast-close" title="Kapat" onclick="this.parentElement.classList.remove('show'); setTimeout(() => this.parentElement.remove(), 500);">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
    </button>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    if (toast.parentNode) {
      toast.classList.remove("show");
      setTimeout(() => toast.remove(), 500);
    }
  }, 4000);
}

window.showToast = showToast;

