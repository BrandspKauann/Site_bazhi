// Contentsquare tracking, loaded once per page.
(() => {
  const src = 'https://t.contentsquare.net/uxa/189856d5c2b57.js';
  if (document.querySelector('script[src="' + src + '"]')) return;
  window._uxa = window._uxa || [];
  const script = document.createElement('script');
  script.async = true;
  script.src = src;
  document.head.appendChild(script);
})();

// No Chrome para Android, priorize o WhatsApp Messenger em aparelhos com os dois apps.
if (/Android/i.test(navigator.userAgent) && /Chrome\//.test(navigator.userAgent) && !/; wv\)/.test(navigator.userAgent)) {
  document.querySelectorAll('a.whatsapp-float').forEach(link => {
    const fallback = link.href;
    const message = new URL(fallback).searchParams.get('text') || '';
    link.href = 'intent://send?phone=5511961358267&text=' + encodeURIComponent(message)
      + '#Intent;scheme=whatsapp;package=com.whatsapp;S.browser_fallback_url='
      + encodeURIComponent(fallback) + ';end';
  });
}

const menuButton = document.querySelector('.menu-toggle');
const mainNav = document.querySelector('.hero-nav');
function setNavigation(open) {
  mainNav.classList.toggle('open', open);
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');

}
menuButton.addEventListener('click', () => setNavigation(!mainNav.classList.contains('open')));

mainNav.addEventListener('click', event => {
  const link = event.target.closest('a[href]');
  if (link) {
    setNavigation(false);
  }
});
document.addEventListener('click', event => {
  if (event.target.closest('dialog')) return;

  if (!mainNav.contains(event.target) && !menuButton.contains(event.target)) setNavigation(false);
});

document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || document.querySelector('dialog[open]')) return;
  if (mainNav.classList.contains('open')) {
    setNavigation(false);
    menuButton.focus();
  }
});
matchMedia('(max-width: 900px)').addEventListener('change', () => setNavigation(false));

const shortcutExamples = document.querySelector('.shortcut-examples');
const shortcutCaption = document.querySelector('[data-shortcut-caption]');

if (shortcutExamples && shortcutCaption) {
  const choices = [...shortcutExamples.querySelectorAll('details')];

  function updateCaption() {
    const selected = choices.find(choice => choice.open);
    shortcutCaption.closest('figcaption').hidden = !selected;
    shortcutCaption.textContent = selected?.dataset.shortcut ?? '';
  }

  function openLinkedExample(hash) {
    const choice = choices.find(item => item.id && '#' + item.id === hash);
    if (choice) choice.open = true;
  }

  for (const choice of choices) choice.addEventListener('toggle', updateCaption);
  window.addEventListener('hashchange', () => openLinkedExample(location.hash));
  openLinkedExample(location.hash);
  updateCaption();
}

const exampleChart = document.getElementById('bz-exemplo');
if (exampleChart && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const chartObserver = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) {
      exampleChart.classList.add('in-view');
      chartObserver.disconnect();
    }
  }, { threshold: 0.15 });
  chartObserver.observe(exampleChart);
}

const siteBar = document.querySelector('.site-bar');
function updateBarBackground() {
  siteBar.classList.toggle('is-scrolled', window.scrollY > 2);
}
window.addEventListener('scroll', updateBarBackground, { passive: true });
updateBarBackground();
