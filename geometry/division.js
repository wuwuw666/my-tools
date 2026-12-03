(function () {
  'use strict';
  const L = window.DivisionLesson;
  const esc = s =>
    String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

  function boardSvg(lesson, step) {
    const b = step.board;
    const x = c => 126 + c * 36;
    const y = i => i * 34 + 124;
    const width = Math.max(292, x(lesson.columns - 1) + 45);
    const height = 132 + lesson.roundCount * 68;
    const focus = b.focus;
    const text = (value, c, baseline, active = false, extra = '') =>
      `${active ? `<rect class="division-cell" x="${x(c) - 16}" y="${baseline - 26}" width="32" height="35" rx="5"/>` : ''}<text x="${x(c)}" y="${baseline}" class="${active ? 'division-focus ' : ''}${extra}">${esc(value)}</text>`;

    let out = `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(step.title + '。' + step.calculation + '。' + step.explanation)}">`;
    if (!b.ready) {
      return (
        out +
        `<text x="${width / 2}" y="95" style="font-size:23px">${esc(lesson.example.a)} ÷ ${esc(lesson.example.b)}</text><text class="division-place" x="${width / 2}" y="139">先读题，再写竖式</text></svg>`
      );
    }

    const pointX = x(b.integerDigits - 1) + 18;
    // 用垂直虚线连接商与被除数的小数点，不改变数字列位置
    if (focus?.target === 'point') {
      out += `<path d="M${pointX} 18V105" stroke="#b06a21" stroke-dasharray="3 4"/>`;
    }
    out += `<path class="division-rule" d="M100 57 H${width - 20} M100 57 Q112 76 100 100"/><text x="82" y="92" style="text-anchor:end">${lesson.divisor}</text>`;

    const baseLen = lesson.dividend.replace('.', '').length;
    for (let c = 0; c < b.digits.length; c++) {
      const active = focus?.target === 'dividend' && focus.col === c;
      out += text(b.digits[c], c, 92, active, c >= baseLen ? 'division-added' : '');
    }
    if (b.dividendPoint) out += `<text x="${pointX}" y="92">.</text>`;
    out += `<text class="division-place" x="${x(b.integerDigits - 1)}" y="14">个位</text>`;

    for (const q of b.quotient) {
      out += text(q.digit, q.col, 44, focus?.target === 'quotient' && focus.col === q.col);
    }
    if (b.dot) {
      out += `${focus?.target === 'point' ? `<rect class="division-cell" x="${pointX - 8}" y="22" width="16" height="29" rx="4"/>` : ''}<text x="${pointX}" y="44" class="${focus?.target === 'point' ? 'division-focus' : ''}">.</text>`;
    }

    b.rows.forEach((row, i) => {
      const baseline = y(i);
      const start = row.end - row.text.length + 1;
      const active = focus?.target === 'row' && focus.index === i;
      if (row.kind === 'product') {
        out += `<text x="${x(row.end - row.span + 1) - 32}" y="${baseline}" style="font-size:19px">−</text><path class="division-rule" d="M${x(row.end - row.span + 1) - 18} ${baseline + 10} H${x(row.end) + 17}"/>`;
      }
      for (let j = 0; j < row.text.length; j++) {
        out += text(row.text[j], start + j, baseline, active);
      }
    });

    if (b.arrow) {
      const ax = x(b.arrow.col);
      const bottom = y(b.arrow.row) - 27;
      out += `<path class="division-arrow" d="M${ax + 12} 102 V${bottom - 10} l-5 -7 m5 7 l5 -7"/>`;
    }
    if (lesson.example.recurring && ['result', 'check'].includes(step.kind)) {
      out += `<text x="${x(b.digits.length - 1) + 29}" y="44">…</text>`;
    }
    return out + '</svg>';
  }

  function mount(container, options = {}) {
    container.innerHTML = `<div class="division-lesson">
      <span class="badge">五年级 · 看懂竖式</span>
      <h2>小数除法，一步一步来</h2>
      <p class="lead">看清每个数字写在哪一位，再看“除、乘、减、落”怎样接着算。选一个例子，或自己输入一道题开始。</p>
      <div class="division-examples" role="group" aria-label="8 个竖式例题">${L.examples
        .map(
          (e, i) =>
            `<button type="button" data-example="${i}" aria-pressed="${i === 0}"><strong>${i + 1}. ${e.a} ÷ ${e.b}</strong><span>${e.topic}</span></button>`
        )
        .join('')}</div>
      <form class="division-custom" data-role="customForm">
        <div class="division-custom-fields">
          <label>被除数<input type="text" inputmode="decimal" data-role="customA" placeholder="例如 5.04" maxlength="12" required></label>
          <span class="division-op" aria-hidden="true">÷</span>
          <label>除数<input type="text" inputmode="decimal" data-role="customB" placeholder="例如 0.12" maxlength="12" required></label>
          <button type="submit" class="primary">演示这道题</button>
        </div>
        <p class="mini-note" data-role="customError" role="status"></p>
      </form>
      <div class="division-toolbar">
        <button type="button" data-action="prev">← 上一步</button>
        <button type="button" data-action="next" class="primary">下一步 →</button>
        <button type="button" data-action="play" class="yellow">▶ 播放动画</button>
        <button type="button" data-action="restart">从头开始</button>
        <label>每步停留<select data-role="speed">
          <option value="5000" selected>慢慢看 · 5 秒</option>
          <option value="8000">仔细读 · 8 秒</option>
          <option value="2500">快速复习 · 2.5 秒</option>
        </select></label>
      </div>
      <p class="division-hint" data-role="hint">点“下一步”亲手推进，或点黄色按钮自动播放；随时可以暂停。</p>
      <div class="division-progress">
        <label for="divisionSeek">步骤</label>
        <input id="divisionSeek" type="range" min="0" value="0" step="1">
        <output for="divisionSeek" data-role="counter"></output>
      </div>
      <div data-role="conversion"></div>
      <div class="division-stage">
        <div class="division-board">
          <div class="division-board-label">竖式草稿 · 黄色框是这一步的位置</div>
          <div data-role="board"></div>
        </div>
        <div class="division-explanation" aria-live="polite" aria-atomic="true" data-role="explanation"></div>
      </div>
      <p class="mini-note">每次只突出一个动作。想停下来想一想，就暂停；也可以拖动步骤条回看。</p>
      <button type="button" data-action="all">查看完整过程</button>
      <details data-role="transcript">
        <summary>文字步骤 · 可点击回看</summary>
        <ol class="division-transcript" data-role="steps"></ol>
      </details>
      <p class="mini-note">例题用于理解方法，不对应指定教材。播放只演示计算，不计入作答记录。</p>
    </div>`;

    const $ = role => container.querySelector(`[data-role="${role}"]`);
    const button = action => container.querySelector(`[data-action="${action}"]`);
    const slider = container.querySelector('#divisionSeek');
    let lesson;
    let index = 0;
    let playing = false;
    let timer = null;
    let disposed = false;

    function stop() {
      playing = false;
      clearTimeout(timer);
      timer = null;
      button('play').textContent = index === lesson?.steps.length - 1 ? '↻ 重新播放' : '▶ 播放动画';
      button('play').setAttribute('aria-pressed', 'false');
    }

    function used() {
      $('hint').hidden = true;
      button('play').classList.remove('yellow');
    }

    function draw() {
      const step = lesson.steps[index];
      $('board').innerHTML = boardSvg(lesson, step);
      $('explanation').innerHTML = `<div class="division-step-kind">第 ${index + 1} / ${lesson.steps.length} 步 · ${playing ? '播放中' : '停下来想一想'}</div><h3>${esc(step.title)}</h3><p class="division-calculation">${esc(step.calculation)}</p><p>${esc(step.explanation)}</p>`;
      $('counter').textContent = `${index + 1} / ${lesson.steps.length}`;
      slider.max = lesson.steps.length - 1;
      slider.value = index;
      slider.setAttribute('aria-valuetext', `第 ${index + 1} 步：${step.title}`);
      button('prev').disabled = index === 0;
      button('next').disabled = index === lesson.steps.length - 1;
      button('play').textContent = playing
        ? 'Ⅱ 暂停'
        : index === lesson.steps.length - 1
          ? '↻ 重新播放'
          : '▶ 播放动画';
      button('play').setAttribute('aria-pressed', String(playing));
      $('conversion').innerHTML = lesson.shift
        ? `<div class="division-conversion"><p>原题：${esc(lesson.example.a)} ÷ ${esc(lesson.example.b)}</p><p><strong>${
            step.board.converted
              ? `同时 × ${10 ** lesson.shift} → ${lesson.dividend} ÷ ${lesson.divisor}`
              : `先想一想：怎样让 ${esc(lesson.example.b)} 变成整数？`
          }</strong></p></div>`
        : '';
      $('steps')
        .querySelectorAll('button')
        .forEach((b, i) => {
          if (i === index) b.setAttribute('aria-current', 'step');
          else b.removeAttribute('aria-current');
        });
    }

    function schedule() {
      clearTimeout(timer);
      if (!playing || disposed) return;
      timer = setTimeout(() => {
        if (disposed || !container.isConnected) {
          stop();
          return;
        }
        if (index < lesson.steps.length - 1) index++;
        if (index === lesson.steps.length - 1) stop();
        draw();
        schedule();
      }, Number($('speed').value));
    }

    function go(next) {
      used();
      stop();
      index = Math.max(0, Math.min(lesson.steps.length - 1, next));
      draw();
    }

    function loadLesson(builtLesson, activeExampleIndex) {
      stop();
      lesson = builtLesson;
      index = 0;
      container.querySelectorAll('[data-example]').forEach(b => {
        b.setAttribute('aria-pressed', String(Number(b.dataset.example) === activeExampleIndex));
      });
      $('steps').innerHTML = lesson.steps
        .map(
          (s, n) =>
            `<li><button type="button" data-step="${n}"><b>${esc(s.title)}</b> · ${esc(s.calculation)}</button><p>${esc(s.explanation)}</p></li>`
        )
        .join('');
      $('transcript').open = false;
      draw();
    }

    function select(i) {
      $('customError').textContent = '';
      loadLesson(L.build(i), i);
    }

    function loadCustom(aVal, bVal) {
      try {
        const built = L.buildCustom(aVal, bVal);
        $('customA').value = built.example.a;
        $('customB').value = built.example.b;
        $('customError').textContent = `已生成自定义竖式：${built.example.a} ÷ ${built.example.b}`;
        loadLesson(built, -1);
      } catch (err) {
        $('customError').textContent = err.message;
      }
    }

    $('customForm').onsubmit = e => {
      e.preventDefault();
      used();
      loadCustom($('customA').value, $('customB').value);
    };

    container.querySelectorAll('[data-example]').forEach(b => {
      b.onclick = () => {
        used();
        select(Number(b.dataset.example));
      };
    });
    $('steps').onclick = e => {
      const b = e.target.closest('[data-step]');
      if (b) go(Number(b.dataset.step));
    };
    button('prev').onclick = () => go(index - 1);
    button('next').onclick = () => go(index + 1);
    button('restart').onclick = () => go(0);
    button('play').onclick = () => {
      used();
      if (playing) {
        stop();
        draw();
        return;
      }
      if (index === lesson.steps.length - 1) index = 0;
      playing = true;
      draw();
      schedule();
    };
    button('all').onclick = () => {
      go(lesson.steps.length - 1);
      $('transcript').open = true;
    };
    slider.oninput = () => go(Number(slider.value));
    $('speed').onchange = schedule;

    const onVisibility = () => {
      if (document.hidden) {
        stop();
        draw();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    if (options.initialCustom && L.canBuildCustom(options.initialCustom.a, options.initialCustom.b)) {
      loadCustom(options.initialCustom.a, options.initialCustom.b);
    } else {
      select(0);
    }

    return () => {
      disposed = true;
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }

  window.DivisionUI = { mount };
})();
