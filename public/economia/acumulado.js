const statement = document.querySelector('.eco-statement');
if (statement && 'IntersectionObserver' in window && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
  const observer = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) {
      statement.classList.add('is-playing');
      observer.disconnect();
    }
  }, { threshold: .26 });
  observer.observe(statement);
}
