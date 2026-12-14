(() => {
  let dialog;
  let iniciarCotacao;
  let trigger;
  let pending = false;
  let completed = false;
  let requestId;
  let measuredRequestId;

  for (const label of document.querySelectorAll('.header-diagnostic[data-diagnostico] span')) {
    if (label.textContent.trim() === 'Diagnóstico de Redução de Custo') label.textContent = 'Cotação Online';
  }
  const calculadora = import('/cotacao.mjs').catch(() => null);
  const escolha = { produto: 'crm', meses: 0 };
  const seta = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6"/></svg>';
  const compacto = centavos => (centavos / 100).toLocaleString('pt-BR', {
    style: 'currency', currency: 'BRL', maximumFractionDigits: 0, minimumFractionDigits: 0
  });

  const recursos = {
    crm: [
      'Usuários ilimitados e funil de vendas',
      'Contatos e histórico de negociações',
      'Distribuição de leads via WhatsApp em tempo real',
      'Rastreamento da origem dos leads',
      'Propostas, produtos e tarefas',
      'Automações e disparos de e-mail',
      'Integrações e painéis de vendas',
      'Funções personalizadas conforme o projeto'
    ],
    empresa: [
      'E-mail marketing',
      'Inbound e outbound marketing',
      'Automação de processos internos',
      'Gestão de pessoas e RH',
      'Gestão financeira',
      'Gestão integrada dos departamentos',
      'Indicadores de toda a empresa',
      'Integrações entre os módulos'
    ]
  };
  const servicos = [
    ['Pedidos ilimitados de melhorias', 'Novas funções e integrações por prioridade', 'Novas funções e integrações'],
    ['Suporte 24h', 'Treinamento e reuniões ilimitadas', 'Suporte 24h e treinamento'],
    ['Hospedagem e segurança', 'Site, sistema, migração, backups e atualizações', 'Hospedagem, backups e segurança'],
    ['Automações e IA', 'Agentes de IA, pixels e eventos de conversão', 'Automações, IA e rastreamento'],
    ['Consultoria tecnológica', 'Redução de custos, documentação e relatórios', 'Consultoria e relatórios mensais']
  ];

  const dinheiro = centavos => centavos % 100 === 0 ? compacto(centavos) :
    (centavos / 100).toLocaleString('pt-BR', {style:'currency', currency:'BRL'});

  function lerReais(valor) {
    const s = valor.trim().replace(/^R\$\s*/i, '');
    if (!s) return 0;
    // Aceita 1.200,50, 1200,50 e 1200.50, sem arredondar entradas inválidas.
    if (!/^(?:\d{1,6}(?:[.,]\d{0,2})?|\d{1,3}\.\d{3}(?:,\d{0,2})?|[.,]\d{1,2})$/.test(s)) return null;
    const numero = s.replace(/\.(?=\d{3}(?:,|$))/, '').replace(',', '.');
    return Math.round(Number(numero) * 100);
  }

  function montarCotacao(el, { oferta, simular, periodo, produtos }) {
    const $ = selector => el.querySelector(selector);
    const quote = $('.bz-quote');
    const texto = (id, valor) => { $('#bq-' + id).textContent = valor; };
    const planos = [0, 6, 12];
    // As despesas informadas ficam apenas nesta simulação no navegador.
    let anos = 1;
    const gastos = {};
    const exemplos = () => [...produtos[escolha.produto].itens.map(([,c])=> String(c/100)), ''];
    quote.innerHTML = `
      <section class="bq-first">
        <h2 class="bq-sr" id="bq-title" tabindex="-1">Escolha seu sistema</h2>
        <div class="bq-products" role="group" aria-label="Escolha seu sistema">
          ${Object.entries(produtos).map(([key, item]) =>
            `<button type="button" data-product="${key}">${item.nome}</button>`).join('')}
        </div>
        <div class="bq-offer" aria-live="polite" aria-atomic="true">
          <p>Implementação avulsa</p>
          <strong id="bq-price"></strong>
          <p>Pagamento único, sem mensalidade de licença.</p>
        </div>
        <div id="bq-features">
          <h3 id="bq-features-title"></h3>
          <ul></ul>
        </div>
        <button type="button" class="bq-simulate">
          <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none" aria-hidden="true">
            <rect x="4" y="2" width="16" height="20" rx="3"/><path d="M8 7h8M8 12h.2m3.8 0h.2m3.8 0h.2M8 17h.2m3.8 0h.2m3.8 0h.2"/>
          </svg>
          Ver quanto posso economizar
        </button>
        <button type="button" class="bz-diag-action bq-advance">Ver opções de implementação ${seta}</button>
      </section>
      <section class="bq-calc cs-mask" hidden>
        <div class="bq-expenses">
          <div class="bq-calc-head">
            <h2 id="bq-calc-title" tabindex="-1">Gastos mensais</h2>
            <button class="bq-reset" type="button">Restaurar exemplo</button>
          </div>
          <p class="bq-guide">Edite os valores das assinaturas que o sistema pode substituir.</p>
          <div class="bq-inputs"></div>
          <div class="bq-total"><span>Gasto anual</span><b id="bq-annual"></b></div>
          <p id="bq-invalid" role="alert" hidden>Use um valor de R$ 0 a R$ 999.999,99 por campo.</p>
        </div>
        <div class="bq-summary">
          <div class="bq-years" role="group" aria-label="Período de comparação">
            ${[1,2,3,4,5].map(n=>`<button type="button" data-years="${n}">${periodo(n)}</button>`).join('')}
          </div>
          <div class="bq-results" aria-live="polite" aria-atomic="true">
            <div class="bq-amount"><span id="bq-period"></span><b id="bq-rent"></b></div>
            <div class="bq-track" aria-hidden="true"><i id="bq-rent-bar"></i></div>
            <div class="bq-amount"><span id="bq-setup-label"></span><b id="bq-setup"></b></div>
            <div class="bq-track" aria-hidden="true"><i id="bq-setup-bar"></i></div>
            <div class="bq-balance">
              <p id="bq-saving-label"></p>
              <strong id="bq-saving"></strong>
              <p id="bq-payback"></p>
            </div>
          </div>
          <p class="bq-note">Cálculo sem plano de evolução, hospedagem ou manutenção.</p>
        </div>
        <div class="bq-actions">
          <button type="button" class="bq-return">Voltar</button>
          <button type="button" class="bz-diag-action bq-continue">Ver implementação ${seta}</button>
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
        <div class="bq-actions">
          <button type="button" class="bq-previous">Voltar</button>
          <button type="button" class="bz-diag-action bq-next">Continuar ${seta}</button>
        </div>
      </section>`;

    function trocar(n) {
      el.dataset.etapa = String(n);
      texto('step', n === 0 ? (escolha.produto === 'crm' ? 'CRM próprio' : 'Empresarial') : n+' de 3');
      $('.bq-first').hidden = n !== 1;
      $('.bq-calc').hidden = n !== 0;
      $('.bq-second').hidden = n !== 2;
      const titulo = $(['#bq-calc-title', '#bq-title', '#bq-title-plan'][n]);
      el.setAttribute('aria-labelledby',titulo.id);
      el.scrollTop = 0;
      if (el.open) titulo.focus({preventScroll:true});
    }

    function comparar() {
      const campos = [...quote.querySelectorAll('[data-expense]')];
      const valores = campos.map(input => {
        const valor = lerReais(input.value);
        input.setAttribute('aria-invalid', String(valor === null));
        return valor;
      });
      for (const btn of quote.querySelectorAll('[data-years]')) {
        btn.setAttribute('aria-pressed',String(Number(btn.dataset.years) === anos));
      }
      const resultado = simular(escolha.produto, anos, valores);
      $('#bq-invalid').hidden = !!resultado;
      $('.bq-results').hidden = !resultado;
      texto('annual',resultado ? dinheiro(resultado.anual) : '—');
      if (!resultado) return;
      const { assinaturas, economia, retorno } = resultado;
      const preco = produtos[escolha.produto].preco;
      const max = Math.max(assinaturas, preco);
      texto('period','Assinaturas em '+periodo(anos));
      texto('rent',dinheiro(assinaturas));
      texto('setup-label',escolha.produto === 'crm' ? 'CRM próprio' : 'Sistema empresarial');
      texto('setup',dinheiro(preco));
      $('#bq-rent-bar').style.width = assinaturas / max * 100 + '%';
      $('#bq-setup-bar').style.width = preco / max * 100 + '%';
      $('.bq-balance').classList.toggle('bq-deficit', economia < 0);
      texto('saving-label',economia < 0 ? 'Custo adicional em '+periodo(anos) :
        economia === 0 ? 'Custos iguais em '+periodo(anos) : 'Economia estimada em '+periodo(anos));
      texto('saving',dinheiro(Math.abs(economia)));
      texto('payback',retorno ? 'Retorno estimado em '+retorno.toLocaleString('pt-BR')+(retorno === 1 ? ' mês' : ' meses') :
        'Sem gastos para compensar o investimento.');
    }

    function montarGastos() {
      const { produto } = escolha;
      const campos = [...produtos[produto].itens.map(([nome])=>nome.split(' · ')[0].replace('Automação de processos','Automação')), 'Outras assinaturas'];
      const valores = gastos[produto] ??= exemplos();
      $('.bq-inputs').innerHTML = campos.map((nome, i) =>
        `<label><span>${nome}</span><span class="bq-currency">R$
          <input type="text" data-expense="${i}" inputmode="decimal" autocomplete="off" maxlength="16"
            aria-describedby="bq-invalid" placeholder="0,00" class="cs-mask"></span></label>`
      ).join('');
      for (const input of quote.querySelectorAll('[data-expense]')) input.value = valores[input.dataset.expense];
      comparar();
    }

    function desenhar() {
      const { produto, meses } = escolha;
      const item = produtos[produto];
      const custo = n => oferta(produto, n).implementacao;
      for (const btn of quote.querySelectorAll('[data-product]')) {
        btn.setAttribute('aria-pressed',String(btn.dataset.product === produto));
      }
      texto('price',compacto(item.preco));
      texto('features-title',produto === 'crm' ? 'O que o CRM inclui' : 'Tudo do CRM, mais');
      $('#bq-features ul').innerHTML = recursos[produto].map(nome => `<li>${nome}</li>`).join('');
      texto('product',item.nome+' com licença permanente');
      $('#bq-implementation')?.removeAttribute('id');
      for (const n of planos) {
        const btn = $(`[data-term="${n}"]`);
        btn.setAttribute('aria-pressed',String(meses === n));
        const valor = btn.querySelector('b');
        valor.textContent = compacto(custo(n));
        if (n === meses) valor.id = 'bq-implementation';
        btn.querySelector('small').textContent = n ? compacto(item.mensal)+'/mês' : 'Pagamento único';
      }
      texto('subscription', meses ? (meses === 12 ? 'Implementação grátis.' : 'Implementação com 50% de desconto.')+
        ' O sistema é seu mesmo depois do plano.' :
        'Inclui código-fonte, acessos e documentação. Suporte e hospedagem à parte.');
      texto('selection',item.nome+' · '+(meses ? 'Evolução por '+meses+' meses' : 'Sem plano')+
        ' · Implementação '+compacto(custo(meses))+(meses ? ' + '+compacto(item.mensal)+'/mês' : ''));
    }

    quote.addEventListener('input', event => {
      const input = event.target;
      if (!input.matches('[data-expense]')) return;
      gastos[escolha.produto][input.dataset.expense] = input.value;
      comparar();
    });
    quote.addEventListener('focusin', event => {
      if (event.target.matches('[data-expense]')) event.target.select();
    });
    quote.addEventListener('click', event => {
      const btn = event.target.closest('button');
      if (!btn) return;
      if (btn.matches('.bq-simulate')) {
        montarGastos();
        return trocar(0);
      }
      if (btn.matches('.bq-reset')) {
        gastos[escolha.produto] = exemplos();
        anos = 1;
        return montarGastos();
      }
      if (btn.dataset.years) {
        anos = Number(btn.dataset.years);
        return comparar();
      }
      if (btn.matches('.bq-advance, .bq-continue')) return trocar(2);
      if (btn.matches('.bq-return, .bq-previous')) return trocar(1);
      if (btn.matches('.bq-next')) return mostrarEtapa(el,false);
      if (btn.dataset.product && btn.dataset.product !== escolha.produto) {
        escolha.produto = btn.dataset.product;
        escolha.meses = 0;
        anos = 1;
      }
      if (btn.dataset.term) escolha.meses = Number(btn.dataset.term);
      desenhar();
    });
    $('.bq-back').addEventListener('click', () => mostrarEtapa(el,true));
    function limparGastos() {
      delete gastos.crm;
      delete gastos.empresa;
      $('.bq-inputs').replaceChildren();
      anos = 1;
    }
    el.addEventListener('close', () => { if (!el.open) limparGastos(); });
    // O histórico pode reabrir o diálogo antes de o evento close anterior chegar.
    return () => {
      limparGastos();
      escolha.produto = 'crm';
      escolha.meses = 0;
      desenhar();
      trocar(1);
    };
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
    if (modelo) iniciarCotacao = montarCotacao(element,modelo);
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
        body: JSON.stringify({ ...fields, id: requestId, cotacao: dialog.querySelector('.bq-back').hidden ? undefined : {produto:escolha.produto, meses:escolha.meses} })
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
    if (!pending) iniciarCotacao?.();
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
