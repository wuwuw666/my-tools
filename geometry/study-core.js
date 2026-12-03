(function (root) {
  'use strict';

  const clean = s => String(s).normalize('NFKC').trim();

  // 解析普通十进制整数或小数，返回 BigInt 分子与小数位数
  function decimal(s) {
    s = clean(s);
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(s) || s.length > 40) {
      throw Error('请输入普通小数或整数，例如 0.24');
    }
    const negative = s.startsWith('-');
    s = s.replace(/^[+-]/, '');
    const [a, b = ''] = s.split('.');
    return { n: BigInt((a || '0') + b) * (negative ? -1n : 1n), scale: b.length };
  }

  // 将 BigInt 与小数位格式化为最简小数字符串
  function format(n, scale) {
    n = BigInt(n);
    const sign = n < 0n ? '-' : '';
    let digits = (n < 0n ? -n : n).toString().padStart(scale + 1, '0');
    if (scale) {
      digits = (digits.slice(0, -scale) + '.' + digits.slice(-scale))
        .replace(/0+$/, '')
        .replace(/\.$/, '');
    }
    return n === 0n ? '0' : sign + digits;
  }

  // 精确比较两个十进制数是否相等
  function decimalEqual(a, b) {
    try {
      const x = decimal(a);
      const y = decimal(b);
      return x.n * 10n ** BigInt(y.scale) === y.n * 10n ** BigInt(x.scale);
    } catch {
      return false;
    }
  }

  const normalizeWord = s => clean(s).toLowerCase().replace(/[‘’]/g, "'").replace(/\s+/g, ' ');
  const normalizeChinese = s => clean(s).replace(/[\p{P}\p{Z}\s]/gu, '');

  // 按题型判题
  function matches(kind, actual, expected) {
    if (kind === 'decimal') return decimalEqual(actual, expected);
    if (kind === 'dictation' || kind === 'recitation') {
      return normalizeChinese(actual) === normalizeChinese(expected);
    }
    return normalizeWord(actual) === normalizeWord(expected);
  }

  // 生成本地日期标签 YYYY-MM-DD（避免 UTC 跨日偏移）
  function localDateLabel(input = Date.now()) {
    const d = input instanceof Date ? input : new Date(input);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  // 生成小数乘除法练习题；新增 divide-focus 覆盖五年级除法高频难点
  function exercise(mode = 'mixed', level = 'basic', random = Math.random) {
    const rand = (a, b) => Math.floor(random() * (b - a + 1)) + a;

    if (mode === 'divide-focus') {
      const pattern = rand(0, 3);
      let dividendStr;
      let divisorStr;
      let quotientStr;
      let hint;

      if (pattern === 0) {
        // 难点 1：整数部分不够商 1，个位先商 0
        const d = rand(2, 9);
        const q = rand(11, 89); // 0.11 ~ 0.89
        const p = d * q;
        dividendStr = format(BigInt(p), 2);
        divisorStr = String(d);
        quotientStr = format(BigInt(q), 2);
        hint = '整数部分不够商 1，先在个位写 0 并点上小数点，再继续除。';
      } else if (pattern === 1) {
        // 难点 2：商中间有 0 不能漏
        const d = rand(2, 9);
        const whole = rand(1, 5);
        const hundredth = rand(1, 9);
        const qScaled = whole * 100 + hundredth; // 例如 2.01
        const p = d * qScaled;
        dividendStr = format(BigInt(p), 2);
        divisorStr = String(d);
        quotientStr = format(BigInt(qScaled), 2);
        hint = '十分位不够商 1 时，也要写 0 占位，不能直接跳过。';
      } else if (pattern === 2) {
        // 难点 3：末尾有余数需要补 0 继续除
        const divisors = [4, 5, 8];
        const d = divisors[rand(0, divisors.length - 1)];
        let numerator = rand(1, 39);
        if (numerator % d === 0) numerator += 1;
        // 保证 1 位小数被除数能被 d 除尽（d 为 4/5/8，最多补 1~3 个 0）
        const aScaled = numerator; // 表示 numerator / 10
        const scaleOut = d === 5 ? 2 : d === 4 ? 3 : 4;
        const factor = 10 ** (scaleOut - 1);
        const qVal = (BigInt(aScaled) * BigInt(factor)) / BigInt(d);
        dividendStr = format(BigInt(aScaled), 1);
        divisorStr = String(d);
        quotientStr = format(qVal, scaleOut);
        hint = '原来的数字除完还有余数，在小数末尾补 0 继续除，数值大小不变。';
      } else {
        // 难点 4：除数是小数，同步向右移动小数点（可能需补 0）
        const dScale = level === 'challenge' ? 2 : 1;
        const dInt = dScale === 2 ? rand(12, 45) : rand(2, 9);
        const qInt = rand(3, 35);
        const pInt = dInt * qInt;
        // 有一定概率让被除数是整数，突出补 0 移位
        const makeWhole = random() < 0.5 && dScale === 2;
        if (makeWhole) {
          const factor = 100;
          const exactDivisor = [12, 15, 25, 4, 5, 8][rand(0, 5)];
          const wholeDividend = rand(1, 12) * (exactDivisor % 3 === 0 ? 3 : 1);
          const qExact = (BigInt(wholeDividend) * BigInt(factor)) / BigInt(exactDivisor);
          // 若不能整除则回退为可整除构造
          if (BigInt(wholeDividend) * BigInt(factor) % BigInt(exactDivisor) === 0n) {
            dividendStr = String(wholeDividend);
            divisorStr = format(BigInt(exactDivisor), 2);
            quotientStr = format(qExact, 0);
            hint = '把除数乘 100 变整数，被除数也要乘 100（末尾补两个 0），商不变。';
          } else {
            dividendStr = format(BigInt(pInt), dScale);
            divisorStr = format(BigInt(dInt), dScale);
            quotientStr = String(qInt);
            hint = `被除数和除数同时乘 ${10 ** dScale}，先把除数变成整数再除。`;
          }
        } else {
          const dividendScale = dScale + (random() < 0.5 ? 1 : 0);
          dividendStr = format(BigInt(pInt), dividendScale);
          divisorStr = format(BigInt(dInt), dScale);
          quotientStr = format(BigInt(qInt), dividendScale - dScale);
          hint = `被除数和除数同时乘 ${10 ** dScale}，先把除数变成整数，商不变。`;
        }
      }

      return {
        subject: 'math',
        kind: 'decimal',
        op: 'divide',
        a: dividendStr,
        b: divisorStr,
        prompt: `${dividendStr} ÷ ${divisorStr} = ?`,
        expected: quotientStr,
        explanation: `${hint} 验算：${quotientStr} × ${divisorStr} = ${dividendStr}。`
      };
    }

    const randVal = (a, b) => Math.floor(random() * (b - a + 1)) + a;
    const op = mode === 'mixed' ? (random() < 0.5 ? 'multiply' : 'divide') : mode;
    const scale = level === 'basic' ? 1 : 2;
    const a = randVal(1, level === 'basic' ? 99 : 999);
    const b = randVal(1, level === 'basic' ? 99 : 999);
    const fixed = n => {
      const digits = String(n).padStart(scale + 1, '0');
      return digits.slice(0, -scale) + '.' + digits.slice(-scale);
    };
    const first = fixed(a);
    const second = fixed(b);
    const product = format(BigInt(a) * BigInt(b), scale * 2);

    if (op === 'multiply') {
      return {
        subject: 'math',
        kind: 'decimal',
        op: 'multiply',
        a: first,
        b: second,
        prompt: `${first} × ${second} = ?`,
        expected: product,
        explanation: `先按整数算：${a} × ${b} = ${a * b}。两个因数的小数位合起来有 ${scale * 2} 位，再点上小数点并去掉末尾多余的 0，得到 ${product}。`
      };
    }

    return {
      subject: 'math',
      kind: 'decimal',
      op: 'divide',
      a: product,
      b: first,
      prompt: `${product} ÷ ${first} = ?`,
      expected: second,
      explanation: `被除数和除数同时乘 ${10 ** scale}：${format(BigInt(a) * BigInt(b), scale)} ÷ ${a} = ${second}。商不变；最后用 ${second} × ${first} = ${product} 验算。`
    };
  }

  // 使用 LCS 算法对课文背诵结果进行逐字比对
  function comparePassage(expected, actual) {
    const a = Array.from(normalizeChinese(expected));
    const b = Array.from(normalizeChinese(actual));
    if (a.length > 2000 || b.length > 2000) {
      throw Error('每次请检查 2000 字以内的一段课文。');
    }
    const dp = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
    for (let i = a.length - 1; i >= 0; i--) {
      for (let j = b.length - 1; j >= 0; j--) {
        dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
    let i = 0;
    let j = 0;
    const chunks = [];
    function add(type, char) {
      const last = chunks.at(-1);
      if (last?.type === type) last.text += char;
      else chunks.push({ type, text: char });
    }
    while (i < a.length || j < b.length) {
      if (i < a.length && j < b.length && a[i] === b[j]) {
        add('same', a[i]);
        i++;
        j++;
      } else if (i < a.length && (j === b.length || dp[i + 1][j] >= dp[i][j + 1])) {
        add('missing', a[i++]);
      } else {
        add('extra', b[j++]);
      }
    }
    return { equal: a.join('') === b.join(''), correct: dp[0][0], total: a.length, chunks };
  }

  const uid = () => Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);

  function empty() {
    return { version: 1, grade: 5, words: [], dictation: [], passages: [], mistakes: [], history: [] };
  }

  // 记录一次作答；同题同一自然日内重复答对不累加 streak，防止短时间连点刷满
  function record(state, item, answer, correct, now = Date.now(), reviewId = null) {
    state.history.push({ id: uid(), at: now, subject: item.subject, kind: item.kind, correct: !!correct });
    state.history = state.history.slice(-2000);
    let mistake = reviewId
      ? state.mistakes.find(x => x.id === reviewId)
      : state.mistakes.find(
          x =>
            x.subject === item.subject &&
            x.kind === item.kind &&
            x.prompt === item.prompt &&
            x.expected === item.expected
        );
    const today = localDateLabel(now);
    if (!correct) {
      if (!mistake) {
        mistake = {
          subject: item.subject,
          kind: item.kind,
          prompt: item.prompt,
          expected: item.expected,
          explanation: item.explanation || '',
          id: uid(),
          wrong: 0,
          streak: 0,
          created: now,
          lastRightDay: ''
        };
        if (Array.isArray(item.choices) && item.choices.length) {
          mistake.choices = item.choices.slice(0, 10).map(String);
        }
        if (item.questionId) {
          mistake.questionId = String(item.questionId).slice(0, 40);
        }
        state.mistakes.push(mistake);
      } else {
        // 若旧错题缺失 choices/questionId，新答错时顺手补齐
        if (!mistake.choices && Array.isArray(item.choices) && item.choices.length) {
          mistake.choices = item.choices.slice(0, 10).map(String);
        }
        if (!mistake.questionId && item.questionId) {
          mistake.questionId = String(item.questionId).slice(0, 40);
        }
      }
      mistake.wrong++;
      mistake.streak = 0;
      mistake.lastRightDay = '';
      mistake.answer = answer;
      mistake.updated = now;
    } else if (mistake) {
      if (mistake.lastRightDay !== today && mistake.streak < 3) {
        mistake.streak = Math.min(3, mistake.streak + 1);
        mistake.lastRightDay = today;
      }
      mistake.updated = now;
    }
    return mistake;
  }

  function parsePairs(text) {
    const lines = text
      .split(/\r?\n/)
      .map(s => s.trim())
      .filter(Boolean);
    if (!lines.length || lines.length > 300) {
      throw Error('请填写 1～300 行，每行格式：单词 | 中文意思');
    }
    const entries = lines.map(line => {
      const pair = line.split(/[|｜\t]/).map(s => s.trim());
      if (pair.length !== 2 || !pair[0] || !pair[1] || pair[0].length > 80 || pair[1].length > 160) {
        throw Error('每行请填写：单词 | 中文意思，例如 beautiful | 美丽的');
      }
      return { word: pair[0], meaning: pair[1] };
    });
    return [...new Map(entries.map(e => [normalizeWord(e.word), e])).values()];
  }

  // 校验并标准化 JSON 备份，完全向后兼容旧数据格式
  function validateBackup(raw) {
    if (!raw || raw.app !== 'little-study-lab' || raw.data?.version !== 1) {
      throw Error('这不是本站支持的学习记录备份。');
    }
    const source = raw.data;
    const result = empty();
    const text = (v, max) => {
      if (typeof v !== 'string' || v.length > max) throw Error('备份内容格式或长度不正确。');
      return v;
    };
    function array(name, max) {
      if (!Array.isArray(source[name]) || source[name].length > max) {
        throw Error('备份条目数量或格式不正确。');
      }
      return source[name];
    }
    result.words = array('words', 300).map(x => ({
      word: text(x.word, 80),
      meaning: text(x.meaning, 160)
    }));
    result.dictation = array('dictation', 300).map(x => text(x, 80));
    result.passages = array('passages', 100).map(x => ({
      id: text(x.id, 100),
      title: text(x.title, 80),
      text: text(x.text, 2000)
    }));
    const validKinds = ['decimal', 'grammar', 'spelling', 'dictation', 'recitation', 'geometry', 'algebra'];
    result.mistakes = array('mistakes', 100000).map(x => {
      if (!['math', 'english', 'chinese'].includes(x.subject) || !validKinds.includes(x.kind)) {
        throw Error('备份学科或题型不正确。');
      }
      const r = {
        id: text(x.id, 100),
        subject: x.subject,
        kind: x.kind,
        prompt: text(x.prompt, 2000),
        expected: text(x.expected, 2000),
        explanation: text(x.explanation || '', 2000),
        answer: text(x.answer || '', 2000)
      };
      if (x.choices !== undefined) {
        if (!Array.isArray(x.choices) || x.choices.length > 10) {
          throw Error('备份中的选项格式不正确。');
        }
        r.choices = x.choices.map(c => text(c, 300));
      }
      if (x.questionId !== undefined && x.questionId !== '') {
        r.questionId = text(x.questionId, 40);
      }
      if (x.lastRightDay !== undefined && x.lastRightDay !== '') {
        r.lastRightDay = text(x.lastRightDay, 20);
      }
      for (const key of ['wrong', 'streak', 'created', 'updated']) {
        const value = x[key] ?? 0;
        if (!Number.isSafeInteger(value) || value < 0) {
          throw Error('备份中的计数或日期不正确。');
        }
        r[key] = value;
      }
      r.streak = Math.min(3, r.streak);
      return r;
    });
    result.history = array('history', 2000).map(x => {
      if (
        !['math', 'english', 'chinese'].includes(x.subject) ||
        typeof x.correct !== 'boolean' ||
        !Number.isSafeInteger(x.at) ||
        x.at < 0
      ) {
        throw Error('备份练习记录不正确。');
      }
      return { id: text(x.id, 100), at: x.at, subject: x.subject, kind: text(x.kind, 40), correct: x.correct };
    });
    return result;
  }

  function merge(a, b) {
    const result = empty();
    result.words = [...new Map([...a.words, ...b.words].map(x => [normalizeWord(x.word), x])).values()].slice(0, 300);
    result.dictation = [...new Set([...a.dictation, ...b.dictation])].slice(0, 300);
    result.passages = [...new Map([...a.passages, ...b.passages].map(x => [x.id, x])).values()].slice(0, 100);
    const mistakes = new Map();
    for (const m of [...a.mistakes, ...b.mistakes]) {
      const old = mistakes.get(m.id);
      if (!old || (m.updated || 0) > (old.updated || 0)) mistakes.set(m.id, m);
    }
    result.mistakes = [...mistakes.values()];
    result.history = [...new Map([...a.history, ...b.history].map(x => [x.id, x])).values()]
      .sort((x, y) => x.at - y.at)
      .slice(-2000);
    return result;
  }

  const api = {
    decimal,
    format,
    decimalEqual,
    normalizeWord,
    normalizeChinese,
    matches,
    localDateLabel,
    exercise,
    comparePassage,
    uid,
    empty,
    record,
    parsePairs,
    validateBackup,
    merge
  };
  root.StudyCore = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
