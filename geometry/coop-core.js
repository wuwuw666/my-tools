(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CoopLesson = api;
})(typeof window === 'undefined' ? globalThis : window, function () {
  'use strict';

  const CHICKEN_LEGS = 2;
  const RABBIT_LEGS = 4;
  const EXTRA_PER_RABBIT = RABBIT_LEGS - CHICKEN_LEGS;

  // 预置梯度题：第一题固定保留经典 17 头 42 腿
  const presets = [
    { id: 'classic-17', label: '17 头 · 42 条腿（经典）', heads: 17, targetLegs: 42 },
    { id: 'easy-8', label: '8 头 · 26 条腿（入门）', heads: 8, targetLegs: 26 },
    { id: 'mid-12', label: '12 头 · 32 条腿（练手）', heads: 12, targetLegs: 32 },
    { id: 'challenge-20', label: '20 头 · 54 条腿（进阶）', heads: 20, targetLegs: 54 }
  ];

  // 校验头数和腿数是否构成合法的鸡兔同笼问题，返回求解结果
  function validateProblem(headsInput, legsInput) {
    const heads = Number(headsInput);
    const targetLegs = Number(legsInput);
    if (!Number.isInteger(heads) || heads < 2 || heads > 30) {
      throw Error('头数请填写 2～30 之间的整数，方便在笼子里一只只数清。');
    }
    if (!Number.isInteger(targetLegs) || targetLegs < 0) {
      throw Error('总腿数请填写整数。');
    }
    const minLegs = heads * CHICKEN_LEGS;
    const maxLegs = heads * RABBIT_LEGS;
    if (targetLegs < minLegs || targetLegs > maxLegs) {
      throw Error(`${heads} 只动物全部是鸡有 ${minLegs} 条腿，全部是兔有 ${maxLegs} 条腿，请在这之间选择。`);
    }
    if ((targetLegs - minLegs) % EXTRA_PER_RABBIT !== 0) {
      throw Error('鸡 2 条腿、兔 4 条腿，总腿数必须是偶数，否则凑不齐整只动物。');
    }
    const missingLegs = targetLegs - minLegs;
    const rabbits = missingLegs / EXTRA_PER_RABBIT;
    const chickens = heads - rabbits;
    return {
      heads,
      targetLegs,
      chickenLegs: CHICKEN_LEGS,
      rabbitLegs: RABBIT_LEGS,
      startingLegs: minLegs,
      extraPerRabbit: EXTRA_PER_RABBIT,
      missingLegs,
      rabbits,
      chickens
    };
  }

  // 根据当前兔子数量计算笼内状态
  function evaluateState(problem, rabbitCount) {
    if (!Number.isInteger(rabbitCount) || rabbitCount < 0 || rabbitCount > problem.heads) {
      throw Error('兔子数量超出笼内总头数范围。');
    }
    const chickens = problem.heads - rabbitCount;
    const legs = problem.startingLegs + rabbitCount * EXTRA_PER_RABBIT;
    const gap = problem.targetLegs - legs;
    return {
      rabbits: rabbitCount,
      chickens,
      legs,
      gap,
      solved: gap === 0
    };
  }

  return { presets, validateProblem, evaluateState };
});
