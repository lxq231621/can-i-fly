/* Shared helpers. User-provided content stays in memory and is never transmitted. */
(() => {
  const english = document.documentElement.lang === 'en';
  const toast = document.querySelector('.toast');
  let timer;
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); announce(english ? 'Copied to clipboard' : '已复制到剪贴板'); return true; }
    catch (error) {
      try {
        const temporary = document.createElement('textarea'); temporary.value = text; temporary.readOnly = true;
        temporary.style.position = 'fixed'; temporary.style.opacity = '0'; document.body.append(temporary); temporary.select();
        const copied = document.execCommand('copy'); temporary.remove(); announce(copied ? (english ? 'Copied to clipboard' : '已复制到剪贴板') : (english ? 'Copy failed — please select the text' : '复制失败，请手动选择文字')); return copied;
      } catch (fallbackError) { announce(english ? 'Copy failed — please select the text' : '复制失败，请手动选择文字'); return false; }
    }
  }
  function announce(message) { if (!toast) return; toast.textContent = message; toast.classList.add('is-visible'); window.clearTimeout(timer); timer = window.setTimeout(() => toast.classList.remove('is-visible'), 2100); }
  document.querySelectorAll('[data-year]').forEach((node) => { node.textContent = String(new Date().getFullYear()); });
  window.LocalKit = Object.freeze({ copy, announce });
})();
