import test from 'node:test';
import assert from 'node:assert/strict';
import { calcular, resumo } from '../public/cotacao.mjs';

const base = { produto: 'empresa', meses: 0, anos: 5, infraCentavos: 0 };

test('referências de assinaturas, economia e retorno sem plano', () => {
  for (const [produto, mensal, retorno, valores] of [
    ['crm', 400, 10, [800, 5600, 10400, 20000]],
    ['empresa', 1258, 7, [7096, 22192, 37288, 67480]]
  ]) {
    for (const [i, anos] of [1, 2, 3, 5].entries()) {
      const q = calcular({ ...base, produto, anos });
      assert.equal(q.mensal, mensal * 100);
      assert.equal(q.retorno, retorno);
      assert.equal(q.economia, valores[i] * 100);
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
  for (const invalido of [{ meses: 7 }, { anos: 4 }, { produto: 'outro' }, { infraCentavos: -1 }]) {
    assert.equal(resumo({ ...base, ...invalido }), null);
  }
});
