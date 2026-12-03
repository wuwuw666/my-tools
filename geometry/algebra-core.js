(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.AlgebraLesson = api;
})(typeof window === 'undefined' ? globalThis : window, function () {
  'use strict';

  const rules = {
    add: { name: '加上 10', formula: 'a ＋ 10', apply: a => [a, a + 10], operations: ['＋10'] },
    multiply: { name: '乘 4', formula: '4a', apply: a => [a, a * 4], operations: ['×4'] },
    card: { name: '先乘 10，再减 5', formula: '10a − 5', apply: a => [a, a * 10, a * 10 - 5], operations: ['×10', '−5'] }
  };

  function integer(value, min, max) {
    if (!Number.isInteger(value) || value < min || value > max) throw Error('数值超出本实验范围');
    return value;
  }

  function machine(a, rule) {
    integer(a, 1, 20);
    if (!Object.hasOwn(rules, rule)) throw Error('没有这个规则');
    const r = rules[rule];
    return { input: a, values: r.apply(a), operations: r.operations.slice(), formula: r.formula };
  }

  function bars(x, mode) {
    integer(x, 5, 20);
    if (!['more', 'less', 'double'].includes(mode)) throw Error('没有这个关系');
    return {
      base: x,
      result: mode === 'more' ? x + 5 : mode === 'less' ? x - 5 : 2 * x,
      formula: { more: 'x ＋ 5', less: 'x − 5', double: '2x' }[mode]
    };
  }

  function sticks(x) {
    integer(x, 1, 12);
    return { count: x, total: 4 * x, groups: Array.from({ length: x }, () => 4) };
  }

  function square(a) {
    integer(a, 1, 8);
    return { side: a, perimeter: 4 * a, area: a * a, double: 2 * a };
  }

  function substitution(a, b) {
    // a、b 均为整数或半整数，二进制浮点计算结果精确无误差
    integer(a * 2, 2, 20);
    integer(b * 2, 2, 20);
    return [
      { formula: 'a ＋ a', replacement: `${a} ＋ ${a}`, answer: a + a, why: '两个 a 都换成同一个数。' },
      { formula: '2a', replacement: `2 × ${a}`, answer: 2 * a, why: '数字和字母之间省略的是乘号。' },
      { formula: 'a²', replacement: `${a} × ${a}`, answer: a * a, why: '平方是两个 a 相乘，不是 a 乘 2。' },
      { formula: '3a ＋ b', replacement: `3 × ${a} ＋ ${b}`, answer: 3 * a + b, why: '先算 3 × a，再加 b。' },
      { formula: '(a ＋ b) × 2', replacement: `(${a} ＋ ${b}) × 2`, answer: (a + b) * 2, why: '先算括号，再乘 2。' }
    ];
  }

  // 第 6 步“小挑战”：5 道五年级字母表示数量关系核心辨析题
  const challenges = [
    {
      id: 'alg-q1',
      prompt: '每个独立的四边形需要 4 根小棒，摆 x 个这样的四边形一共需要多少根小棒？',
      choices: ['4x', '4 ＋ x', 'x²'],
      expected: '4x',
      explanation: '每个用 4 根，x 个就是 x 组 4 根，写作 4 × x = 4x。'
    },
    {
      id: 'alg-q2',
      prompt: '当 a = 3 时，2a 和 a² 的值分别是多少？',
      choices: ['6 和 9', '6 和 6', '5 和 9'],
      expected: '6 和 9',
      explanation: '2a = 2 × 3 = 6；a² = 3 × 3 = 9。2a 表示两个 a 相加，a² 表示两个 a 相乘。'
    },
    {
      id: 'alg-q3',
      prompt: '小锐有 x 张漫画卡，小谨比小锐少 5 张，小谨有多少张？（x ≥ 5）',
      choices: ['x − 5', '5 − x', 'x ＋ 5'],
      expected: 'x − 5',
      explanation: '比小锐少 5 张，要在小锐的数量 x 上减去 5，写成 x − 5，不能反写成 5 − x。'
    },
    {
      id: 'alg-q4',
      prompt: '如果把数 a 先乘 10，再减 5，下面哪个式子表达正确？',
      choices: ['10a − 5', '10 × (a − 5)', '5a − 10'],
      expected: '10a − 5',
      explanation: '先乘 10 得到 10a，再减 5 得到 10a − 5；加了括号就会变成先减 5 再乘 10。'
    },
    {
      id: 'alg-q5',
      prompt: '当 a = 2.5，b = 1.5 时，(a ＋ b) × 2 的值是多少？',
      choices: ['8', '6.5', '5.5'],
      expected: '8',
      explanation: '先算括号里的 2.5 ＋ 1.5 = 4，再算 4 × 2 = 8。'
    }
  ];

  function checkChallenge(index, choice) {
    const q = challenges[index];
    if (!q) throw Error('没有这道挑战题');
    return {
      correct: choice === q.expected,
      expected: q.expected,
      explanation: q.explanation,
      item: {
        subject: 'math',
        kind: 'algebra',
        questionId: q.id,
        prompt: q.prompt,
        choices: q.choices.slice(),
        expected: q.expected,
        explanation: q.explanation
      }
    };
  }

  return { rules, machine, bars, sticks, square, substitution, challenges, checkChallenge };
});
