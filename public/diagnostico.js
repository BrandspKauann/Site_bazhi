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
  const crm = [
    'Usuários ilimitados', 'Automações comerciais', 'Disparos automáticos de e-mails',
    'Propostas comerciais', 'Gestão de tarefas e produtos', 'Integrações comerciais',
    'Distribuição de leads pelo WhatsApp em tempo real', 'Rastreamento da origem dos leads',
    'Painéis e indicadores', 'Funções personalizadas conforme o escopo'
  ];
  const adicionais = [
    'E-mail marketing', 'Inbound e outbound marketing', 'Automação de processos empresariais',
    'Gestão de RH', 'Gestão financeira', 'Departamentos integrados',
    'Indicadores empresariais', 'Integração entre todos os módulos'
  ];
  const beneficios = [
    'Novas funcionalidades', 'Solicitações ilimitadas, executadas por prioridade',
    'Suporte 24 horas e central de suporte', 'Reuniões de alinhamento ilimitadas',
    'Hospedagem do site e do sistema durante o contrato', 'Automações e agentes de IA',
    'Gestão de pixels, tags e eventos de conversão', 'Consultoria tecnológica e redução de custos',
    'Treinamento da equipe', 'Migração de dados', 'Backups, segurança e atualizações',
    'Documentação técnica atualizada', 'Relatórios mensais de evolução', 'Integrações comerciais e empresariais'
  ];
  const lista = itens => '<ul>' + itens.map(texto => '<li>' + texto + '</li>').join('') + '</ul>';
  const icone = path => '<svg viewBox="0 0 24 24" stroke-width="1.7" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + '</svg>';
  const compacto = cents => (cents / 100).toLocaleString('pt-BR',{style:'currency',currency:'BRL',minimumFractionDigits:cents % 100 ? 2 : 0, maximumFractionDigits:2});

  function montarCotacao(el, { calcular, reais, periodo, produtos }) {
    const $ = selector => el.querySelector(selector);
    const quote = $('.bz-quote');
    const produto = (key, nome, svg) => `
      <button type="button" data-product="${key}">
        ${icone(svg)}<strong>${nome}</strong><span>${compacto(produtos[key].preco)} sem plano</span>
      </button>`;
    quote.innerHTML = `
      <div class="bq-config">
        <div class="bq-brand"><div class="bz-diag-stripe"><i></i><i></i><i></i></div> BAZHI · <span id="bq-step"></span></div>
        <h2 id="bq-title" tabindex="-1">Cotação Online</h2>
        <div class="bq-first"><h3>Qual sistema você quer?</h3><p>Veja quanto pode economizar com um sistema próprio sem mensalidade obrigatória de licença.</p>
        <div class="bq-products" role="group" aria-label="Produto">
          ${produto('crm','CRM próprio','<circle cx="9" cy="7" r="3.5"/><path d="M2 20v-2a7 5 0 0 1 14 0v2m0-16a3.5 3.5 0 0 1 0 7m2 2q4 1 4 6"/>')}
          ${produto('empresa','Empresarial completo','<path d="M3 21h18M5 21V4q0-1 1-1h8v18m0-12h5v12M8 7h3m-3 4h3m-3 4h3"/>')}
        </div>
        <details class="bq-details"><summary>Ver funcionalidades <span id="bq-feat"></span></summary>
          <div class="bq-list"><div id="bq-features"></div></div>
        </details>
        </div>
        <div class="bq-refbox"><h3>Assinaturas de referência</h3><p>Valores mensais ilustrativos das ferramentas que você pode substituir.</p>
        <div id="bq-prices"></div><div id="bq-month"></div></div>
        <div class="bq-second"><h3>Plano de evolução <span>Opcional</span></h3>
        <div class="bq-plans" role="group" aria-label="Plano de Evolução Tecnológica Contínua">
          ${[0,6,12].map(n => `<button type="button" data-term="${n}">
            <span><strong>${n ? n+' meses de evolução' : 'Somente implementação'}</strong>
            <small>${n === 0 ? 'Pagamento único' : n === 6 ? '' : 'Implementação gratuita'}</small></span>
            <b></b></button>`).join('')}
        </div>
        <details class="bq-details"><summary>O que inclui o plano de evolução?</summary>
          <div class="bq-list"><strong>Plano de Evolução Tecnológica Contínua</strong>
          <p>Conte com a Bazhi como seu departamento de tecnologia durante o contrato.</p>
          <div id="bq-terms"></div>${lista(beneficios)}
          <p>O escopo e os limites de atendimento são definidos na proposta.</p></div>
        </details>
        <details class="bq-details bq-extra"><summary>Infraestrutura fora do plano <span id="bq-infra-value"></span></summary>
          <div class="bq-list"><label for="bq-infra">Custo mensal opcional em reais</label>
          <input type="text" inputmode="decimal" id="bq-infra" maxlength="9" placeholder="0,00" aria-describedby="bq-help">
          <p id="bq-help">A hospedagem está incluída durante o plano. Este custo só entra nos meses sem cobertura.</p>
          <p id="bq-warning" hidden role="alert">Digite de 0 a 999999,99. Mantivemos o último valor válido.</p></div>
        </details>
        </div>
        <div class="bq-contract"><h3 id="bq-name"></h3><div id="bq-costs"></div><p id="bq-service"></p></div>
        <button type="button" class="bz-diag-action bq-advance"></button>
        <button type="button" class="bq-previous"></button>
      </div>
      <div class="bq-panel">
        <div class="bq-overline">Comparar custos ao longo de</div>
        <div class="bq-periods" role="group" aria-label="Período de comparação">
          ${[1,2,3,5].map(n=>`<button type="button" data-years="${n}">${periodo(n)}</button>`).join('')}
        </div>
        <div class="bq-results" aria-live="polite" aria-atomic="true">
          <div id="bq-label"></div><strong id="bq-saving"></strong>
          <div class="bq-return">${icone('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>')}<span id="bq-payback"></span></div>
        </div>
        <div id="bq-after"></div><div id="bq-graph"></div>
        <div class="bq-stat"><i></i>Ferramentas por assinatura <b id="bq-rent"></b></div>
        <div class="bq-stat bq-own"><i></i>Custo total no período <b id="bq-total"></b></div>
        <div id="bq-breakdown"></div>

        <button class="bz-diag-action bq-next" type="button">Solicitar diagnóstico gratuito ${seta}</button>
        <p class="bq-note">Estimativa com substituição integral, sem reajustes ou renovação do plano. APIs externas e manutenção adicional não incluídas.</p>
      </div>`;
    let etapa = 1;
    function trocar(n) {
      etapa = n;
      el.dataset.etapa = n;
      $('#bq-step').textContent = 'ETAPA '+n+' DE 3';
      $('.bq-first').hidden = n !== 1;
      $('.bq-second').hidden = n !== 2;
      $('.bq-contract').hidden = n === 1;
      $('.bq-refbox').hidden = n === 2;
      $('.bq-panel').hidden = n !== 3;
      $('.bq-advance').hidden = n === 3;
      $('.bq-advance').textContent = n === 1 ? 'Escolher implementação e suporte →' : 'Ver minha economia →';
      $('.bq-previous').hidden = n === 1;
      $('.bq-previous').textContent = n === 2 ? '← Voltar aos produtos' : '← Editar plano';
      el.scrollTop = 0;
      if (el.open) $('#bq-title').focus({preventScroll:true});
    }
    trocar(1);
    let anterior;
    function desenhar() {
      const { produto, meses, anos, infraCentavos } = escolha;
      const {item,mensal,implementacao,investimento,custo,assinaturas,total,economia,retorno} = calcular(escolha);
      const texto = (id,v) => { $('#bq-'+id).textContent = v; };
      for (const [attr, value] of [['product',produto],['term',meses],['years',anos]]) {
        for (const btn of quote.querySelectorAll('[data-'+attr+']')) {
          btn.setAttribute('aria-pressed', String(btn.dataset[attr] === String(value)));
        }
      }
      if (anterior !== produto) {
        anterior = produto;
        const completo = produto === 'empresa';
        texto('feat', completo ? 'do empresarial' : 'do CRM');
        $('#bq-features').innerHTML = (completo ? '<strong>Tudo do CRM, mais</strong>'+lista(adicionais)+'<strong>CRM incluído</strong>' : '') + lista(crm);
        for (const btn of quote.querySelectorAll('[data-term]')) {
          const n = Number(btn.dataset.term);
          btn.querySelector('b').textContent = n ? compacto(item.mensal)+'/mês' : compacto(item.preco);
        }
        $('[data-term="6"] small').textContent = 'Implementação por ' + compacto(item.preco / 2) + ' (−50%)';
        $('#bq-terms').innerHTML = [6,12].map(n => {
          const op = calcular({...escolha, meses:n});
          return `<p><strong>${n} meses · ${compacto(op.investimento)}</strong><br>${compacto(op.implementacao)} de implementação + ${n} × ${compacto(item.mensal)}</p>`;
        }).join('');
        $('#bq-prices').innerHTML = [...item.itens,['Total mensal',mensal]].map(([nome,valor])=>`<div>${nome}<b>${reais(valor)}</b></div>`).join('');
        texto('month',compacto(mensal*12)+' por ano em assinaturas');
      }
      texto('name',item.nome);
      $('#bq-costs').innerHTML = '<div>Implementação <b>'+(implementacao ? compacto(implementacao) : 'Grátis')+'</b></div>'+
        (meses ? '<div>Evolução tecnológica <b>'+meses+' × '+compacto(item.mensal)+'</b></div>' : '')+
        '<div>Total contratado <b>'+compacto(investimento)+'</b></div>';
      texto('service',meses ? 'Inclui hospedagem, suporte 24 horas e melhorias por '+meses+' meses. Depois, o sistema continua seu, sem licença mensal obrigatória.' : 'Pagamento único pela implementação. A licença de uso é permanente.');
      texto('infra-value',compacto(infraCentavos)+'/mês');
      texto('label',(economia < 0 ? 'Custo adicional' : economia === 0 ? 'Custos iguais' : 'Sua economia estimada')+' em '+periodo(anos));
      texto('saving',reais(Math.abs(economia)));
      quote.classList.toggle('bq-negative', economia < 0);
      const antes = retorno && retorno * mensal > custo(retorno);
      texto('payback', meses ? (retorno ? 'Com o plano, o investimento se paga no '+retorno.toLocaleString('pt-BR')+'º mês.' : 'Sem retorno apenas com essas assinaturas') : retorno ? 'Retorno estimado em '+(antes ? 'menos de ' : '')+retorno.toLocaleString('pt-BR')+' meses' : 'Sem retorno apenas com essas assinaturas');
      if (meses && retorno && retorno > 12*anos) texto('payback','O custo inclui '+meses+' meses de serviços. Retorno previsto no '+retorno+'º mês.');
      texto('after',meses && mensal > infraCentavos ? 'Após o plano, a economia estimada é de '+reais(mensal-infraCentavos)+' por mês.' : '');
      texto('rent',reais(assinaturas));
      texto('total',reais(total));
      const partes = [implementacao ? compacto(implementacao)+' de implementação' : 'Implementação grátis'];
      if (meses) partes.push(meses+' × '+compacto(item.mensal));
      if (total > investimento) partes.push(compacto(total-investimento)+' de infraestrutura');
      texto('breakdown',partes.join(' + '));
      texto('selection',item.nome+' · '+(meses ? 'Evolução por '+meses+' meses' : 'Somente implementação')+' · '+reais(total)+' em '+periodo(anos));
      grafico($('#bq-graph'), anos*12, mensal, custo);
    }
    quote.addEventListener('click', event => {
      const btn = event.target.closest('button');
      if (!btn) return;
      if (btn.classList.contains('bq-advance')) return trocar(etapa+1);
      if (btn.classList.contains('bq-previous')) return trocar(etapa-1);
      if (btn.classList.contains('bq-next')) { mostrarEtapa(el,false); return; }
      if (btn.dataset.product) escolha.produto = btn.dataset.product;
      if (btn.dataset.term) escolha.meses = Number(btn.dataset.term);
      if (btn.dataset.years) escolha.anos = Number(btn.dataset.years);
      desenhar();
    });
    const input = $('#bq-infra');
    input.addEventListener('input', () => {
      const raw = input.value.trim().replace(/\.(?=\d{3}(?:,|$))/g,'');
      const ok = /^\d{0,6}([.,]\d{0,2})?$/.test(raw) && !/^[.,]$/.test(raw);
      input.setAttribute('aria-invalid', String(!ok));
      $('#bq-warning').hidden = ok;
      $('.bq-next').disabled = !ok;
      $('.bq-advance').disabled = !ok;
      $('.bq-previous').disabled = !ok;
      if (!ok) return;
      escolha.infraCentavos = Math.round(Number(raw.replace(',','.'))*100);
      desenhar();
    });
    $('.bq-back').addEventListener('click', () => mostrarEtapa(el,true));
    desenhar();
  }

  function grafico(destino, fim, mensal, custo) {
    const max = Math.max(fim*mensal,custo(fim));
    const x = m => 6 + 366*m/fim;
    const y = valor => 100 - 91*valor/max;
    const curva = fn => Array.from({length:fim+1},(_,m) => x(m).toFixed(2)+','+y(fn(m)).toFixed(2)).join(' ');
    const marcas = fim === 12 ? [0,3,6,9,12] : Array.from({length:fim/12+1},(_,i)=>12*i);
    const linha = (fn, cor) => `<polyline points="${curva(fn)}" fill="none" stroke="${cor}" stroke-width="2.8" stroke-linejoin="round"/>
      <circle cx="372" cy="${y(fn(fim))}" r="4" fill="${cor}" stroke="#10212a" stroke-width="1.5"/>`;
    destino.innerHTML = `<svg aria-hidden="true" viewBox="0 0 378 108">
      <defs><linearGradient id="bq-fill" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#53e4ad" stop-opacity=".28"/><stop offset="1" stop-color="#53e4ad" stop-opacity=".03"/></linearGradient></defs>
      ${[10,40,70,100].map(h=>`<path d="M6 ${h}H372" stroke="#ffffff26" stroke-dasharray="3 4"/>`).join('')}
      <polygon fill="url(#bq-fill)" points="6,100 372,${y(fim*mensal)} ${curva(custo).split(' ').reverse().join(' ')}"/>
      ${linha(m=>m*mensal,'#ffd338')}${linha(custo,'#53e4ad')}</svg>
      <div>${marcas.map(m=>'<span>'+(m===0?'Início':fim===12?m+' m':m/12+'a')+'</span>').join('')}</div>`;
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

  function openAutomaticPrompt() {
    if (automaticHandled) return;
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
