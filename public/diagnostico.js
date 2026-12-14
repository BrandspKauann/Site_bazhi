(() => {
  let dialog;
  let trigger;
  let pending = false;
  let completed = false;
  let requestId;
  let measuredRequestId;

  function createDialog() {
    const element = document.createElement('dialog');
    element.className = 'bazhi-diagnostico';
    element.setAttribute('aria-labelledby', 'bz-diag-title');
    element.innerHTML = `
      <div class="bz-diag-card">
        <button type="button" class="bz-diag-close" aria-label="Fechar diagnóstico">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m6 6 12 12M18 6 6 18"/></svg>
        </button>
        <section class="bz-diag-entry">
          <div class="bz-diag-stripe" aria-hidden="true"><i></i><i></i><i></i></div>
          <h2 id="bz-diag-title">Quanto você vai economizar?</h2>
          <p>Deixe seu contato. No diagnóstico gratuito, a Bazhi calcula em quantos meses seu sistema se paga.</p>
          <form class="bz-diag-form">
            <div class="bz-diag-pair">
              <label for="bz-diag-nome">Nome
                <input id="bz-diag-nome" name="nome" autocomplete="name" maxlength="100" required>
              </label>
              <label for="bz-diag-empresa">Empresa
                <input id="bz-diag-empresa" name="empresa" autocomplete="organization" maxlength="140" required>
              </label>
            </div>
            <label for="bz-diag-email">E-mail
              <input id="bz-diag-email" type="email" name="email" autocomplete="email" maxlength="254" required>
            </label>
            <label for="bz-diag-celular">Telefone celular
              <input id="bz-diag-celular" name="celular" type="tel" autocomplete="tel" maxlength="30" placeholder="(11) 99999-9999" required>
            </label>
            <label for="bz-diag-dor">Qual sua maior dor?
              <select id="bz-diag-dor" name="dor" required>
                <option value="" disabled selected>Selecione uma opção</option>
                <option>Dependência com ferramentas e agências</option>
                <option>Alto custo com ferramentas</option>
                <option>Falta de personalização</option>
                <option>Outro</option>
              </select>
            </label>
            <div class="bz-diag-error" role="alert" hidden></div>
            <button type="submit" class="bz-diag-action">
              <span>Quero meu diagnóstico gratuito</span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6"/></svg>
            </button>
          </form>
        </section>
        <section class="bz-diag-success" hidden>
          <div class="bz-diag-done-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m5 12 4 4 10-10"/></svg>
          </div>
          <h2 id="bz-diag-success-title" tabindex="-1">Obrigado pelo contato!</h2>
          <p>Recebemos sua solicitação. Em breve, entraremos em contato para conversar sobre seu diagnóstico.</p>
          <button type="button" class="bz-diag-action bz-diag-done">Concluir</button>
        </section>
      </div>`;
    document.body.append(element);
    element.querySelector('.bz-diag-close').addEventListener('click', () => element.close());
    element.querySelector('.bz-diag-done').addEventListener('click', () => element.close());
    element.addEventListener('click', event => {
      if (event.target !== element) return;
      const rect = element.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) {
        element.close();
      }
    });
    element.addEventListener('close', () => {
      if (element.open) return;
      if (onFormRoute()) {
        if (history.state?.bazhiFormEntry) history.back();
        else history.replaceState(null, '', '/' + location.search);
      }
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    });
    const form = element.querySelector('form');
    form.addEventListener('input', event => {
      if (typeof event.target.setCustomValidity === 'function') event.target.setCustomValidity('');
      element.querySelector('.bz-diag-error').hidden = true;
    });
    form.addEventListener('invalid', event => {
      if (event.target.validity.valueMissing) event.target.setCustomValidity('Preencha este campo.');
      else if (event.target.validity.typeMismatch) event.target.setCustomValidity('Informe um e-mail válido.');
    }, true);
    form.addEventListener('submit', submitRequest);
    return element;
  }

  async function submitRequest(event) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const alert = form.querySelector('.bz-diag-error');
    const button = form.querySelector('button[type="submit"]');
    const label = button.querySelector('span');
    const fields = Object.fromEntries(new FormData(form));
    for (const name of ['nome', 'empresa', 'email']) {
      if (!fields[name].trim()) {
        const input = form.elements.namedItem(name);
        input.setCustomValidity('Preencha este campo.');
        input.reportValidity();
        return;
      }
    }
    pending = true;
    form.setAttribute('aria-busy', 'true');
    button.disabled = true;
    label.textContent = 'Enviando…';
    alert.hidden = true;
    try {
      requestId ??= crypto.randomUUID();
      const response = await fetch('/api/diagnosticos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...fields, id: requestId })
      });
      const result = await response.json();
      if (!response.ok || result.id !== requestId) {
        if (response.status === 409) requestId = undefined;
        alert.textContent = result.erro || 'Falha ao registrar o pedido. Tente novamente.';
        alert.hidden = false;
        if (result.campo) form.elements.namedItem(result.campo)?.focus();
        return;
      }
      completed = true;
      if (typeof window.oaiq === 'function' && measuredRequestId !== requestId) {
        try {
          window.oaiq("measure", "registration_completed", { type: "customer_action" });
          measuredRequestId = requestId;
        } catch {
          // A tracking failure must not interrupt a successful submission.
        }
      }
      form.reset();
      dialog.querySelector('.bz-diag-entry').hidden = true;
      dialog.querySelector('.bz-diag-success').hidden = false;
      dialog.setAttribute('aria-labelledby', 'bz-diag-success-title');
      if (dialog.open) dialog.querySelector('#bz-diag-success-title').focus();
    } catch {
      alert.textContent = 'Falha na conexão. Confira se o site está disponível e tente novamente.';
      alert.hidden = false;
    } finally {
      pending = false;
      form.removeAttribute('aria-busy');
      button.disabled = false;
      label.textContent = 'Quero meu diagnóstico gratuito';
    }
  }

  const onFormRoute = () => /^\/formulario\/?$/.test(location.pathname);
  const directEntry = onFormRoute();
  let automaticHandled = directEntry;
  let automaticTimer;
  const watchedVideos = new WeakSet();

  function cancelAutomaticPrompt() {
    automaticHandled = true;
    clearTimeout(automaticTimer);
  }

  function openDiagnostic(source) {
    trigger = source;
    if (!onFormRoute()) {
      history.pushState({ bazhiFormEntry: true }, '', '/formulario' + location.search);
    }
    syncDialog();
  }

  function openAutomaticPrompt() {
    if (automaticHandled || Array.from(document.querySelectorAll('.bz-video-player video'))
      .some(video => watchedVideos.has(video) && !video.ended && !video.error)) return;
    cancelAutomaticPrompt();
    if (pending || completed || dialog?.open || onFormRoute()) return;
    openDiagnostic(document.activeElement);
  }

  function syncDialog() {
    if (!onFormRoute()) {
      if (dialog?.open) dialog.close();
      // A refreshed form uses the home as its backdrop.
      if (directEntry && location.pathname !== '/') location.reload();
      return;
    }
    dialog ??= createDialog();
    if (dialog.open) return;
    if (completed) {
      completed = false;
      requestId = undefined;
      dialog.querySelector('.bz-diag-success').hidden = true;
      dialog.querySelector('.bz-diag-entry').hidden = false;
      dialog.setAttribute('aria-labelledby', 'bz-diag-title');
    }
    cancelAutomaticPrompt();
    dialog.showModal();
    dialog.querySelector('[name="nome"]').focus({ preventScroll: true });
  }

  document.addEventListener('click', event => {
    const source = event.target.closest?.('[data-diagnostico]');
    if (!source) return;
    event.preventDefault();
    openDiagnostic(source);
  });

  // Starting the presentation replaces the timer with its end-of-video prompt.
  document.addEventListener('click', event => {
    const video = event.target.closest?.('.bz-video-play')?.closest('.bz-video-player')?.querySelector('video');
    if (!automaticHandled && video) {
      clearTimeout(automaticTimer);
      watchedVideos.add(video);
    }
  }, true);
  document.addEventListener('play', event => {
    const video = event.target;
    if (automaticHandled || !video.matches?.('.bz-video-player video')) return;
    clearTimeout(automaticTimer);
    watchedVideos.add(video);
  }, true);
  document.addEventListener('ended', event => {
    if (watchedVideos.has(event.target)) openAutomaticPrompt();
  }, true);

  window.addEventListener('popstate', syncDialog);
  if (directEntry) syncDialog();
  else automaticTimer = setTimeout(openAutomaticPrompt, 6000);
})();
