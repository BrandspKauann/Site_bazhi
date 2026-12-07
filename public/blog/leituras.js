// Each related reading can still be expanded as native details without dialog support.
const dialog = document.querySelector('.bz-read');
if (dialog && typeof dialog.showModal === 'function') {
  const content = dialog.querySelector('.bz-read-in');
  for (const summary of document.querySelectorAll('.bz-related summary')) {
    summary.addEventListener('click', (event) => {
      event.preventDefault();
      const heading = document.createElement('h2');
      heading.id = 'bz-read-title';
      heading.textContent = summary.querySelector('b').textContent;
      const reading = summary.nextElementSibling.cloneNode(true);
      content.replaceChildren(heading, ...reading.children);
      dialog.showModal();
      dialog.scrollTop = 0;
    });
  }
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
}
