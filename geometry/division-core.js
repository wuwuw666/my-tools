(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DivisionLesson = api;
})(typeof window === 'undefined' ? globalThis : window, function () {
  'use strict';

  const examples = [
    { a: '7.2', b: '3', answer: '2.4', topic: '商的小数点对齐', tip: '除到小数部分时，商的小数点要和被除数的小数点对齐。' },
    { a: '0.84', b: '4', answer: '0.21', topic: '个位先商 0', tip: '整数部分不够商 1，先在商的个位写 0，再点小数点。' },
    { a: '6.03', b: '3', answer: '2.01', topic: '中间的 0 不能漏', tip: '十分位不够商 1，也要商 0 占位；否则百分位就站错了位置。' },
    { a: '1.2', b: '5', answer: '0.24', topic: '补 0 继续除', tip: '原来的数字除完还有余数，可以在小数末尾补 0，数的大小不变。' },
    { a: '7.2', b: '0.3', answer: '24', topic: '两个数同时扩大', tip: '除数乘 10 变成整数，被除数也乘 10，商不变。' },
    { a: '4.68', b: '1.2', answer: '3.9', topic: '移动后仍有小数', tip: '转化为 46.8 ÷ 12 后，按小数除以整数的方法继续算。' },
    { a: '3', b: '0.12', answer: '25', topic: '移动时补足数位', tip: '两个数都乘 100：3 变成 300，0.12 变成 12。' },
    { a: '10', b: '3', answer: '3.333…', topic: '进阶 · 循环小数', tip: '余数不断重复，商里的 3 也不断重复；取近似值时要写 ≈。', recurring: true }
  ];

  // 将十进制字符串向右移动指定小数位
  function shiftDecimal(value, places) {
    const [whole, fraction = ''] = value.split('.');
    const digits = whole + fraction.padEnd(places, '0');
    const split = whole.length + places;
    const integer = digits.slice(0, split).replace(/^0+(?=\d)/, '');
    return integer + (digits.slice(split) ? '.' + digits.slice(split) : '');
  }

  function placeName(integerDigits, col) {
    return (
      {
        4: '万位',
        3: '千位',
        2: '百位',
        1: '十位',
        0: '个位',
        '-1': '十分位',
        '-2': '百分位',
        '-3': '千分位',
        '-4': '万分位'
      }[integerDigits - col - 1] || '对应数位'
    );
  }

  // 清洗自定义输入的正数字符串
  function normalizePositiveDecimal(raw, label) {
    const s = String(raw ?? '')
      .normalize('NFKC')
      .trim();
    if (!/^\d+(?:\.\d+)?$/.test(s)) {
      throw Error(`${label}请填写正整数或正小数，例如 7.2 或 0.12。`);
    }
    let [whole, frac = ''] = s.split('.');
    whole = whole.replace(/^0+(?=\d)/, '');
    frac = frac.replace(/0+$/, '');
    if (frac.length > 3) {
      throw Error(`${label}最多输入 3 位小数，这样竖式更清楚。`);
    }
    const normalized = frac ? `${whole}.${frac}` : whole;
    if (/^0(?:\.0*)?$/.test(normalized)) {
      throw Error(`${label}必须大于 0。`);
    }
    return normalized;
  }

  // 按四舍五入计算保留两位小数的近似值（用于循环/未除尽自定义算式）
  function roundToTwo(integerPart, fracDigits) {
    if (fracDigits.length < 3) {
      return `${integerPart}.${fracDigits.padEnd(2, '0')}`;
    }
    const base = BigInt(integerPart + fracDigits.slice(0, 2));
    const third = Number(fracDigits[2]);
    const rounded = third >= 5 ? base + 1n : base;
    const str = rounded.toString().padStart(3, '0');
    return `${str.slice(0, -2)}.${str.slice(-2)}`;
  }

  // 构造竖式全过程（同时服务 8 个预设例题与自定义算式）
  function buildFromExample(example, isCustom) {
    const shift = (example.b.split('.')[1] || '').length;
    const dividend = shiftDecimal(example.a, shift);
    const divisor = Number(shiftDecimal(example.b, shift));
    const integerDigits = dividend.split('.')[0].length;
    const state = {
      ready: false,
      converted: false,
      digits: dividend.replace('.', ''),
      integerDigits,
      dividendPoint: dividend.includes('.'),
      quotient: [],
      dot: false,
      rows: [],
      focus: null,
      arrow: null
    };
    const steps = [];
    const rounds = [];

    function add(kind, title, calculation, explanation, focus = null, arrow = null) {
      state.focus = focus;
      state.arrow = arrow;
      steps.push({ kind, title, calculation, explanation, board: JSON.parse(JSON.stringify(state)) });
    }

    add(
      'read',
      '先认清两个数',
      `${example.a} ÷ ${example.b}`,
      `${example.a} 是被除数，${example.b} 是除数。${example.tip}`
    );

    if (shift) {
      const factor = 10 ** shift;
      add(
        'rule',
        '先让除数变成整数',
        `被除数和除数都 × ${factor}`,
        `商不变规律：被除数和除数同时乘相同的数（0 除外），商不变。除数有 ${shift} 位小数，两个数的小数点都向右移动 ${shift} 位。`
      );
      state.converted = true;
      const padding = Math.max(0, shift - (example.a.split('.')[1] || '').length);
      add(
        'transform',
        '两个数一起变，商不变',
        `${example.a} ÷ ${example.b} = ${dividend} ÷ ${divisor}`,
        `${example.a} × ${factor} = ${dividend}，${example.b} × ${factor} = ${divisor}。${
          padding
            ? `被除数移动时位数不够，补 ${padding} 个 0，得到 ${dividend}。`
            : '只把除数变大、被除数不变，商就会变，所以一定要同步移动。'
        }`
      );
    }

    state.ready = true;
    add(
      'setup',
      '把数写进竖式',
      `${dividend} ÷ ${divisor}`,
      '被除数写在里面，除数写在左边，商写在横线上方。从被除数左边开始，一位一位往右算。'
    );

    let col = 0;
    let current = Number(state.digits[0]);
    let round = 0;
    let detectedRecurring = !!example.recurring;
    const originalDigitLen = state.digits.length;
    const seenRemainders = new Map();
    let repeatNote = '';
    const maxCustomFracDigits = 4;

    while (true) {
      if (current < divisor && col < integerDigits - 1) {
        add(
          'look',
          '这一位不够，连同下一位看',
          `${current} < ${divisor}`,
          `${current} 里面不够分出 1 个 ${divisor}，还没到个位，先不写商。把下一位连起来看。`,
          { target: 'dividend', col }
        );
        col++;
        current = current * 10 + Number(state.digits[col]);
        add(
          'group',
          '连起来，再试除',
          `现在看 ${current}`,
          `连同下一位得到 ${current}，从这里开始试商；商要写在当前这一位的上方。`,
          { target: 'dividend', col }
        );
        continue;
      }

      const digit = Math.floor(current / divisor);
      const product = divisor * digit;
      const remainder = current - product;
      state.quotient.push({ digit, col });
      const zeroReason =
        col === integerDigits - 1
          ? '个位不够商 1，先写 0 占住个位。'
          : '这一位不够商 1，也要写 0 占位，不能跳过。';
      add(
        'divide',
        digit === 0 ? '这一位商 0，不能漏' : `试商：这一位写 ${digit}`,
        `${current} ÷ ${divisor}，商 ${digit}`,
        `${
          digit === 0
            ? zeroReason
            : `${divisor} × ${digit} = ${product}，不超过 ${current}；${divisor} × ${digit + 1} = ${divisor * (digit + 1)}，就超过了。`
        } 把 ${digit} 写在${placeName(integerDigits, col)}。`,
        { target: 'quotient', col }
      );

      state.rows.push({ kind: 'product', text: String(product), end: col, round, span: String(current).length });
      add(
        'multiply',
        '乘：看看分走多少',
        `${divisor} × ${digit} = ${product}`,
        `用除数乘刚写的商 ${digit}，得到 ${product}，写在当前计算的 ${current} 下方，末位对齐。`,
        { target: 'row', index: state.rows.length - 1 }
      );

      state.rows.push({ kind: 'remainder', text: String(remainder), end: col, round });
      rounds.push({ current, digit, product, remainder, col });
      add(
        'subtract',
        '减：还剩多少',
        `${current} − ${product} = ${remainder}`,
        `画横线，再相减，余数是 ${remainder}，比除数 ${divisor} 小。${
          remainder === 0 && col < state.digits.length - 1
            ? '还有数字没落下，不能就此结束。'
            : remainder === 0
              ? '数字也除完了，可以结束。'
              : '还有余数，要继续往下算。'
        }`,
        { target: 'row', index: state.rows.length - 1 }
      );

      // 预设例题中的循环小数（如 10 ÷ 3）沿用原有精确展示逻辑
      if (!isCustom && example.recurring && col >= integerDigits + 2) {
        add(
          'repeat',
          '余数相同，计算就会重复',
          '1 → 补 0 得 10 → 商 3 → 余 1',
          '每次都是 10 ÷ 3，商 3，余 1。再补 0 还是 10，所以后面会有无穷多个 3，不能当作除尽了。'
        );
        break;
      }

      if (remainder === 0 && col === state.digits.length - 1) break;

      // 自定义题：在小数补 0 阶段检测余数重复或超过 4 位小数时优雅停止
      if (isCustom && col >= originalDigitLen - 1 && col >= integerDigits - 1) {
        const fracCount = col - integerDigits + 1;
        if (fracCount >= 3 && seenRemainders.has(remainder)) {
          detectedRecurring = true;
          repeatNote = `余数 ${remainder} 再次出现，说明后面会按同样的节奏不断重复，不能当作除尽。`;
          add('repeat', '余数重复，进入循环', `余数 ${remainder} 再次出现`, repeatNote);
          break;
        }
        if (fracCount >= maxCustomFracDigits) {
          detectedRecurring = true;
          repeatNote = `已经除到第 ${maxCustomFracDigits} 位小数且仍有余数 ${remainder}，这里先停下展示；题目要求保留小数位数时再按四舍五入写 ≈。`;
          add('repeat', '小数位较多，先演示到这里', `余数仍为 ${remainder}`, repeatNote);
          break;
        }
        if (fracCount >= 0 && !seenRemainders.has(remainder)) {
          seenRemainders.set(remainder, col);
        }
      }

      if (col === integerDigits - 1) {
        state.dot = true;
        const wasInteger = !state.dividendPoint;
        state.dividendPoint = true;
        add(
          'point',
          '商的小数点，对齐写',
          '商的小数点 ↑ 对齐被除数的小数点',
          `整数部分算完了，接下来算十分位。在商的个位右边点上小数点，和${shift ? '转化后的' : ''}被除数小数点上下对齐。${
            wasInteger ? '这里把整数看成末尾带小数点的数，再补 0。' : ''
          }`,
          { target: 'point' }
        );
      }

      if (col === state.digits.length - 1) {
        state.digits += '0';
        state.dividendPoint = true;
        const withPoint = state.digits.slice(0, integerDigits) + '.' + state.digits.slice(integerDigits);
        add(
          'append',
          '还有余数，在末尾补 0',
          `${dividend} = ${withPoint}`,
          `余数是 ${remainder}。在被除数的小数末尾补一个 0，数的大小不变，可以继续除到${placeName(integerDigits, col + 1)}。补 0 不是把被除数乘 10。`,
          { target: 'dividend', col: col + 1 }
        );
      }

      col++;
      current = remainder * 10 + Number(state.digits[col]);
      const last = state.rows.length - 1;
      state.rows[last] = { ...state.rows[last], kind: 'working', text: String(current), end: col };
      add(
        'bring',
        '落：把下一位落下来',
        `${remainder} × 10 + ${state.digits[col]} = ${current}`,
        `余下的 ${remainder} 个上一位单位，换成 ${remainder * 10} 个这一位单位，再加上落下的 ${state.digits[col]}，合起来是 ${current}。接着用 ${current} 除以 ${divisor}。`,
        { target: 'row', index: last },
        { col, row: last }
      );
      round++;
    }

    // 计算最终读商字符串
    const quotientDigits = state.quotient.map(q => q.digit).join('');
    const intQCount = state.quotient.filter(q => q.col < integerDigits).length;
    const rawQuotient = state.dot
      ? quotientDigits.slice(0, intQCount) + '.' + quotientDigits.slice(intQCount)
      : quotientDigits;
    const finalAnswer = isCustom ? rawQuotient + (detectedRecurring ? '…' : '') : example.answer;
    const resolvedExample = isCustom ? { ...example, answer: finalAnswer, recurring: detectedRecurring } : example;

    if (!isCustom) {
      add(
        'result',
        resolvedExample.recurring ? '用省略号表示继续重复' : '除完了，读出商',
        `${resolvedExample.a} ÷ ${resolvedExample.b} = ${resolvedExample.answer}`,
        resolvedExample.recurring
          ? '3.333… 是循环小数，省略号表示 3 一直重复，并不是到第三位就停止。'
          : '按从左到右的顺序读商，注意小数点和占位的 0。' + resolvedExample.tip
      );
      add(
        'check',
        resolvedExample.recurring ? '检查循环和近似值' : '用乘法验算',
        resolvedExample.recurring ? '3 × 3 = 9，10 − 9 = 1' : `${resolvedExample.answer} × ${resolvedExample.b} = ${resolvedExample.a}`,
        resolvedExample.recurring
          ? '整数部分商 3、余 1；后面每次补 0 都商 3、余 1，这验证了循环规律。只有题目要求保留两位小数时，才看第三位是 3（小于 5），写 10 ÷ 3 ≈ 3.33；不能写成 10 ÷ 3 = 3.33。'
          : '商 × 原来的除数 = 原来的被除数，计算正确。验算时用原题中的数。'
      );
    } else {
      add(
        'result',
        detectedRecurring ? '未除尽，用省略号表示继续' : '除完了，读出商',
        `${resolvedExample.a} ÷ ${resolvedExample.b} = ${finalAnswer}`,
        detectedRecurring
          ? `${finalAnswer} 表示后面还有数字，不能直接当作精确除尽。`
          : '按从左到右读出商，特别核对商的小数点位置和占位的 0。'
      );
      if (detectedRecurring) {
        const [intPart, fracPart = ''] = rawQuotient.split('.');
        const approx = roundToTwo(intPart, fracPart);
        add(
          'check',
          '按精度取近似值',
          `${resolvedExample.a} ÷ ${resolvedExample.b} ≈ ${approx}（保留两位小数）`,
          `如果要保留两位小数，要看千分位（第三位小数）来四舍五入，写作 ${resolvedExample.a} ÷ ${resolvedExample.b} ≈ ${approx}，不能写成 = ${approx}。`
        );
      } else {
        add(
          'check',
          '用乘法验算',
          `${finalAnswer} × ${resolvedExample.b} = ${resolvedExample.a}`,
          '商 × 原来的除数 = 原来的被除数，说明这一题算对了。'
        );
      }
    }

    return {
      example: resolvedExample,
      dividend,
      divisor,
      shift,
      integerDigits,
      rounds,
      steps,
      columns: state.digits.length,
      roundCount: round + 1
    };
  }

  function build(index) {
    const example = examples[index];
    if (!example) throw Error('请选择已有的竖式例题。');
    return buildFromExample(example, false);
  }

  // 构建自定义除法竖式演示（供家长/孩子输入作业错题或小数练习一键跳转）
  function buildCustom(aInput, bInput) {
    const a = normalizePositiveDecimal(aInput, '被除数');
    const b = normalizePositiveDecimal(bInput, '除数');
    const shift = (b.split('.')[1] || '').length;
    const dividend = shiftDecimal(a, shift);
    const divisor = Number(shiftDecimal(b, shift));
    if (!Number.isInteger(divisor) || divisor < 1 || divisor > 999) {
      throw Error('除数变成整数后需在 1～999 之间，方便在竖式里一步步看清。');
    }
    if (dividend.replace('.', '').length > 7) {
      throw Error('被除数转化后有效数字超过 7 位，请换一个更适合竖式演示的数。');
    }
    const example = {
      a,
      b,
      answer: '',
      topic: '自定义算式',
      tip: '先看除数是不是整数，再从左到右一位一位试商。'
    };
    return buildFromExample(example, true);
  }

  function canBuildCustom(aInput, bInput) {
    try {
      buildCustom(aInput, bInput);
      return true;
    } catch {
      return false;
    }
  }

  return { examples, build, buildCustom, canBuildCustom, shiftDecimal, placeName };
});
