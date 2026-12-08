// Small line icons: <i data-ic="book"></i>
(() => {
  const P = {
    home: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10', book: 'M12 6C10 4 6 4 3 5v14c3-1 7-1 9 1 2-2 6-2 9-1V5c-3-1-7-1-9 1zM12 6v14',
    play: 'M12 3a9 9 0 100 18 9 9 0 000-18zM10 8.5l5.5 3.5-5.5 3.5z', users: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20c0-4 3-6 6.5-6s6.5 2 6.5 6M16 4.5a3.5 3.5 0 010 6.5M18 14.5c2 .8 3.5 2.5 3.5 5.5',
    cert: 'M4 4h16v11H4zM8 8h8M8 11h5M14 15v6l2-1.5 2 1.5v-6', cal: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5', clock: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3 2',
    money: 'M3 7h18v10H3zM12 9.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5zM6 10v4M18 10v4', file: 'M6 3h8l4 4v14H6zM14 3v5h4M9 13h6M9 17h6', audio: 'M4 14v-2a8 8 0 0116 0v2M4 14h4v6H4zM16 14h4v6h-4z',
    heart: 'M12 20s-8-5-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 9c0 6-8 11-8 11z', star: 'M12 3l2.7 5.8 6.3.7-4.7 4.3 1.3 6.2-5.6-3.2L6.4 20l1.3-6.2L3 9.5l6.3-.7z',
    mail: 'M3 6h18v12H3zM3 7l9 7 9-7', phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4c0 1-1 2-2 2C9.700 21 3 14.300 3 6c0-1 1-2 2-2z', pin: 'M12 21s7-6.5 7-12a7 7 0 10-14 0c0 5.500 7 12 7 12zM12 6.500a2.500 2.500 0 100 5 2.500 2.500 0 000-5z',
    chart: 'M4 20V4M4 20h16M8 17v-6M12 17V7M16 17v-9', gear: 'M12 9a3 3 0 100 6 3 3 0 000-6zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
    layout: 'M3 4h18v16H3zM3 9h18M9 9v11', video: 'M3 6h12v12H3zM15 10l6-3v10l-6-3z', check: 'M5 12l5 5 9-10', menu: 'M4 6h16M4 12h16M4 18h16', out: 'M10 4H4v16h6M15 8l4 4-4 4M19 12H9', globe: 'M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c3 3 3 15 0 18-3-3-3-15 0-18'
  };
  window.icon = name => {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ic'); s.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS(s.namespaceURI, 'path'); p.setAttribute('d', P[name] || P.star); s.append(p); return s;
  };
  document.querySelectorAll('[data-ic]').forEach(x => x.append(window.icon(x.dataset.ic)));
})();
