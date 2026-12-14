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
  const icones = {
    crm:'M4 20v-1a6 5 0 0 1 12 0v1M14 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M17 4a3 3 0 0 1 0 6m1 4q4 1 4 6',
    empresa:'M3 21h18M5 21V4q0-1 1-1h8v18m0-12h5v12M8 7h2m-2 4h2m-2 4h2',
    mensagem:'M3 5h18v14H3zM3 6l9 7 9-7',
    fluxo:'M4 3h6v6H4zM14 15h6v6h-6zM7 9v7q0 2 2 2h5m0-12h3v5m-2-2 2 2 2-2',
    grafico:'M4 4v16h16M8 16v-4m5 4V6m5 10V9',
    controle:'M3 6h9m4 0h5M3 12h3m4 0h11M3 18h11m4 0h3M12 4v4h4V4zM6 10v4h4v-4zM14 16v4h4v-4z',
    suporte:'M3 14v-3a9 9 0 0 1 18 0v4q0 5-6 5h-3M3 11h4v6H5q-2 0-2-2zM21 11h-4v6h2q2 0 2-2z',
    seguranca:'M12 2l8 3v6q0 7-8 11-8-4-8-11V5zM8 11l3 3 5-6',
    calendario:'M3 5h18v16H3zM7 3v4m10-4v4M3 10h18M8 15l3 3 5-5',
    relogio:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 6v6l4 2'
  };
  const icone = nome => `<svg viewBox="0 0 24 24" stroke-width="1.7" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icones[nome]}"/></svg>`;
  const compacto = cents => (cents / 100).toLocaleString('pt-BR', {style:'currency',currency:'BRL',minimumFractionDigits:cents % 100 ? 2 : 0,maximumFractionDigits:2});
  const recursos = {
    crm: [
      ['crm','Vendas com usuários ilimitados','Acompanhe contatos, funil de vendas e tarefas de cada vendedor.'],
      ['fluxo','Leads no WhatsApp','Distribua leads em tempo real e veja de onde veio cada oportunidade.'],
      ['mensagem','E-mails e propostas','Automatize e-mails comerciais e monte propostas com seu catálogo de produtos.'],
      ['grafico','Indicadores de vendas','Confira resultados e negociações por vendedor em um só painel.'],
      ['controle','CRM sob medida','Integrações e funções personalizadas conforme o escopo do projeto.']
    ],
    empresa: [
      ['crm','CRM completo e usuários ilimitados','Funil, tarefas, produtos, propostas e distribuição de leads pelo WhatsApp com rastreamento da origem.'],
      ['mensagem','Marketing e prospecção','E-mail marketing, campanhas de inbound e outbound e disparos automáticos.'],
      ['fluxo','Automação entre equipes','Conecte vendas, operação e financeiro sem redigitar os pedidos.'],
      ['empresa','RH e financeiro','Gerencie sua equipe, acompanhe cobranças e organize as contas da empresa.'],
      ['grafico','Gestão integrada','Painéis por departamento, integrações e funções personalizadas conforme o escopo.']
    ]
  };
  const servicos = [
    ['controle','Desenvolvimento contínuo','Novas funções e pedidos ilimitados de melhorias, executados por prioridade.'],
    ['suporte','Suporte 24 horas','Central de suporte, treinamento da equipe e reuniões de alinhamento ilimitadas.'],
    ['seguranca','Hospedagem e segurança','Site e sistema hospedados durante o plano, migração de dados, backups e atualizações.'],
    ['fluxo','Integrações e IA','Automações, agentes de IA, integrações entre ferramentas, pixels, tags e eventos de conversão.'],
    ['grafico','Consultoria tecnológica','Análise de custos, documentação técnica atualizada e relatórios mensais de evolução.']
  ];
  const lista = itens => itens.map(([nome,titulo,descricao]) =>
    `<li><span>${icone(nome)}</span><div><strong>${titulo}</strong><p>${descricao}</p></div></li>`).join('');

  function montarCotacao(el, { calcular, periodo, produtos }) {
    const $ = selector => el.querySelector(selector);
    const quote = $('.bz-quote');
    const texto = (id,v) => { $('#bq-'+id).textContent = v; };
    const produto = key => `<button type="button" data-product="${key}">
      ${icone(key)}<strong>${produtos[key].nome}</strong>
      <small>${compacto(produtos[key].preco)} sem plano</small></button>`;
    quote.innerHTML = `
      <div class="bq-main">
        <div class="bq-kicker"><img src="/assets/bazhi-simbolo.png" width="28" height="25" alt="Bazhi">
          Cotação Online <span id="bq-step"></span></div>
        <h2 id="bq-title" tabindex="-1"></h2>
        <div class="bq-first">
          <div class="bq-products" role="group" aria-label="Sistema">
            ${produto('crm')}${produto('empresa')}
          </div>
          <h3>O que vem no seu sistema</h3>
          <ul class="bq-list" id="bq-features"></ul>
        </div>
        <div class="bq-second" hidden>
          <p id="bq-product"></p>
          <div class="bq-plan-head"><span>Modalidade</span><span>Implementação</span></div>
          <div class="bq-plans" role="group" aria-label="Condição de implementação">
            ${[0,6,12].map(n=>`<button type="button" data-term="${n}">
              <span><strong>${n ? 'Evolução por '+n+' meses' : 'Somente implementação'}</strong><small></small></span>
              <b></b></button>`).join('')}
          </div>
          <div class="bq-amount" aria-live="polite">
            <span>Implementação</span><strong id="bq-implementation"></strong>
            <p id="bq-subscription"></p>
          </div>
          <p class="bq-note">A licença é permanente. Se contratar um plano, você pode continuar usando o sistema depois que os serviços terminarem.</p>
        </div>
        <div class="bq-third" hidden>
          <div class="bq-amount">
            <span>Implementação</span><strong id="bq-recap-implementation"></strong>
            <div id="bq-discount"></div>
          </div>
          <div class="bq-bill"><span>Evolução tecnológica</span><b id="bq-recap-plan"></b></div>
          <div class="bq-bill"><span>Licenciamento</span><b>Sem mensalidade</b></div>
          <p id="bq-service"></p>
          <details class="bq-extra">
            <summary>Infraestrutura fora do plano <span id="bq-infra-value"></span></summary>
            <label for="bq-infra">Custo mensal estimado em reais (opcional)</label>
            <input type="text" inputmode="decimal" id="bq-infra" maxlength="10" placeholder="0,00" aria-describedby="bq-help bq-warning">
            <p id="bq-help">Só entra na simulação nos meses sem hospedagem incluída.</p>
            <p id="bq-warning" hidden role="alert">Informe um valor entre 0 e 999.999,99.</p>
          </details>
          <div class="bq-benefit" aria-live="polite">
            <span id="bq-label"></span><strong id="bq-saving"></strong><p id="bq-explanation"></p>
          </div>
        </div>
      </div>
      <div class="bq-panel">
        <div class="bq-tools">
          <h3>Assinaturas externas</h3>
          <p>Preços mensais de referência por ferramenta</p>
          <div id="bq-prices"></div>
          <div class="bq-month"><span>Total mensal</span><b id="bq-month"></b></div>
          <div class="bq-periods" role="group" aria-label="Prazo das assinaturas">
            ${[1,2,3,5].map(n=>`<button type="button" data-years="${n}">${periodo(n)}</button>`).join('')}
          </div>
          <div class="bq-projection" aria-live="polite">
            <span id="bq-period"></span>
            <strong id="bq-rent"></strong><strong id="bq-recap-rent" hidden></strong>
          </div>
          <div id="bq-graph"></div>
          <p class="bq-note">Gasto acumulado em reais, sem reajustes. A projeção considera apenas as ferramentas externas.</p>
        </div>
        <div class="bq-support" hidden>
          <h3>O que o plano inclui</h3>
          <p>Uma equipe de tecnologia para acompanhar sua empresa durante o contrato.</p>
          <ul id="bq-terms" class="bq-list">${lista(servicos)}</ul>
          <p class="bq-note">Escopo, prazos e limites de atendimento são definidos na proposta.</p>
        </div>
        <div class="bq-actions">
          <button type="button" class="bq-previous" hidden>← Voltar</button>
          <button type="button" class="bz-diag-action bq-advance"><span></span>${seta}</button>
          <button type="button" class="bz-diag-action bq-next" hidden>Solicitar diagnóstico gratuito ${seta}</button>
        </div>
      </div>`;
    let etapa = 1;
    function trocar(n) {
      etapa = n;
      el.dataset.etapa = String(n);
      texto('step','Etapa '+n+' de 3');
      texto('title',['Escolha seu sistema','Como quer começar?',produtos[escolha.produto].nome][n-1]);
      $('.bq-first').hidden = n !== 1;
      $('.bq-second').hidden = n !== 2;
      $('.bq-third').hidden = n !== 3;
      $('.bq-tools').hidden = n === 2;
      $('.bq-support').hidden = n !== 2;
      $('#bq-rent').hidden = n !== 1;
      $('#bq-recap-rent').hidden = n !== 3;
      $('.bq-advance').hidden = n === 3;
      $('.bq-next').hidden = n !== 3;
      $('.bq-advance span').textContent = n === 1 ? 'Ver opções de implementação' : 'Ver cotação';
      $('.bq-previous').hidden = n === 1;
      el.scrollTop = 0;
      if (el.open) $('#bq-title').focus({preventScroll:true});
    }
    let anterior;
    function desenhar() {
      const { produto, meses, anos, infraCentavos } = escolha;
      const {item,mensal,implementacao,assinaturas,economia,retorno} = calcular(escolha);
      for (const [attr, value] of [['product',produto],['term',meses],['years',anos]]) {
        for (const btn of quote.querySelectorAll('[data-'+attr+']')) {
          btn.setAttribute('aria-pressed', String(btn.dataset[attr] === String(value)));
        }
      }
      if (anterior !== produto) {
        anterior = produto;
        $('#bq-features').innerHTML = lista(recursos[produto]);
        texto('product',item.nome+' · Escolha se quer incluir suporte e melhorias após a entrega.');
        for (const btn of quote.querySelectorAll('[data-term]')) {
          const n = Number(btn.dataset.term);
          const valor = calcular({...escolha, meses:n}).implementacao;
          btn.querySelector('small').textContent = n ? compacto(item.mensal)+'/mês · '+(valor ? '50% de desconto na implementação' : 'Implementação grátis') : 'Pagamento único';
          btn.querySelector('b').textContent = n ? compacto(valor) : compacto(item.preco);
        }
        $('#bq-prices').innerHTML = item.itens.map(([nome,valor])=>`<div><span>${nome}</span><b>${compacto(valor)}</b></div>`).join('');
        texto('month',compacto(mensal));
      }
      const servico = meses ? compacto(item.mensal)+'/mês por '+meses+' meses' : 'Sem plano';
      texto('implementation',compacto(implementacao));
      texto('recap-implementation',compacto(implementacao));
      texto('subscription',meses ? 'Plano de evolução · '+servico : 'Sem mensalidade de evolução');
      texto('discount',meses ? 'Desconto de '+compacto(item.preco-implementacao)+' na implementação' : 'Pagamento único');
      texto('recap-plan',servico);
      texto('service',meses ? 'O plano inclui hospedagem, suporte e melhorias por '+meses+' meses. Depois, a licença continua sua.' : 'Você recebe código-fonte, documentação e acessos. Hospedagem e manutenção são à parte.');
      texto('infra-value',compacto(infraCentavos)+'/mês');
      texto('period','Assinaturas em '+periodo(anos));
      texto('rent',compacto(assinaturas));
      texto('recap-rent',compacto(assinaturas));
      // A projeção cobre só as assinaturas externas. Não apresentar o valor
      // bruto evitado como se fosse economia líquida do contrato.
      const beneficio = meses ? mensal - infraCentavos : economia;
      const rotulo = beneficio < 0 ? 'Custo adicional' : beneficio === 0 ? 'Diferença' : 'Economia estimada';
      texto('label',rotulo+(meses ? ' por mês após o plano' : ' em '+periodo(anos)));
      texto('saving',compacto(Math.abs(beneficio)));
      $('.bq-benefit').classList.toggle('bq-negative',beneficio < 0);
      const prazo = retorno && retorno * (mensal-infraCentavos) > implementacao ? 'menos de ' : '';
      texto('explanation',meses
        ? 'A partir do '+(meses+1)+'º mês, sem renovação. Desconta a infraestrutura informada e supõe a substituição de todas as ferramentas.'
        : (retorno ? 'Retorno estimado em '+prazo+retorno.toLocaleString('pt-BR')+' meses.' : 'Sem retorno apenas com as assinaturas.')+' Considera a troca integral e a infraestrutura informada.');
      texto('selection',item.nome+' · Implementação '+compacto(implementacao)+' · '+servico);
      grafico($('#bq-graph'), anos, mensal);
    }
    quote.addEventListener('click', event => {
      const btn = event.target.closest('button');
      if (!btn) return;
      if (btn.classList.contains('bq-advance')) return trocar(etapa+1);
      if (btn.classList.contains('bq-previous')) return trocar(etapa-1);
      if (btn.classList.contains('bq-next')) return mostrarEtapa(el,false);
      if (btn.dataset.product) escolha.produto = btn.dataset.product;
      if (btn.dataset.term) escolha.meses = Number(btn.dataset.term);
      if (btn.dataset.years) escolha.anos = Number(btn.dataset.years);
      desenhar();
    });
    const input = $('#bq-infra');
    input.addEventListener('input', () => {
      const valor = input.value.trim();
      const raw = /^\d{1,3}\.\d{3}(,\d{0,2})?$/.test(valor) ? valor.replace('.', '') : valor;
      const ok = raw === '' || /^\d{1,6}([.,]\d{0,2})?$/.test(raw);
      input.setAttribute('aria-invalid',String(!ok));
      $('#bq-warning').hidden = ok;
      $('.bq-next').disabled = !ok;
      $('.bq-benefit').hidden = !ok;
      if (!ok) return;
      escolha.infraCentavos = Math.round(Number(raw.replace(',','.'))*100);
      desenhar();
    });
    $('.bq-extra').addEventListener('toggle', event => {
      if (!event.target.open && !$('#bq-warning').hidden) {
        input.value = (escolha.infraCentavos/100).toFixed(2).replace('.',',');
        input.dispatchEvent(new Event('input'));
      }
    });
    $('.bq-back').addEventListener('click', () => mostrarEtapa(el,true));
    desenhar();
    el.addEventListener('close', () => { if (completed) trocar(1); });
    trocar(1);
  }
  function grafico(destino, anos, mensal) {
    const passo = anos === 1 ? 3 : anos === 2 ? 6 : 12;
    const barras = anos*12/passo;
    destino.innerHTML = Array.from({length:barras},(_,i) => {
      const mes = (i+1)*passo;
      const legenda = passo < 12 ? mes+' meses' : 'Ano '+(i+1);
      return `<div><b>${compacto(mes*mensal).replace(/^R\$\s*/, '')}</b><i style="height:${(i+1)/barras*66}px"></i><span>${legenda}</span></div>`;
    }).join('');
  }

  function mostrarEtapa(el, cotar) {
    el.classList.toggle('bq-open', cotar);
    el.querySelector('.bz-quote').hidden = !cotar;
    el.querySelector('.bz-diag-entry').hidden = cotar;
    el.setAttribute('aria-labelledby', cotar ? 'bq-title' : 'bz-diag-title');
    el.scrollTop = 0;
    if (el.open) el.querySelector(cotar ? '#bq-title' : '#bz-diag-title').focus({ preventScroll: true });
  }

  function createDialog(modelo) {
    const element = document.createElement('dialog');
    element.className = 'bazhi-diagnostico';
    element.setAttribute('aria-labelledby', 'bz-diag-title');
    element.innerHTML = `
      <div class="bz-diag-card">
        <div class="bq-close-wrap"><button type="button" class="bz-diag-close" aria-label="Fechar janela">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m6 6 12 12M18 6 6 18"/></svg>
        </button></div>
        <div class="bz-quote" hidden></div>
        <section class="bz-diag-entry">
          <div class="bz-diag-stripe" aria-hidden="true"><i></i><i></i><i></i></div>
          <button type="button" class="bq-back">← Editar cotação</button>
          <h2 id="bz-diag-title" tabindex="-1">Diagnóstico gratuito</h2>
          <p id="bq-selection"></p>
          <p>Deixe seu contato para avaliarmos o escopo e a economia real da sua empresa.</p>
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
    dialog.querySelector(dialog.classList.contains('bq-open') ? '#bq-title' : '#bz-diag-title').focus({ preventScroll:true });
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
