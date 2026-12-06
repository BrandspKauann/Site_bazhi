if ('IntersectionObserver' in window && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
  const arrivals = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('bz-entered');
      observer.unobserve(entry.target);
    }
  }, { threshold: .12 });

  document.querySelectorAll(
    '.shortcut-object, .build-stages > li, .topic-motion'
  ).forEach(element => arrivals.observe(element));
}
