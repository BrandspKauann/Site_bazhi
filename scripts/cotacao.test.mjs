import test from 'node:test';
import assert from 'node:assert/strict';
import { calcular, resumo, simular } from '../public/cotacao.mjs';

const base = { produto: 'empresa', meses: 0, anos: 5, infraCentavos: 0 };

test('referências de assinaturas, economia e retorno sem plano', () => {
  for (const [produto, mensal, retorno, valores] of [
    ['crm', 400, 10, [800, 5600, 10400, 15200, 20000]],
    ['empresa', 1258, 7, [7096, 22192, 37288, 52384, 67480]]
  ]) {
    for (const [i, anos] of [1, 2, 3, 4, 5].entries()) {
      const q = calcular({ ...base, produto, anos });
      assert.equal(q.mensal, mensal * 100);
      assert.equal(q.retorno, retorno);
      assert.equal(q.economia, valores[i] * 100);
      const gastos = q.item.itens.map(([, custo]) => custo);
      const esperado = { mensal: q.mensal, anual: mensal * 1200, assinaturas: q.assinaturas,
        economia: q.economia, retorno };
      assert.deepEqual(simular(produto, anos, gastos), esperado);
      assert.deepEqual(simular(produto, anos, [...gastos, 0]), esperado);
    }
  }
});

test('contrato sem renovação e infraestrutura só fora da cobertura', () => {
  for (const [produto, meses, inicial, total] of [
    ['crm', 6, 2000, 11000], ['crm', 12, 0, 18000],
    ['empresa', 6, 4000, 16000], ['empresa', 12, 0, 24000]
  ]) {
    const q = calcular({ ...base, produto, meses, infraCentavos: 12537 });
    assert.equal(q.custo(0), inicial * 100);
    assert.equal(q.custo(meses), total * 100);
    assert.equal(q.total, total * 100 + (60 - meses) * 12537);
    assert.ok(q.custo(q.retorno) <= q.mensal * q.retorno);
    assert.ok(q.custo(q.retorno - 1) > q.mensal * (q.retorno - 1));
  }
});

test('custo adicional, ausência de retorno e opções inválidas', () => {
  const umAno = { ...base, meses: 12, anos: 1 };
  assert.match(resumo(umAno), /Custo adicional/);
  assert.equal(calcular(umAno).economia, -890400);
  assert.equal(calcular({ ...base, infraCentavos: 125800 }).retorno, null);
  for (const invalido of [{ meses: 7 }, { anos: 6 }, { produto: 'outro' }, { infraCentavos: -1 }]) {
    assert.equal(resumo({ ...base, ...invalido }), null);
  }
});

test('cotação sem simulação informa apenas a oferta escolhida', () => {
  const texto = (produto, meses) => resumo({produto, meses}).replaceAll('\u00a0', ' ');
  assert.equal(texto('crm', 0), 'CRM próprio · Somente implementação\nImplementação R$ 4.000,00');
  assert.equal(texto('crm', 6), 'CRM próprio com evolução por 6 meses\nImplementação R$ 2.000,00 + 6 × R$ 1.500,00');
  assert.equal(texto('empresa', 12), 'Empresarial completo com evolução por 12 meses\nImplementação R$ 0,00 + 12 × R$ 2.000,00');
  const simples = {produto: 'crm', meses: 0};
  for (const invalido of [null, [], {}, {produto: 'crm'}, {...simples, produto: 'constructor'},
    {...simples, meses: '0'}, {...simples, anos: 2}, {...simples, infraCentavos: 0},
    {...simples, gastos: [123]}, {...base, implementacao: 0}]) {
    assert.equal(resumo(invalido), null);
  }
});

test('gastos personalizados, centavos, saldo negativo e ausência de retorno', () => {
  assert.deepEqual(simular('crm', 1, [40000, 10050]), {
    mensal: 50050, anual: 600600, assinaturas: 600600, economia: 200600, retorno: 8
  });
  assert.deepEqual(simular('crm', 1, [10000]), {
    mensal: 10000, anual: 120000, assinaturas: 120000, economia: -280000, retorno: 40
  });
  assert.deepEqual(simular('empresa', 4, [0, 0, 0, 0, 0]), {
    mensal: 0, anual: 0, assinaturas: 0, economia: -800000, retorno: null
  });
  assert.equal(simular('crm', 1, [99999999]).retorno, 1);
});

test('simulação recusa períodos, quantidades e custos inválidos', () => {
  for (const invalido of [null, {}, [], Array(1), [1, 2, 3], [-1], [0.5], [NaN],
    [Infinity], ['100'], [0, 100000000]]) {
    assert.equal(simular('crm', 1, invalido), null);
  }
  for (const anos of [0, 6, 2.5, '3', null]) assert.equal(simular('crm', anos, [0]), null);
  assert.equal(simular('empresa', 1, [0]), null);
  assert.equal(simular('constructor', 1, [0]), null);
});
