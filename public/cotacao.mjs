// Todos os valores monetários usados nas contas estão em centavos.
const ferramentas = [
  ['CRM comercial', 40000],
  ['E-mail marketing', 15000],
  ['Automação de processos', 11000],
  ['Gestão de RH · Sólides', 25900],
  ['Gestão financeira · Omie', 33900]
];

export const produtos = {
  crm: { nome: 'CRM próprio', preco: 400000, mensal: 150000, itens: ferramentas.slice(0, 1) },
  empresa: { nome: 'Empresarial completo', preco: 800000, mensal: 200000, itens: ferramentas }
};

const formato = new Intl.NumberFormat('pt-BR', {style: 'currency', currency: 'BRL'});
export const reais = valor => formato.format(valor / 100);
export const periodo = anos => anos === 1 ? '1 ano' : anos + ' anos';

const prazoValido = anos => Number.isInteger(anos) && anos >= 1 && anos <= 5;
const valorValido = valor => Number.isSafeInteger(valor) && valor >= 0 && valor <= 99999999;

export function oferta(produto, meses) {
  if (!['crm', 'empresa'].includes(produto) || ![0, 6, 12].includes(meses)) return null;
  const item = produtos[produto];
  const implementacao = item.preco * (12 - meses) / 12;
  return { item, meses, implementacao };
}

function comparar({item, meses, implementacao}, mensal, anos, infraCentavos) {
  const investimento = implementacao + meses * item.mensal;
  const custo = mes => implementacao + Math.min(mes, meses) * item.mensal +
    Math.max(0, mes - meses) * infraCentavos;
  const assinaturas = mensal * anos * 12;
  const total = custo(anos * 12);
  const economia = assinaturas - total;
  // Durante a evolução, o plano custa mais que as assinaturas. Só após
  // o fim do contrato a diferença pode ser recuperada.
  const retorno = mensal > infraCentavos
    ? meses + Math.ceil((investimento - meses * mensal) / (mensal - infraCentavos))
    : null;
  return {item, mensal, implementacao, investimento, custo, assinaturas, total, economia, retorno};
}

export function calcular(dados) {
  const { produto, meses, anos, infraCentavos } = dados ?? {};
  const plano = oferta(produto, meses);
  if (!plano || !prazoValido(anos) || !valorValido(infraCentavos)) return null;
  const mensal = plano.item.itens.reduce((soma, [, custo]) => soma + custo, 0);
  return comparar(plano, mensal, anos, infraCentavos);
}

// A calculadora é opcional e usa apenas a implementação avulsa.
export function simular(produto, anos, gastos) {
  const plano = oferta(produto, 0);
  if (!plano || !prazoValido(anos) || !Array.isArray(gastos)) return null;
  const campos = plano.item.itens.length;
  if (gastos.length !== campos && gastos.length !== campos + 1) return null;
  let mensal = 0;
  for (const custo of gastos) {
    if (!valorValido(custo)) return null;
    mensal += custo;
  }
  const { assinaturas, economia, retorno } = comparar(plano, mensal, anos, 0);
  return { mensal, anual: mensal * 12, assinaturas, economia, retorno };
}

export function resumo(dados) {
  if (!dados || typeof dados !== 'object' || Array.isArray(dados) ||
      !Object.hasOwn(dados, 'produto') || !Object.hasOwn(dados, 'meses')) return null;
  const plano = oferta(dados.produto, dados.meses);
  if (!plano) return null;
  const {item, meses, implementacao} = plano;
  const linhas = [
    item.nome + (meses ? ' com evolução por ' + meses + ' meses' : ' · Somente implementação'),
    'Implementação ' + reais(implementacao) + (meses ? ' + ' + meses + ' × ' + reais(item.mensal) : '')
  ];
  if (Object.keys(dados).length === 2) return linhas.join('\n');

  // Continua aceitando o formato de versões anteriores do formulário.
  if (Object.keys(dados).length !== 4 || !Object.hasOwn(dados, 'anos') ||
      !Object.hasOwn(dados, 'infraCentavos')) return null;
  const q = calcular(dados);
  if (!q) return null;
  return [
    ...linhas,
    'Infraestrutura fora do plano ' + reais(dados.infraCentavos) + '/mês',
    'Em ' + periodo(dados.anos) + ' · Assinaturas ' + reais(q.assinaturas) + ' · Sistema ' + reais(q.total),
    (q.economia < 0 ? 'Custo adicional ' : 'Economia estimada ') + reais(Math.abs(q.economia)),
    q.retorno ? 'Retorno em ' + q.retorno + ' meses' : 'Sem retorno pelas assinaturas'
  ].join('\n');
}
