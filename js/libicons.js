// লাইব্রেরির বিভাগ আইকন (নিজেদের আঁকা SVG)
(() => {
  const ink = '#1c2340', blue = '#4a86f0', soft = '#bcd6ff', gold = '#f6b23c', red = '#e8476f';
  const s = body => `<svg viewBox="0 0 64 64" fill="none" stroke="${ink}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  const LIB_ICONS = {
    ayat: s(`<path d="M8 18c9-3 17-2 24 4 7-6 15-7 24-4v22c-9-3-17-2-24 4-7-6-15-7-24-4z" fill="${soft}"/><path d="M32 22v22"/><path d="M16 44l32 12M48 44L16 56" stroke="${blue}" stroke-width="4"/>`),
    ruqyah: s(`<rect x="23" y="8" width="18" height="28" rx="9" fill="${blue}"/><path d="M16 28c0 21 32 21 32 0" stroke="${gold}" stroke-width="4"/><path d="M32 44v10M22 56h20"/><path d="M26 17h12M26 24h12" stroke="#fff"/>`),
    hijama: s(`<path d="M14 52V32c0-24 36-24 36 0v20z" fill="${soft}"/><path d="M18 52c2-16 26-16 28 0z" fill="${red}" stroke="none"/><path d="M32 14V6M27 6h10"/><path d="M10 54h44" stroke-width="4"/>`),
    protection: s(`<path d="M32 6l22 8v16c0 14-10 23-22 28C20 53 10 44 10 30V14z" fill="${blue}"/><path d="M32 6v52c12-5 22-14 22-28V14z" fill="${soft}"/>`),
    audio: s(`<path d="M10 40v-8c0-30 44-30 44 0v8" stroke="${blue}" stroke-width="5"/><rect x="8" y="36" width="12" height="18" rx="5" fill="${soft}"/><rect x="44" y="36" width="12" height="18" rx="5" fill="${soft}"/><path d="M27 40v10M32 34v22M37 40v10" stroke="${gold}"/>`),
    masail: s(`<path d="M6 12h32v24H20l-10 8v-8H6z" fill="${blue}"/><path d="M26 30h32v20h-4v8l-10-8H26z" fill="${soft}"/><path d="M17 20c2-6 12-4 9 2-2 3-4 3-4 6M22 31v.5" stroke="#fff"/>`),
    dua: s(`<path d="M30 56V30c0-6-7-6-8 0l-3 14-8-6c-4-2-7 2-4 6l11 16M34 56V30c0-6 7-6 8 0l3 14 8-6c4-2 7 2 4 6L46 60" fill="${soft}"/><path d="M37 8a9 9 0 1 1-12 11 8 8 0 0 0 12-11z" fill="${gold}"/>`),
    misc: s(`<rect x="10" y="10" width="19" height="19" rx="5" fill="${blue}"/><rect x="35" y="10" width="19" height="19" rx="9.5" fill="${gold}"/><rect x="10" y="35" width="19" height="19" rx="9.5" fill="${soft}"/><rect x="35" y="35" width="19" height="19" rx="5" fill="${red}"/>`),
    folder: s(`<path d="M7 16h18l6 7h26v29H7z" fill="${soft}"/><path d="M7 29h50" stroke="${blue}"/>`)
  };
  window.libIcon = name => { const e = document.createElement('span'); e.className = 'lb-ic'; e.innerHTML = LIB_ICONS[name] || LIB_ICONS.folder; return e; };
  document.querySelectorAll('[data-lib]').forEach(x => x.replaceWith(libIcon(x.dataset.lib)));
})();
