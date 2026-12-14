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

export function calcular(dados) {
  const { produto, meses, anos, infraCentavos } = dados ?? {};
  if (!['crm','empresa'].includes(produto) || ![0,6,12].includes(meses) ||
      ![1,2,3,5].includes(anos) || !Number.isSafeInteger(infraCentavos) ||
      infraCentavos < 0 || infraCentavos > 99999999) return null;
  const item = produtos[produto];
  const mensal = item.itens.reduce((soma, [, custo]) => soma + custo, 0);
  const implementacao = item.preco * (12 - meses) / 12;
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

export function resumo(dados) {
  const q = calcular(dados);
  if (!q) return null;
  return [
    q.item.nome + (dados.meses ? ' com evolução por ' + dados.meses + ' meses' : ' · Somente implementação'),
    'Implementação ' + reais(q.implementacao) + (dados.meses ? ' + ' + dados.meses + ' × ' + reais(q.item.mensal) : ''),
    'Infraestrutura fora do plano ' + reais(dados.infraCentavos) + '/mês',
    'Em ' + periodo(dados.anos) + ' · Assinaturas ' + reais(q.assinaturas) + ' · Sistema ' + reais(q.total),
    (q.economia < 0 ? 'Custo adicional ' : 'Economia estimada ') + reais(Math.abs(q.economia)),
    q.retorno ? 'Retorno em ' + q.retorno + ' meses' : 'Sem retorno pelas assinaturas'
  ].join('\n');
}
