(function () {
  'use strict';
  const C = window.StudyCore;
  const D = window.StudyData;
  const $ = id => document.getElementById(id);
  const KEY = 'little-study-lab.v1';
  const esc = s =>
    String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

  let state = C.empty();
  let storageProblem = '';
  let wordIndex = 0;
  let grammarIndex = 0;
  let dictationIndex = 0;
  let passageId = '';
  let recognition = null;
  // 跨栏目传入的自定义竖式算式（由小数练习或错题本跳转带入）
  let pendingDivision = null;
  // 各练习的“打乱顺序”开关与洗牌队列
  const shuffleFlags = { grammar: false, spelling: false, dictation: false };
  const shuffleQueues = { grammar: [], spelling: [], dictation: [] };

  try {
    const saved = localStorage.getItem(KEY);
    if (saved) state = C.validateBackup({ app: 'little-study-lab', data: JSON.parse(saved) });
  } catch {
    storageProblem = '本机学习记录暂时无法读取。当前可继续练习，请先导出备份；原存储内容没有被自动清除。';
  }

  let writeBlocked = !!storageProblem;
  let disposeLesson = null;

  // 预加载浏览器语音列表，避免 Chrome 冷启动首击 getVoices() 返回空数组
  let cachedVoices = [];
  function refreshVoices() {
    if ('speechSynthesis' in window) {
      cachedVoices = speechSynthesis.getVoices();
    }
  }
  if ('speechSynthesis' in window) {
    refreshVoices();
    if (typeof speechSynthesis.addEventListener === 'function') {
      speechSynthesis.addEventListener('voiceschanged', refreshVoices);
    } else {
      speechSynthesis.onvoiceschanged = refreshVoices;
    }
  }

  function save() {
    if (writeBlocked) {
      notice(storageProblem);
      return false;
    }
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      return true;
    } catch {
      notice('浏览器未能保存。当前会话仍可练习，请尽快到“学习记录”导出备份。');
      return false;
    }
  }

  function notice(messageText) {
    $('saveWarning').hidden = !messageText;
    $('saveWarning').textContent = messageText;
  }
  notice(storageProblem);

  const titles = {
    math: [
      '数学，把道理想明白。',
      '先动手理解，再用练习检验。几何、鸡兔同笼、字母表示数量关系、小数乘除法和错题，都在这里。'
    ],
    english: ['英语，把会认变成会用。', '练一点语法，拼几个单词，再把容易错的地方练熟。'],
    chinese: ['语文，读准、写对、记牢。', '把老师要求的生字词和课文放进来，听写、背诵，再认真核对。'],
    records: ['每一次练习，都有迹可循。', '只统计这台设备、这个浏览器中的学习记录。记得定期导出备份。']
  };

  const menus = {
    math: [
      ['math', '数学工具箱'],
      ['geometry', '几何 · 底和高'],
      ['math-coop', '鸡兔同笼'],
      ['math-algebra', '字母表示数量关系'],
      ['math-division', '小数除法 · 竖式演示'],
      ['math-decimal', '小数乘法与除法'],
      ['math-review', '数学错题']
    ],
    english: [
      ['english', '英语工具箱'],
      ['english-grammar', '语法小练习'],
      ['english-spelling', '键盘拼写单词'],
      ['english-review', '错题与生词复习']
    ],
    chinese: [
      ['chinese', '语文工具箱'],
      ['chinese-dictation', '生字词听写'],
      ['chinese-recite', '课文背诵对照'],
      ['chinese-review', '听写与背诵错题']
    ],
    records: [['records', '学习记录与备份']]
  };

  // 几何 3 道概念挑战的原图与选项，用于旧/新错题在复习页完整还原
  const geometryTemplates = {
    '1': {
      choices: ['AH', 'AM', 'AB'],
      svg: '<svg viewBox="0 0 600 250" role="img" aria-label="三角形 ABC，AH 垂直 BC，AM 斜着连接到底边，AH 有直角标记"><polygon points="235,35 90,205 510,205" fill="#93b5a811" stroke="#81948e" stroke-width="2"/><line x1="90" y1="205" x2="510" y2="205" stroke="#c86b28" stroke-width="5"/><line x1="235" y1="35" x2="390" y2="205" stroke="#9878b9" stroke-width="3"/><line x1="235" y1="35" x2="235" y2="205" stroke="#116f92" stroke-width="4" stroke-dasharray="8 6"/><path d="M235 187h18v18" fill="none" stroke="#116f92" stroke-width="2.5"/><g fill="#243a38" font-size="21"><text x="226" y="25">A</text><text x="70" y="234">B</text><text x="510" y="234">C</text><text x="225" y="234">H</text><text x="380" y="234">M</text></g></svg>'
    },
    '2': {
      choices: ['面积都为 12 平方厘米', '面积都为 24 平方厘米', '斜边更长的面积更大'],
      svg: '<svg viewBox="0 0 600 300" role="img" aria-label="两三角形共用底长6厘米，两个顶点在同一条平行线上，高都为4厘米"><path d="M60 50H550" stroke="#7d8f8a" stroke-width="2" stroke-dasharray="6 6"/><polygon points="220,50 120,250 420,250" fill="#197da310" stroke="#197da3" stroke-width="2"/><polygon points="360,50 120,250 420,250" fill="#8b61b410" stroke="#8b61b4" stroke-width="2"/><path d="M220 50V250M360 50V250" stroke="#116f92" stroke-width="3.5" stroke-dasharray="7 5"/><path d="M220 235h15v15M360 235h15v15" fill="none" stroke="#116f92" stroke-width="2"/><g font-size="20" fill="#243a38"><text x="225" y="283">底 6 厘米</text><text x="230" y="153">高 4</text><text x="370" y="153">高 4</text></g></svg>'
    },
    '3': {
      choices: ['15 平方厘米', '30 平方厘米', '25 平方厘米'],
      svg: '<svg viewBox="0 0 650 280" role="img" aria-label="梯形上底4厘米、下底6厘米、高3厘米、左腰5厘米"><polygon points="330,70 130,220 430,220 530,70" fill="#93b5a815" stroke="#81948e" stroke-width="2"/><path d="M330 70H530M130 220H430" stroke="#c86b28" stroke-width="4.5"/><path d="M330 70V220" stroke="#116f92" stroke-width="4" stroke-dasharray="7 5"/><path d="M330 203h17v17" fill="none" stroke="#116f92" stroke-width="2.5"/><g fill="#243a38" font-size="21"><text x="365" y="48">上底 4 厘米</text><text x="210" y="258">下底 6 厘米</text><text x="340" y="156">高 3</text><text x="151" y="127">腰 5</text></g></svg>'
    }
  };

  function resolveGeometryTemplate(item) {
    if (item.questionId && geometryTemplates[item.questionId]) return geometryTemplates[item.questionId];
    if (item.prompt.includes('第 1 题') || item.prompt.includes('BC 当底')) return geometryTemplates['1'];
    if (item.prompt.includes('第 2 题') || item.prompt.includes('同底等高')) return geometryTemplates['2'];
    if (item.prompt.includes('第 3 题') || item.prompt.includes('梯形的面积')) return geometryTemplates['3'];
    return null;
  }

  // 解析一道错题是否属于小数除法，用于一键跳转到竖式演示器
  function parseDivisionPrompt(prompt) {
    const m = String(prompt || '').match(/(\d+(?:\.\d+)?)\s*÷\s*(\d+(?:\.\d+)?)/);
    if (!m) return null;
    return { a: m[1], b: m[2] };
  }

  function openDivisionDemo(a, b) {
    pendingDivision = { a, b };
    if (location.hash === '#math-division') route();
    else location.hash = '#math-division';
  }

  // 生成洗牌后的索引队列（Fisher-Yates），避免重复抽取
  function pickIndex(bucket, length, getSequentialIndex) {
    if (!shuffleFlags[bucket]) return getSequentialIndex();
    let queue = shuffleQueues[bucket];
    if (!queue.length || queue.some(i => i >= length)) {
      queue = Array.from({ length }, (_, i) => i);
      for (let i = queue.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [queue[i], queue[j]] = [queue[j], queue[i]];
      }
      shuffleQueues[bucket] = queue;
    }
    return queue.shift();
  }

  function stats() {
    const today = C.localDateLabel();
    $('todayCount').textContent = state.history.filter(x => C.localDateLabel(x.at) === today).length;
    $('pendingCount').textContent = state.mistakes.filter(x => x.streak < 3).length;
    $('masteredCount').textContent = state.mistakes.filter(x => x.streak >= 3).length;
  }

  function attempt(item, answer, correct, reviewId) {
    const mistake = C.record(state, item, answer, correct, Date.now(), reviewId);
    save();
    stats();
    return mistake;
  }

  function feedback(id, correct, title, description) {
    const element = $(id);
    element.className = 'feedback' + (correct ? '' : ' wrong');
    element.replaceChildren();
    const strong = document.createElement('strong');
    strong.textContent = title;
    const p = document.createElement('p');
    p.textContent = description;
    element.append(strong, p);
  }

  function message(id, text) {
    feedback(id, false, '再检查一下', text);
  }

  function speak(text, lang, statusId) {
    const status = $(statusId);
    if (!('speechSynthesis' in window)) {
      status.textContent = '当前浏览器不支持朗读，请由家长读题，或使用支持朗读的浏览器。';
      return;
    }
    const voices = speechSynthesis.getVoices();
    const list = voices.length ? voices : cachedVoices;
    const language = lang.split('-')[0];
    const available = list.filter(v => v.lang.toLowerCase().startsWith(language));
    if (list.length && !available.length) {
      status.textContent = `设备没有可用的${language === 'zh' ? '中文' : '英文'}语音。可以安装系统语音，或请家长朗读。`;
      return;
    }
    speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = Number($('readingRate')?.value || 0.85);
    utterance.voice = available.find(v => v.localService) || available[0] || null;
    utterance.onstart = () => {
      status.textContent = '正在朗读…';
    };
    utterance.onend = () => {
      status.textContent = '朗读结束。没听清可以再听一次。';
    };
    utterance.onerror = () => {
      status.textContent = '朗读暂时不可用，请检查系统语音，或由家长朗读。';
    };
    speechSynthesis.speak(utterance);
  }

  function heading(title, lead, badge = '五年级 · 自主练习') {
    return `<span class="badge">${esc(badge)}</span><h2>${esc(title)}</h2><p class="lead">${esc(lead)}</p>`;
  }

  function overview(subject) {
    const cards = {
      math: [
        ['几何实验室', '拖顶点、画高、拼图，看见图形之间的关系。', './#triangleLab', '进入几何实验室'],
        ['鸡兔同笼', '点图或拖滑杆把鸡换成兔子，支持多题切换与自己出题。', '#math-coop', '打开动物笼'],
        ['字母表示数量关系', '拖动长条、摆小棒、铺方格，再做 5 道小挑战巩固。', '#math-algebra', '按步骤动手看'],
        ['小数除法竖式', '8 个典型难点例题，还支持输入自己的除法题生成竖式动画。', '#math-division', '一步一步看'],
        ['小数乘法与除法', '支持基础、进阶与除法难点专项，除法题可一键看竖式过程。', '#math-decimal', '开始计算'],
        ['数学错题', '错题按原题型还原复习，跨天连续答对 3 次标为已掌握，支持打印。', '#math-review', '去复习']
      ],
      english: [
        ['语法小练习', 'be 动词、第三人称单数、时态和介词，支持顺序或打乱练习。', '#english-grammar', '练习语法'],
        ['键盘拼写单词', '看中文或听发音，亲手拼出单词；拼错自动进入生词本。', '#english-spelling', '开始拼写'],
        ['错题与生词复习', '语法选择题与拼写错词自动还原题型，支持一键打印复习单。', '#english-review', '复习英语']
      ],
      chinese: [
        ['生字词听写', '请浏览器朗读词语，键盘作答或在纸上写好后由家长核对。', '#chinese-dictation', '开始听写'],
        ['课文背诵对照', '添加指定课文，隐藏原文后背诵，再用输入的文字逐字核对。', '#chinese-recite', '背诵课文'],
        ['听写与背诵错题', '容易漏写、记错的内容会留下来，下一次再练或打印纸质单。', '#chinese-review', '复习语文']
      ]
    };
    $('workspace').innerHTML =
      heading(
        '今天想从哪里开始？',
        '内置内容是练习示例，不对应某一套教材；单词、生字词和课文可以自行添加。'
      ) +
      `<div class="cards">${cards[subject]
        .map(
          ([name, desc, url, action]) =>
            `<article class="subject-card"><h3>${name}</h3><p>${desc}</p><a href="${url}">${action} →</a></article>`
        )
        .join('')}</div>`;
  }

  function renderDecimal() {
    $('workspace').innerHTML =
      heading('小数乘法与除法', '先想一想小数点的位置，提交后看过程。输入答案可以省略末尾的 0。') +
      `<p class="lead"><a href="#math-division">先看小数除法竖式：8 个例子，还支持自定义输入 →</a></p>
      <div class="row settings-row">
        <label>题型<select id="decimalMode">
          <option value="mixed">乘除混合</option>
          <option value="multiply">只练乘法</option>
          <option value="divide">只练除法</option>
          <option value="divide-focus">除法高频难点（商0/补0/移位）</option>
        </select></label>
        <label>难度<select id="decimalLevel">
          <option value="basic">基础 · 一位小数</option>
          <option value="challenge">进阶 · 两位小数</option>
        </select></label>
      </div>
      <div id="decimalQuestion" class="question"></div>
      <form id="decimalForm" class="answer-row">
        <label>我的答案<input id="decimalAnswer" inputmode="decimal" autocomplete="off" placeholder="例如 0.24" maxlength="40" required></label>
        <button class="primary" id="decimalCheck">检查答案</button>
        <button type="button" id="decimalNext">换一题 →</button>
      </form>
      <div id="decimalFeedback" class="feedback" aria-live="polite"></div>
      <div id="decimalFollowup" class="row" hidden>
        <button type="button" id="decimalShowSteps" class="yellow">用竖式一步一步看这道题 →</button>
      </div>
      <p class="mini-note">答错会自动加入数学错题。答对后也要能说出计算的方法。</p>
      <details><summary>先看方法：小数点怎样移动？</summary>
        <div>
          <p>乘法：先按整数乘法计算，再把两个因数的小数位数相加，确定积的小数位数。</p>
          <p>除法：把除数变成整数时，被除数也必须同时乘相同的数，商才不变。除数不能为 0。</p>
          <p>例如：1.2 × 0.3 = 0.36；0.36 ÷ 1.2 = 0.3。</p>
        </div>
      </details>`;

    let item;
    let submitted = false;

    function next() {
      item = C.exercise($('decimalMode').value, $('decimalLevel').value);
      submitted = false;
      $('decimalQuestion').textContent = item.prompt;
      $('decimalAnswer').value = '';
      $('decimalAnswer').readOnly = false;
      $('decimalCheck').disabled = false;
      $('decimalFeedback').textContent = '';
      $('decimalFollowup').hidden = true;
    }

    $('decimalNext').onclick = next;
    $('decimalMode').onchange = next;
    $('decimalLevel').onchange = next;
    $('decimalShowSteps').onclick = () => {
      const pair = parseDivisionPrompt(item?.prompt);
      if (pair) openDivisionDemo(pair.a, pair.b);
    };
    $('decimalForm').onsubmit = e => {
      e.preventDefault();
      if (submitted) return;
      const answer = $('decimalAnswer').value;
      try {
        C.decimal(answer);
      } catch (error) {
        message('decimalFeedback', error.message);
        return;
      }
      const correct = C.matches(item.kind, answer, item.expected);
      attempt(item, answer, correct);
      submitted = true;
      $('decimalAnswer').readOnly = true;
      $('decimalCheck').disabled = true;
      feedback(
        'decimalFeedback',
        correct,
        correct ? '答对了，看看方法是否一样。' : `这次的答案是 ${item.expected}，已放入数学错题。`,
        item.explanation
      );
      const pair = parseDivisionPrompt(item.prompt);
      if (pair && window.DivisionLesson?.canBuildCustom?.(pair.a, pair.b)) {
        $('decimalFollowup').hidden = false;
      }
    };
    next();
  }

  function renderGrammar() {
    $('workspace').innerHTML =
      heading('语法小练习', '先读完整句子，再选择答案。每次只检查一道，做完看解释。', '五年级 · 通用语法示例') +
      `<div class="row settings-row">
        <label class="inline-check"><input type="checkbox" id="grammarShuffle" ${shuffleFlags.grammar ? 'checked' : ''}> 打乱出题顺序</label>
        <span id="grammarTopic" class="badge" style="margin:0"></span>
      </div>
      <div id="grammarQuestion" class="question english-question" lang="en"></div>
      <div id="grammarChoices" class="choice-list"></div>
      <div id="grammarFeedback" class="feedback" aria-live="polite"></div>
      <button id="grammarNext">下一题 →</button>
      <p class="mini-note">答错会自动进入英语错题，复习时仍保留原选项方便练习。</p>`;

    function next() {
      const idx = pickIndex('grammar', D.grammar.length, () => grammarIndex++ % D.grammar.length);
      const item = D.grammar[idx];
      $('grammarTopic').textContent = item.topic;
      $('grammarQuestion').textContent = item.prompt;
      $('grammarFeedback').textContent = '';
      $('grammarChoices').replaceChildren();
      for (const choice of item.choices) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = choice;
        button.onclick = () => {
          const correct = choice === item.expected;
          attempt(item, choice, correct);
          for (const b of $('grammarChoices').children) b.disabled = true;
          button.classList.add('selected');
          feedback(
            'grammarFeedback',
            correct,
            correct ? '选对了。' : `应选 ${item.expected}，这道题已记录。`,
            item.explanation
          );
        };
        $('grammarChoices').append(button);
      }
    }

    $('grammarShuffle').onchange = e => {
      shuffleFlags.grammar = e.target.checked;
      shuffleQueues.grammar = [];
    };
    $('grammarNext').onclick = next;
    next();
  }

  function renderSpelling() {
    const bank = state.words.length ? state.words : D.words;
    $('workspace').innerHTML =
      heading('看懂了，也要拼得出来', '先看中文或听英文，再用键盘拼写。答案不区分大小写。') +
      `<div class="row settings-row">
        <label>练习方式<select id="spellingMode"><option value="meaning">看中文拼写</option><option value="audio">听发音拼写</option></select></label>
        <label>朗读速度<select id="readingRate"><option value="0.7">慢一点</option><option value="0.85" selected>正常</option><option value="1">快一点</option></select></label>
        <label class="inline-check"><input type="checkbox" id="spellingShuffle" ${shuffleFlags.spelling ? 'checked' : ''}> 打乱顺序</label>
        <span id="wordCounter" class="mini-note"></span>
      </div>
      <div id="spellingPrompt" class="question"></div>
      <button id="speakWord" class="yellow" type="button">▶ 听单词发音</button>
      <p id="wordSpeechStatus" class="mini-note" role="status">点击后朗读，声音取决于设备上的英文语音。</p>
      <form id="spellingForm" class="answer-row">
        <label>拼出这个单词<input id="spellingAnswer" lang="en" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="80" placeholder="在这里输入英文单词" required></label>
        <button id="spellingCheck" class="primary">检查拼写</button>
        <button id="spellingNext" type="button">下一个 →</button>
      </form>
      <div id="spellingFeedback" class="feedback" aria-live="polite"></div>
      <p class="mini-note">拼错的单词自动进入“英语 → 错题与生词复习”。</p>
      <details><summary>使用自己的单词表</summary>
        <div>
          <p class="lead">每行一个：英文单词 | 中文意思。保存后会替换当前词表，已有错词仍保留。</p>
          <label>单词表<textarea id="wordBankInput" maxlength="60000" spellcheck="false"></textarea></label>
          <button id="saveWordBank" type="button">保存单词表</button>
          <p id="wordBankStatus" class="mini-note" role="status"></p>
        </div>
      </details>`;

    $('wordBankInput').value = bank.map(x => `${x.word} | ${x.meaning}`).join('\n');
    let word;
    let submitted;

    function showPrompt() {
      $('spellingPrompt').textContent = $('spellingMode').value === 'audio' ? '听一听，再拼出来。' : word.meaning;
    }

    function next() {
      const idx = pickIndex('spelling', bank.length, () => wordIndex++ % bank.length);
      word = bank[idx];
      submitted = false;
      $('wordCounter').textContent = shuffleFlags.spelling
        ? `随机练习 · 本组共 ${bank.length} 个`
        : `本组第 ${idx + 1} / ${bank.length} 个`;
      $('spellingAnswer').value = '';
      $('spellingAnswer').readOnly = false;
      $('spellingCheck').disabled = false;
      $('spellingFeedback').textContent = '';
      showPrompt();
    }

    $('spellingShuffle').onchange = e => {
      shuffleFlags.spelling = e.target.checked;
      shuffleQueues.spelling = [];
    };
    $('spellingMode').onchange = showPrompt;
    $('spellingNext').onclick = next;
    $('speakWord').onclick = () => speak(word.word, 'en-US', 'wordSpeechStatus');
    $('spellingForm').onsubmit = e => {
      e.preventDefault();
      if (submitted) return;
      const answer = $('spellingAnswer').value.trim();
      if (!answer) return;
      const item = {
        subject: 'english',
        kind: 'spelling',
        prompt: word.meaning,
        expected: word.word,
        explanation: `${word.word}：${word.meaning}。看清漏掉、写多或写错的字母，再遮住答案重拼。`
      };
      const correct = C.matches('spelling', answer, item.expected);
      attempt(item, answer, correct);
      submitted = true;
      $('spellingAnswer').readOnly = true;
      $('spellingCheck').disabled = true;
      feedback(
        'spellingFeedback',
        correct,
        correct ? '拼对了！' : `正确拼写：${word.word}，已加入生词复习。`,
        item.explanation
      );
    };
    $('saveWordBank').onclick = () => {
      try {
        state.words = C.parsePairs($('wordBankInput').value);
        save();
        wordIndex = 0;
        shuffleQueues.spelling = [];
        renderSpelling();
        $('wordBankStatus').closest('details').open = true;
        $('wordBankStatus').textContent = '单词表已保存。';
      } catch (error) {
        $('wordBankStatus').textContent = error.message;
      }
    };
    next();
  }

  function renderDictation() {
    const bank = state.dictation.length ? state.dictation : D.dictation;
    $('workspace').innerHTML =
      heading('生字词听写', '先听词语，再写下来。纸上听写由家长核对，不会自动识别纸上的字。') +
      `<div class="row settings-row">
        <label>作答方式<select id="dictationMode"><option value="keyboard">键盘输入后检查</option><option value="paper">纸上书写，家长核对</option></select></label>
        <label>朗读速度<select id="readingRate"><option value="0.7">慢一点</option><option value="0.85" selected>正常</option></select></label>
        <label class="inline-check"><input type="checkbox" id="dictationShuffle" ${shuffleFlags.dictation ? 'checked' : ''}> 打乱顺序</label>
        <span id="dictationCounter" class="mini-note"></span>
      </div>
      <div class="question">听清楚，再落笔。</div>
      <button id="speakChinese" class="yellow">▶ 朗读这个词语</button>
      <p id="chineseSpeechStatus" class="mini-note" role="status">词语不会自动显示。设备需要可用的中文语音。</p>
      <form id="dictationForm" class="answer-row">
        <label>我听到的词语<input id="dictationAnswer" autocomplete="off" maxlength="80" placeholder="听完后输入" required></label>
        <button id="dictationCheck" class="primary">检查听写</button>
      </form>
      <div id="paperActions" class="row" hidden>
        <button id="revealDictation">写好了，查看答案</button>
        <button id="paperCorrect" hidden>家长核对：写对了</button>
        <button id="paperWrong" hidden>家长核对：还要练</button>
      </div>
      <div id="dictationFeedback" class="feedback" aria-live="polite"></div>
      <button id="dictationNext">下一个词 →</button>
      <details><summary>编辑老师要求的生字词</summary>
        <div>
          <p class="lead">每行一个词语。内置的是通用练习示例，请按孩子的实际教材替换。</p>
          <label>生字词表<textarea id="dictationBankInput" maxlength="25000"></textarea></label>
          <button id="saveDictationBank">保存生字词表</button>
          <p id="dictationBankStatus" class="mini-note" role="status"></p>
        </div>
      </details>`;

    $('dictationBankInput').value = bank.join('\n');
    let word;
    let submitted;

    const item = () => ({
      subject: 'chinese',
      kind: 'dictation',
      prompt: '听写词语（复习时点击朗读）',
      expected: word,
      explanation: `正确写法：${word}。请注意每个字的结构；同音字不能替代。`
    });

    function finish(answer, correct) {
      if (submitted) return;
      submitted = true;
      attempt(item(), answer, correct);
      $('dictationCheck').disabled = true;
      $('dictationAnswer').readOnly = true;
      $('paperCorrect').disabled = true;
      $('paperWrong').disabled = true;
      feedback(
        'dictationFeedback',
        correct,
        correct ? '听写正确。' : `正确写法：${word}，已加入语文错题。`,
        item().explanation
      );
    }

    function mode() {
      $('dictationForm').hidden = $('dictationMode').value === 'paper';
      $('paperActions').hidden = $('dictationMode').value !== 'paper';
    }

    function next() {
      const idx = pickIndex('dictation', bank.length, () => dictationIndex++ % bank.length);
      word = bank[idx];
      submitted = false;
      $('dictationCounter').textContent = shuffleFlags.dictation
        ? `随机听写 · 本组共 ${bank.length} 个`
        : `本组第 ${idx + 1} / ${bank.length} 个`;
      $('dictationAnswer').value = '';
      $('dictationAnswer').readOnly = false;
      $('dictationCheck').disabled = false;
      $('dictationFeedback').textContent = '';
      $('revealDictation').hidden = false;
      for (const id of ['paperCorrect', 'paperWrong']) {
        $(id).hidden = true;
        $(id).disabled = false;
      }
    }

    $('dictationShuffle').onchange = e => {
      shuffleFlags.dictation = e.target.checked;
      shuffleQueues.dictation = [];
    };
    $('dictationMode').onchange = mode;
    $('speakChinese').onclick = () => speak(word, 'zh-CN', 'chineseSpeechStatus');
    $('dictationNext').onclick = next;
    $('dictationForm').onsubmit = e => {
      e.preventDefault();
      const answer = $('dictationAnswer').value.trim();
      if (answer) finish(answer, C.matches('dictation', answer, word));
    };
    $('revealDictation').onclick = () => {
      feedback('dictationFeedback', true, `本次词语：${word}`, '请家长对照纸上的书写，再选择是否正确。');
      $('paperCorrect').hidden = false;
      $('paperWrong').hidden = false;
      $('revealDictation').hidden = true;
    };
    $('paperCorrect').onclick = () => finish('家长核对：正确', true);
    $('paperWrong').onclick = () => finish('家长核对：还要练', false);
    $('saveDictationBank').onclick = () => {
      const words = [
        ...new Set(
          $('dictationBankInput')
            .value.split(/[\n，,、]/)
            .map(x => x.trim())
            .filter(Boolean)
        )
      ];
      if (!words.length || words.length > 300 || words.some(w => w.length > 80)) {
        $('dictationBankStatus').textContent = '请填写 1～300 个词语，每个不超过 80 字。';
        return;
      }
      state.dictation = words;
      save();
      dictationIndex = 0;
      shuffleQueues.dictation = [];
      renderDictation();
      $('dictationBankStatus').closest('details').open = true;
      $('dictationBankStatus').textContent = '生字词表已保存。';
    };
    next();
    mode();
  }

  function renderRecitation() {
    const passages = state.passages.length ? state.passages : D.passages;
    let passage = passages.find(p => p.id === passageId) || passages[0];
    passageId = passage.id;
    $('workspace').innerHTML =
      heading(
        '背诵后，和原文认真对一遍',
        '先熟读，再隐藏原文。可以输入背诵内容，也可以尝试语音输入；核对识别文字后再检查。'
      ) +
      `<label>选择要背诵的课文<select id="passageSelect">${passages
        .map(p => `<option value="${esc(p.id)}" ${p.id === passageId ? 'selected' : ''}>${esc(p.title)}</option>`)
        .join('')}</select></label>
      <div class="row" style="margin:18px 0">
        <button id="togglePassage" class="yellow">我准备好了，隐藏原文</button>
        <button id="readPassage">▶ 听原文朗读</button>
      </div>
      <p id="passageSpeechStatus" class="mini-note" role="status"></p>
      <div id="passageSource" class="passage-source"></div>
      <form id="reciteForm">
        <label style="margin-top:20px">我背出来的内容<textarea id="reciteAnswer" maxlength="2000" placeholder="在这里输入，或使用下面的语音输入。请先隐藏原文再开始。" required></textarea></label>
        <div class="row" style="margin-top:14px">
          <button class="primary" id="reciteCheck">检查文字对照</button>
          <button type="button" id="reciteVoice">开始语音输入</button>
          <button type="button" id="stopVoice" hidden>停止语音输入</button>
        </div>
      </form>
      <p id="voiceStatus" class="mini-note" role="status"></p>
      <p class="mini-note">语音输入需麦克风许可，浏览器可能把音频发到其在线识别服务。本站不保存录音。识别文字可能有误，请家长核对；无法使用时可直接打字。</p>
      <div id="reciteFeedback" class="feedback" aria-live="polite"></div>
      <div id="passageComparison" class="comparison" hidden></div>
      <div id="comparisonLegend" class="comparison-legend" hidden>
        <span>黄色下划线：漏掉或应改回的字</span>
        <span>红色删除线：多出或不一致的字</span>
      </div>
      <details><summary>添加或编辑要背诵的课文</summary>
        <div>
          <p class="lead">请填写老师要求的原文。课文和检查记录只保存在当前浏览器，不会发布到公开网站。</p>
          <label>课文标题<input id="passageTitleInput" maxlength="80"></label>
          <label style="margin-top:12px">原文（每段最多 2000 字）<textarea id="passageTextInput" maxlength="2000"></textarea></label>
          <button id="savePassage">保存这篇课文</button>
          <p id="passageSaveStatus" class="mini-note" role="status"></p>
        </div>
      </details>`;

    $('passageSource').textContent = passage.text;
    $('passageTitleInput').value = passage.title;
    $('passageTextInput').value = passage.text;
    $('passageSelect').onchange = () => {
      passageId = $('passageSelect').value;
      stopRecognition();
      renderRecitation();
    };
    $('togglePassage').onclick = () => {
      $('passageSource').hidden = !$('passageSource').hidden;
      $('togglePassage').textContent = $('passageSource').hidden ? '需要时再看看原文' : '我准备好了，隐藏原文';
    };
    $('readPassage').onclick = () => speak(passage.text, 'zh-CN', 'passageSpeechStatus');

    let submitted = false;
    $('reciteForm').onsubmit = e => {
      e.preventDefault();
      if (submitted) return;
      const answer = $('reciteAnswer').value.trim();
      if (!answer) return;
      const result = C.comparePassage(passage.text, answer);
      attempt(
        {
          subject: 'chinese',
          kind: 'recitation',
          prompt: passage.title,
          expected: passage.text,
          explanation: '按原文逐句核对；忽略标点和空白，保留字词差异。'
        },
        answer,
        result.equal
      );
      submitted = true;
      $('reciteCheck').disabled = true;
      feedback(
        'reciteFeedback',
        result.equal,
        result.equal ? '文字对照一致。' : '还有不一致的字词，已加入语文错题。',
        `忽略标点和空白后，按顺序对应 ${result.correct} / ${result.total} 字。这是文字核对，不评价朗读流利度；语音输入请先排除识别错误。`
      );
      $('passageComparison').replaceChildren();
      for (const chunk of result.chunks) {
        const span = document.createElement('span');
        span.className = chunk.type;
        span.textContent = chunk.text;
        $('passageComparison').append(span);
      }
      $('passageComparison').hidden = false;
      $('comparisonLegend').hidden = result.equal;
    };
    $('reciteAnswer').oninput = () => {
      submitted = false;
      $('reciteCheck').disabled = false;
    };
    $('savePassage').onclick = () => {
      const title = $('passageTitleInput').value.trim();
      const text = $('passageTextInput').value.trim();
      if (!title || !C.normalizeChinese(text)) {
        $('passageSaveStatus').textContent = '请填写标题和原文。';
        return;
      }
      let saved = state.passages.find(p => p.id === passageId);
      if (!saved) {
        if (state.passages.length >= 100) {
          $('passageSaveStatus').textContent = '最多保存 100 篇，请先导出备份。';
          return;
        }
        saved = { id: C.uid() };
        state.passages.push(saved);
      }
      Object.assign(saved, { title, text });
      passageId = saved.id;
      save();
      renderRecitation();
      $('passageSaveStatus').closest('details').open = true;
      $('passageSaveStatus').textContent = '课文已保存在当前浏览器。';
    };

    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
      $('reciteVoice').disabled = true;
      $('voiceStatus').textContent = '这个浏览器不支持语音输入，仍可打字进行完整检查。';
    }
    $('reciteVoice').onclick = () => {
      if (!Recognition) return;
      const answer = $('reciteAnswer');
      const status = $('voiceStatus');
      const button = $('reciteVoice');
      const stop = $('stopVoice');
      recognition = new Recognition();
      const active = recognition;
      const prefix = answer.value ? answer.value + '\n' : '';
      active.lang = 'zh-CN';
      active.continuous = true;
      active.interimResults = true;
      active.onstart = () => {
        button.disabled = true;
        stop.hidden = false;
        status.textContent = '正在听…背完后请点“停止语音输入”，核对文字后再检查。';
      };
      active.onresult = event => {
        let final = '';
        for (let i = 0; i < event.results.length; i++) {
          if (event.results[i].isFinal) final += event.results[i][0].transcript;
        }
        answer.value = (prefix + final).slice(0, 2000);
        submitted = false;
        $('reciteCheck')?.removeAttribute('disabled');
      };
      active.onerror = event => {
        status.textContent = `语音暂时不可用（${event.error}）。可以直接输入文字，不影响练习。`;
      };
      active.onend = () => {
        button.disabled = false;
        stop.hidden = true;
        if (status.textContent.startsWith('正在听')) {
          status.textContent = '语音已停止。请先核对识别文字，再点检查。';
        }
        if (recognition === active) recognition = null;
      };
      try {
        active.start();
      } catch {
        status.textContent = '无法启动语音输入，请检查浏览器权限，或直接打字。';
        recognition = null;
      }
    };
    $('stopVoice').onclick = () => recognition?.stop();
  }

  function stopRecognition() {
    if (recognition) {
      recognition.abort();
      recognition = null;
    }
  }

  // 解析错题的原选项（兼容旧记录里未保存 choices 的语法/几何/字母题）
  function resolveChoices(item) {
    if (Array.isArray(item.choices) && item.choices.length) return item.choices;
    if (item.kind === 'grammar') {
      const matched = D.grammar.find(g => g.prompt === item.prompt && g.expected === item.expected);
      if (matched) return matched.choices;
    }
    if (item.kind === 'geometry') {
      const tpl = resolveGeometryTemplate(item);
      if (tpl) return tpl.choices;
    }
    if (item.kind === 'algebra' && window.AlgebraLesson?.challenges) {
      const matched = window.AlgebraLesson.challenges.find(c => c.prompt === item.prompt);
      if (matched) return matched.choices;
    }
    return null;
  }

  // 构建简洁 A4 错题打印视图并触发浏览器打印
  function printReviewSheet(subjectName, items) {
    let sheet = $('printSheet');
    if (!sheet) {
      sheet = document.createElement('section');
      sheet.id = 'printSheet';
      sheet.className = 'print-sheet';
      document.body.append(sheet);
    }
    const today = C.localDateLabel();
    const listHtml = items
      .map((item, idx) => {
        const choices = resolveChoices(item);
        const geo = item.kind === 'geometry' ? resolveGeometryTemplate(item) : null;
        const label = item.kind === 'dictation' ? `听写词语（家长读：${item.expected}）` : item.prompt;
        return `<li class="print-item">
          <div class="print-q"><strong>${idx + 1}.</strong> ${esc(label)}</div>
          ${geo ? `<div class="print-diagram">${geo.svg}</div>` : ''}
          ${choices ? `<div class="print-choices">${choices.map((c, i) => `<span>${String.fromCharCode(65 + i)}. ${esc(c)}</span>`).join('')}</div>` : '<div class="print-blank">答：</div>'}
        </li>`;
      })
      .join('');
    const answerHtml = items
      .map((item, idx) => `<span>${idx + 1}. ${esc(item.expected)}</span>`)
      .join('');
    sheet.innerHTML = `<header class="print-header">
        <h2>小小学习实验室 · ${esc(subjectName)}待复习错题单</h2>
        <p>日期：${today} · 共 ${items.length} 题 · 姓名：________</p>
      </header>
      <ol class="print-list">${listHtml}</ol>
      <footer class="print-answers"><strong>家长核对参考答案：</strong><div>${answerHtml}</div></footer>`;
    window.print();
  }

  function renderReview(subject) {
    const name = { math: '数学', english: '英语', chinese: '语文' }[subject];
    const kindOptions =
      subject === 'math'
        ? [
            ['decimal', '小数乘除法'],
            ['geometry', '几何'],
            ['algebra', '字母表示数量关系']
          ]
        : subject === 'english'
          ? [
              ['grammar', '语法'],
              ['spelling', '生词拼写']
            ]
          : [
              ['dictation', '听写'],
              ['recitation', '课文背诵']
            ];

    $('workspace').innerHTML =
      heading(
        `${name}错题，再会一次`,
        '做错会自动记录。同一道错题在不同日期累计答对 3 次，标为“已掌握”；同一天重复答对只计 1 次，防止短时间刷过。'
      ) +
      `<div class="row settings-row">
        <label>查看范围<select id="reviewStatus">
          <option value="pending">待复习</option>
          <option value="all">全部</option>
          <option value="mastered">已掌握</option>
        </select></label>
        <label>题型<select id="reviewKind">
          <option value="all">全部题型</option>
          ${kindOptions.map(([key, label]) => `<option value="${key}">${label}</option>`).join('')}
        </select></label>
        <button type="button" id="printMistakes">打印当前错题单</button>
      </div>
      <div id="reviewExercise"></div>
      <div id="reviewList" class="list"></div>`;

    let currentItems = [];

    function getFilteredItems() {
      const scope = $('reviewStatus').value;
      const kind = $('reviewKind').value;
      return state.mistakes
        .filter(
          m =>
            m.subject === subject &&
            (kind === 'all' || m.kind === kind) &&
            (scope === 'all' || (scope === 'mastered' ? m.streak >= 3 : m.streak < 3))
        )
        .sort((a, b) => (b.updated || 0) - (a.updated || 0));
    }

    function list() {
      currentItems = getFilteredItems();
      $('printMistakes').disabled = currentItems.length === 0;
      $('reviewList').replaceChildren();
      if (!currentItems.length) {
        $('reviewList').innerHTML =
          '<div class="empty"><strong>这里暂时没有错题。</strong><p>先去练一练；做错的内容会自动出现在这里。</p></div>';
        return;
      }
      const today = C.localDateLabel();
      for (const item of currentItems.slice(0, 60)) {
        const article = document.createElement('article');
        article.className = 'list-item';
        const title = document.createElement('strong');
        title.textContent = item.kind === 'dictation' ? '听写词语 · 点击复习后朗读' : item.prompt;
        const detail = document.createElement('p');
        detail.className = 'mini-note';
        const doneToday = item.lastRightDay === today && item.streak < 3 ? ' · 今日已巩固' : '';
        detail.textContent = `累计错 ${item.wrong} 次 · 跨天答对 ${item.streak} / 3 次${item.streak >= 3 ? ' · 已掌握' : ''}${doneToday}`;
        const button = document.createElement('button');
        button.textContent = '再做一次 →';
        button.onclick = () => exercise(item);
        article.append(title, detail, button);
        $('reviewList').append(article);
      }
      if (currentItems.length > 60) {
        const p = document.createElement('p');
        p.textContent = '先显示最近 60 道，可用题型筛选继续查找。';
        $('reviewList').append(p);
      }
    }

    function pickNextReviewItem(currentId) {
      const pending = getFilteredItems().filter(x => x.id !== currentId && x.streak < 3);
      if (pending.length) return pending[0];
      const others = getFilteredItems().filter(x => x.id !== currentId);
      return others[0] || null;
    }

    function exercise(item) {
      const choices = resolveChoices(item);
      const geo = item.kind === 'geometry' ? resolveGeometryTemplate(item) : null;
      const divPair = item.kind === 'decimal' ? parseDivisionPrompt(item.prompt) : null;
      const canShowDivSteps = divPair && window.DivisionLesson?.canBuildCustom?.(divPair.a, divPair.b);

      $('reviewExercise').innerHTML = `<div class="subject-card">
        <h3>${item.kind === 'dictation' ? '听一听，再输入词语' : esc(item.prompt)}</h3>
        ${geo ? `<div class="review-diagram">${geo.svg}<p class="mini-note"><a href="./#checkHeight">回到几何实验室查看原题 ↗</a></p></div>` : ''}
        ${item.kind === 'dictation' || item.kind === 'spelling' ? '<button id="reviewSpeak" type="button" class="yellow">▶ 朗读这道题</button><p id="reviewSpeechStatus" class="mini-note" role="status"></p>' : ''}
        ${
          choices
            ? `<div id="reviewChoices" class="choice-list"></div>`
            : `<form id="reviewForm">
                <label>${item.kind === 'recitation' ? '背诵后输入文字' : '我的答案'}<textarea id="reviewAnswer" rows="2" maxlength="2000" autocomplete="off" spellcheck="false" required></textarea></label>
                <button id="reviewCheck" class="primary" style="margin-top:12px">检查这次复习</button>
              </form>`
        }
        <div id="reviewFeedback" class="feedback" aria-live="polite"></div>
        <div id="reviewAfter" class="row" hidden>
          <button type="button" id="reviewNext" class="primary">下一道待复习 →</button>
          ${canShowDivSteps ? '<button type="button" id="reviewShowSteps" class="yellow">用竖式一步一步看这道题 →</button>' : ''}
        </div>
      </div>`;

      if ($('reviewSpeak')) {
        $('reviewSpeak').onclick = () =>
          speak(item.expected, item.kind === 'dictation' ? 'zh-CN' : 'en-US', 'reviewSpeechStatus');
      }

      let submitted = false;
      function submitAnswer(answer) {
        if (submitted) return;
        const beforeStreak = item.streak;
        const beforeDay = item.lastRightDay || '';
        const today = C.localDateLabel();
        const correct = C.matches(item.kind, answer, item.expected);
        attempt(item, answer, correct, item.id);
        submitted = true;
        if ($('reviewCheck')) $('reviewCheck').disabled = true;

        let title;
        let suffix;
        if (!correct) {
          title = '再看一遍，下一次会更熟。';
          suffix = `正确答案：${item.expected}。${item.explanation} 跨天答对重置为 0 / 3 次。`;
        } else if (item.streak >= 3) {
          title = '这道题暂时掌握了！';
          suffix = `${item.explanation} 已完成 3 / 3 次巩固。`;
        } else if (item.streak === beforeStreak && beforeDay === today) {
          title = '这次也答对了（今日已计 1 次）。';
          suffix = `${item.explanation} 今天这道题已经巩固过，明天再来答对一次才计入掌握进度（当前 ${item.streak} / 3 次）。`;
        } else {
          title = '这次答对了，继续保持。';
          suffix = `${item.explanation} 跨天答对 ${item.streak} / 3 次。`;
        }
        feedback('reviewFeedback', correct, title, suffix);
        list();

        const nextItem = pickNextReviewItem(item.id);
        $('reviewAfter').hidden = false;
        $('reviewNext').hidden = !nextItem;
        if (nextItem) {
          $('reviewNext').onclick = () => exercise(nextItem);
        }
        if ($('reviewShowSteps')) {
          $('reviewShowSteps').onclick = () => openDivisionDemo(divPair.a, divPair.b);
        }
      }

      if (choices) {
        for (const choice of choices) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.textContent = choice;
          btn.onclick = () => {
            if (submitted) return;
            for (const b of $('reviewChoices').children) b.disabled = true;
            btn.classList.add('selected');
            submitAnswer(choice);
          };
          $('reviewChoices').append(btn);
        }
      } else {
        $('reviewForm').onsubmit = e => {
          e.preventDefault();
          const answer = $('reviewAnswer').value.trim();
          if (!answer) return;
          submitAnswer(answer);
        };
        $('reviewAnswer').focus({ preventScroll: true });
      }
    }

    $('printMistakes').onclick = () => {
      if (currentItems.length) printReviewSheet(name, currentItems.slice(0, 40));
    };
    $('reviewStatus').onchange = list;
    $('reviewKind').onchange = list;
    list();
  }

  function renderRecords() {
    const names = { math: '数学', english: '英语', chinese: '语文' };
    $('workspace').innerHTML =
      heading(
        '学习记录与备份',
        '作答次数以实际提交为准。“已掌握”表示同一道错题在不同日期累计答对 3 次，不代表永久不会忘。'
      ) +
      `<table class="stat-table"><thead><tr><th>学科</th><th>已作答</th><th>答对</th><th>待复习</th></tr></thead><tbody>${Object.entries(
        names
      )
        .map(
          ([key, name]) =>
            `<tr><td>${name}</td><td>${state.history.filter(x => x.subject === key).length}</td><td>${state.history.filter(x => x.subject === key && x.correct).length}</td><td>${state.mistakes.filter(x => x.subject === key && x.streak < 3).length}</td></tr>`
        )
        .join('')}</tbody></table>
      <p class="lead">数据保存在当前浏览器。清理网站数据、使用无痕模式或换设备，都可能看不到这些记录。最多保留最近 2000 次作答。</p>
      <div class="row backup-row">
        <button id="exportBackup" class="primary">导出学习记录</button>
        <button id="importBackup">导入备份</button>
        <input id="backupFile" type="file" accept="application/json,.json" hidden>
      </div>
      <button id="exportBeforeImport" hidden>导出导入前的恢复记录</button>
      <p id="backupStatus" class="mini-note" role="status"></p>
      <details><summary>备份里包含什么？</summary>
        <div>
          <p>包含自定义单词表、生字词、课文、错题和练习记录，不包含录音。导入时会合并记录并按编号去重；不会整份覆盖当前数据。</p>
          <p>同一账号的其他设备不会自动同步。要在另一台设备继续学习，请在那里打开本网站并导入备份。导入前的一份记录会暂存在当前浏览器；需要时可导出这份恢复记录。</p>
        </div>
      </details>
      <h3 style="margin-top:26px">最近的练习</h3>
      <div id="recentHistory" class="record-list"></div>`;

    $('recentHistory').replaceChildren();
    if (!state.history.length) {
      $('recentHistory').textContent = '还没有练习记录。从一个小任务开始吧。';
    }
    for (const row of state.history.slice(-10).reverse()) {
      const p = document.createElement('p');
      p.textContent = `${new Date(row.at).toLocaleString('zh-CN')} · ${names[row.subject]} · ${row.correct ? '答对' : '需要复习'}`;
      $('recentHistory').append(p);
    }

    $('exportBackup').onclick = () => {
      const blob = new Blob(
        [JSON.stringify({ app: 'little-study-lab', exportedAt: new Date().toISOString(), data: state }, null, 2)],
        { type: 'application/json' }
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      // 使用本地日期，避免凌晨导出时 UTC 差一天
      a.download = `小小学习记录-${C.localDateLabel()}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      $('backupStatus').textContent = '已生成备份文件，请妥善保存到下载文件夹或自己的网盘。';
    };

    try {
      $('exportBeforeImport').hidden = !localStorage.getItem(KEY + '.before-import');
    } catch {}

    $('exportBeforeImport').onclick = () => {
      try {
        const data = C.validateBackup({
          app: 'little-study-lab',
          data: JSON.parse(localStorage.getItem(KEY + '.before-import'))
        });
        const a = document.createElement('a');
        const url = URL.createObjectURL(
          new Blob([JSON.stringify({ app: 'little-study-lab', data }, null, 2)], { type: 'application/json' })
        );
        a.href = url;
        a.download = '学习记录-导入前恢复.json';
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
      } catch {
        $('backupStatus').textContent = '恢复记录暂不可用，请使用已导出的备份。';
      }
    };

    $('importBackup').onclick = () => $('backupFile').click();
    $('backupFile').onchange = async () => {
      const file = $('backupFile').files[0];
      if (!file) return;
      try {
        if (file.size > 16 * 1024 * 1024) throw Error('备份超过 16 MB，请确认文件是否正确。');
        const imported = C.validateBackup(JSON.parse(await file.text()));
        const merged = C.merge(state, imported);
        try {
          localStorage.setItem(KEY + '.before-import', JSON.stringify(state));
        } catch {
          throw Error('无法保存导入前的恢复记录。请先导出当前记录，释放存储空间后再导入。');
        }
        state = merged;
        $('exportBeforeImport').hidden = false;
        writeBlocked = false;
        storageProblem = '';
        notice('');
        const saved = save();
        stats();
        $('backupStatus').textContent = saved
          ? '备份已合并。已有的练习记录和词表会保留。'
          : '已在当前会话合并，但浏览器保存失败，请立即导出。';
      } catch (error) {
        $('backupStatus').textContent = `没有导入：${error.message}`;
      }
      $('backupFile').value = '';
    };
  }

  function route() {
    if (disposeLesson) {
      disposeLesson();
      disposeLesson = null;
    }
    stopRecognition();
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    const requested = location.hash.slice(1) || 'math';
    const subject = requested.startsWith('english')
      ? 'english'
      : requested.startsWith('chinese')
        ? 'chinese'
        : requested === 'records'
          ? 'records'
          : 'math';
    const key = [...menus[subject].map(x => x[0])].includes(requested) ? requested : subject;
    document.title = `${titles[subject][0]} · 小小学习实验室`;
    $('subjectTitle').textContent = titles[subject][0];
    $('subjectLead').textContent = titles[subject][1];
    document.querySelectorAll('[data-subject]').forEach(a => {
      if (a.dataset.subject === subject) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    $('toolNav').innerHTML = menus[subject]
      .map(
        ([id, label]) =>
          `<a href="${id === 'geometry' ? './#triangleLab' : '#' + id}" ${id === key ? 'aria-current="page"' : ''}>${label}</a>`
      )
      .join('');
    stats();

    if (key === 'math-coop') {
      document.title = '鸡兔同笼 · 小小学习实验室';
      disposeLesson = window.CoopUI.mount($('workspace'));
    } else if (key === 'records') {
      renderRecords();
    } else if (key === 'math-algebra') {
      disposeLesson = window.AlgebraUI.mount($('workspace'), { onAttempt: attempt });
    } else if (key === 'math-division') {
      const initial = pendingDivision;
      pendingDivision = null;
      disposeLesson = window.DivisionUI.mount($('workspace'), { initialCustom: initial });
    } else if (key === 'math-decimal') {
      renderDecimal();
    } else if (key === 'english-grammar') {
      renderGrammar();
    } else if (key === 'english-spelling') {
      renderSpelling();
    } else if (key === 'chinese-dictation') {
      renderDictation();
    } else if (key === 'chinese-recite') {
      renderRecitation();
    } else if (key.endsWith('-review')) {
      renderReview(subject);
    } else {
      overview(subject);
    }
  }

  window.addEventListener('hashchange', route);
  window.addEventListener('pageshow', e => {
    if (e.persisted) route();
  });
  window.addEventListener('pagehide', () => {
    if (disposeLesson) disposeLesson();
    stopRecognition();
    if ('speechSynthesis' in window) speechSynthesis.cancel();
  });
  route();
})();
