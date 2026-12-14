(() => {
  let dialog;
  let trigger;
  let pending = false;
  let completed = false;
  let requestId;
  let measuredRequestId;

  for (const label of document.querySelectorAll('.header-diagnostic[data-diagnostico] span')) {
    if (label.textContent.trim() === 'Diagnóstico de Redução de Custo') label.textContent = 'Cotação Online';
  }
  const calculadora = import('/cotacao.mjs').catch(() => null);
  const escolha = { produto: 'empresa', meses: 0, anos: 5, infraCentavos: 0 };
  const seta = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6"/></svg>';
  const compacto = centavos => (centavos / 100).toLocaleString('pt-BR', {
    style: 'currency', currency: 'BRL', maximumFractionDigits: 0, minimumFractionDigits: 0
  });

  // Cada linha do empresarial acompanha a mesma ferramenta da tabela de referência.
  const recursos = {
    empresa: [
      ['CRM completo', 'Funil, WhatsApp e usuários ilimitados', 'CRM e WhatsApp'],
      ['E-mail marketing', 'Campanhas, prospecção e envios automáticos'],
      ['Automação de processos', 'Vendas, operação e cobrança integradas', 'Automações'],
      ['Gestão de RH', 'Equipe e departamentos em um só lugar'],
      ['Financeiro', 'Contas a pagar, a receber e indicadores']
    ],
    crm: [
      ['Usuários ilimitados', 'Toda a equipe no mesmo funil de vendas', 'Funil com usuários ilimitados'],
      ['Leads no WhatsApp', 'Origem e distribuição em tempo real', 'Distribuição de leads via WhatsApp'],
      ['Vendas', 'Catálogo de produtos, propostas e tarefas', 'Produtos, propostas e tarefas'],
      ['Automações', 'E-mails automáticos e integrações comerciais', 'E-mails automáticos e integrações'],
      ['Painel de vendas', 'Resultados por canal e por vendedor', 'Painel de vendas e origem dos leads']
    ]
  };
  const servicos = [
    ['Pedidos ilimitados de melhorias', 'Novas funções e integrações por prioridade', 'Novas funções e integrações'],
    ['Suporte 24h', 'Treinamento e reuniões ilimitadas', 'Suporte 24h e treinamento'],
    ['Hospedagem e segurança', 'Site, sistema, migração, backups e atualizações', 'Hospedagem, backups e segurança'],
    ['Automações e IA', 'Agentes de IA, pixels e eventos de conversão', 'Automações, IA e rastreamento'],
    ['Consultoria tecnológica', 'Redução de custos, documentação e relatórios', 'Consultoria e relatórios mensais']
  ];

  function montarCotacao(el, { calcular, periodo, produtos }) {
    const $ = selector => el.querySelector(selector);
    const quote = $('.bz-quote');
    const texto = (id, valor) => { $('#bq-' + id).textContent = valor; };
    const prazos = [1, 2, 3, 5];
    const planos = [0, 6, 12];
    quote.innerHTML = `
      <section class="bq-first">
        <h2 class="bq-sr" id="bq-title" tabindex="-1">Escolha seu sistema</h2>
        <div class="bq-products" role="group" aria-label="Escolha seu sistema">
          ${Object.entries(produtos).map(([key, item]) =>
            `<button type="button" data-product="${key}">${item.nome}</button>`).join('')}
        </div>
        <div class="bq-estimate">
          <div class="bq-result" aria-live="polite" aria-atomic="true">
            <p id="bq-period"></p>
            <strong id="bq-saving"></strong>
            <p>Retorno em <b id="bq-payback"></b></p>
          </div>
          <div class="bq-chart" role="group" aria-label="Escolha por quantos anos quer comparar a economia">
            ${prazos.map(n=>`<button type="button" data-years="${n}">
              <span class="bq-column" aria-hidden="true"><i></i></span>
              <span>${periodo(n)}</span></button>`).join('')}
          </div>
          <p class="bq-note">Cálculo com implementação avulsa,<br>sem hospedagem ou manutenção.</p>
        </div>
        <div id="bq-features">
          <div class="bq-columns"><span>Incluído no sistema</span><span id="bq-reference">Referência mensal</span></div>
          <div id="bq-prices"></div>
        </div>
      </section>
      <section class="bq-second" hidden>
        <div class="bq-options">
          <h2 tabindex="-1" id="bq-title-plan">Implementação</h2>
          <p id="bq-product"></p>
          <div class="bq-plans" role="group" aria-label="Escolha o plano de implementação">
            ${planos.map(n=>`<button type="button" data-term="${n}">
              <span class="bq-radio" aria-hidden="true"></span>
              <span>${n ? 'Evolução por '+n+' meses' : 'Sem plano'}<small></small></span>
              <span class="bq-cost"><span class="bq-sr">Implementação </span><b></b></span>
            </button>`).join('')}
          </div>
          <p id="bq-subscription" aria-live="polite"></p>
        </div>
        <div class="bq-included">
          <h3>O plano de evolução inclui</h3>
          <ul>${servicos.map(([label,info,resumo])=>`<li><span class="bq-full"><b>${label}</b><small>${info}</small></span><span class="bq-short">${resumo}</span></li>`).join('')}</ul>
        </div>
      </section>
      <div class="bq-actions">
        <p class="bq-promo">Implementação com o plano de evolução<br>
          <b>50% de desconto</b> com 6 meses ou <b>grátis</b> com 12.</p>
        <button type="button" class="bz-diag-action bq-advance">Ver implementação ${seta}</button>
        <button type="button" class="bq-previous" hidden>Voltar</button>
        <button type="button" class="bz-diag-action bq-next" hidden>Continuar ${seta}</button>
      </div>`;

    function trocar(n) {
      el.dataset.etapa = String(n);
      texto('step',n+' de 3');
      $('.bq-first').hidden = $('.bq-promo').hidden = $('.bq-advance').hidden = n !== 1;
      $('.bq-second').hidden = $('.bq-previous').hidden = $('.bq-next').hidden = n !== 2;
      const titulo = n === 1 ? $('#bq-title') : $('#bq-title-plan');
      el.setAttribute('aria-labelledby',titulo.id);
      el.scrollTop = 0;
      if (el.open) titulo.focus({preventScroll:true});
    }

    function desenhar() {
      const {produto, meses, anos} = escolha;
      const {item, mensal, implementacao} = calcular(escolha);
      // A primeira etapa sempre simula a compra avulsa, inclusive ao voltar dos planos.
      const avulsa = n => calcular({...escolha, anos:n, meses:0});
      const {economia, retorno} = avulsa(anos);
      for (const [attr, value] of [['product',produto],['term',meses],['years',anos]]) {
        for (const btn of quote.querySelectorAll('[data-'+attr+']')) {
          btn.setAttribute('aria-pressed',String(btn.dataset[attr] === String(value)));
        }
      }
      const empresa = produto === 'empresa';
      $('#bq-reference').hidden = !empresa;
      $('#bq-prices').innerHTML = recursos[produto].map(([nome,info,resumo = nome],i) =>
        `<div class="bq-row"><div><span class="bq-full">${nome}<small>${info}</small></span><span class="bq-short">${resumo}</span></div>
         ${empresa ? `<span>${compacto(item.itens[i][1])}</span>` : ''}</div>`
      ).join('') + `<div class="bq-total"><span>${empresa ? 'Total em assinaturas' : 'CRM por assinatura'}</span>
        <b>${compacto(mensal)}/mês</b></div>`;
      texto('period','Economia estimada em '+periodo(anos));
      texto('saving',compacto(economia));
      texto('payback',retorno+' meses');
      for (const n of prazos) {
        const btn = $(`[data-years="${n}"]`);
        const valor = avulsa(n).economia;
        btn.querySelector('i').style.height = valor / avulsa(5).economia * 100 + '%';
        btn.setAttribute('aria-label',periodo(n)+' de economia estimada, '+compacto(valor));
      }
      texto('product',item.nome+' com licença permanente');
      $('#bq-implementation')?.removeAttribute('id');
      for (const n of planos) {
        const btn = $(`[data-term="${n}"]`);
        const valor = btn.querySelector('b');
        valor.textContent = compacto(calcular({...escolha, meses:n}).implementacao);
        if (n === meses) valor.id = 'bq-implementation';
        btn.querySelector('small').textContent = n ? compacto(item.mensal)+'/mês' : 'Pagamento único';
      }
      texto('subscription', meses ? (meses === 12 ? 'Implementação grátis.' : 'Implementação com 50% de desconto.')+
        ' O sistema é seu mesmo depois do plano.' :
        'Inclui código-fonte, acessos e documentação. Suporte e hospedagem à parte.');
      texto('selection',item.nome+' · '+(meses ? 'Evolução por '+meses+' meses' : 'Sem plano')+
        ' · Implementação '+compacto(implementacao)+(meses ? ' + '+compacto(item.mensal)+'/mês' : ''));
    }

    quote.addEventListener('click', event => {
      const btn = event.target.closest('button');
      if (!btn) return;
      if (btn.classList.contains('bq-advance')) return trocar(2);
      if (btn.classList.contains('bq-previous')) return trocar(1);
      if (btn.classList.contains('bq-next')) return mostrarEtapa(el,false);
      if (btn.dataset.product) escolha.produto = btn.dataset.product;
      if (btn.dataset.term) escolha.meses = Number(btn.dataset.term);
      if (btn.dataset.years) escolha.anos = Number(btn.dataset.years);
      desenhar();
    });
    $('.bq-back').addEventListener('click', () => mostrarEtapa(el,true));
    el.addEventListener('close', () => { if (completed && !el.open) trocar(1); });
    desenhar();
    trocar(1);
  }

  function mostrarEtapa(el, cotar) {
    el.classList.toggle('bq-open', cotar);
    el.querySelector('.bz-quote').hidden = !cotar;
    el.querySelector('.bz-diag-entry').hidden = cotar;
    const etapa = cotar ? Number(el.dataset.etapa) : 3;
    const titulo = el.querySelector(['','#bq-title','#bq-title-plan','#bz-diag-title'][etapa]);
    el.querySelector('#bq-step').textContent = etapa+' de 3';
    el.setAttribute('aria-labelledby',titulo.id);
    el.scrollTop = 0;
    if (el.open) titulo.focus({ preventScroll: true });
  }

  function createDialog(modelo) {
    const element = document.createElement('dialog');
    element.className = 'bazhi-diagnostico';
    element.setAttribute('aria-labelledby', 'bz-diag-title');
    element.innerHTML = `
      <div class="bz-diag-card">
        <div class="bq-head">
          <img src="/assets/bazhi-simbolo.png" alt="Bazhi" width="26" height="24">
          <span>Cotação online</span>
          <span id="bq-step"></span>
          <button type="button" class="bz-diag-close" aria-label="Fechar janela">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m6 6 12 12M18 6 6 18"/></svg>
        </button></div>
        <div class="bz-quote" hidden></div>
        <section class="bz-diag-entry">
          <h2 id="bz-diag-title" tabindex="-1">Seu contato</h2>
          <p id="bq-selection"></p>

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
            <div class="bq-actions">
              <button type="button" class="bq-back">Voltar</button>
              <button type="submit" class="bz-diag-action"><span>Solicitar diagnóstico gratuito</span>${seta}</button>
            </div>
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
    if (modelo) montarCotacao(element,modelo);
    else {
      element.querySelector('.bq-back').hidden = true;
      element.querySelector('#bq-selection').hidden = true;
    }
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
    dialog.querySelector('.bq-back').disabled = true;
    label.textContent = 'Enviando…';
    alert.hidden = true;
    try {
      requestId ??= crypto.randomUUID();
      const response = await fetch('/api/diagnosticos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...fields, id: requestId, cotacao: dialog.querySelector('.bq-back').hidden ? undefined : escolha })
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
      dialog.querySelector('#bq-step').textContent = '';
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
      dialog.querySelector('.bq-back').disabled = false;
      label.textContent = 'Solicitar diagnóstico gratuito';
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

  async function openAutomaticPrompt() {
    await calculadora;
    if (automaticHandled || Array.from(document.querySelectorAll('.bz-video-player video'))
      .some(video => watchedVideos.has(video) && !video.ended && !video.error)) return;
    cancelAutomaticPrompt();
    if (pending || completed || dialog?.open || onFormRoute()) return;
    openDiagnostic(document.activeElement);
  }

  async function syncDialog() {
    if (!onFormRoute()) {
      if (dialog?.open) dialog.close();
      // A refreshed form uses the home as its backdrop.
      if (directEntry && location.pathname !== '/') location.reload();
      return;
    }
    const modelo = await calculadora;
    if (!onFormRoute()) return;
    dialog ??= createDialog(modelo);
    if (dialog.open) return;
    if (completed) {
      completed = false;
      requestId = undefined;
      dialog.querySelector('.bz-diag-success').hidden = true;
      dialog.querySelector('.bz-diag-entry').hidden = false;
      dialog.setAttribute('aria-labelledby', 'bz-diag-title');
    }
    cancelAutomaticPrompt();
    mostrarEtapa(dialog, !!modelo && !pending);
    dialog.showModal();
    document.getElementById(dialog.getAttribute('aria-labelledby')).focus({ preventScroll:true });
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
