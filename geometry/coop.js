(function () {
  'use strict';

  const heads = 17;
  const targetLegs = 42;
  const chickenLegs = 2;
  const rabbitLegs = 4;
  const startingLegs = heads * chickenLegs;
  const extraPerRabbit = rabbitLegs - chickenLegs;
  const missingLegs = targetLegs - startingLegs;

  // Draw each foot separately so children can count the legs in the pictures.
  const drawings = `<svg class="coop-symbols" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <symbol id="coop-leg" viewBox="0 0 16 22">
        <path d="M6 3v12q0 3 3 3h4" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/>
      </symbol>
      <symbol id="coop-hen" viewBox="0 0 96 78">
        <ellipse cx="47" cy="72" rx="33" ry="3.3" fill="#d9c7a1" opacity=".48"/>
        <g fill="none" stroke="#9f6035" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
          <path d="M44 55v13l-5 3m5-3 5 2M58 55v13l-4 3m4-3 6 2"/>
        </g>
        <g stroke="#75482c" stroke-width="1.8" stroke-linejoin="round">
          <path d="M31 39Q15 37 12 24q-1-4 3-3l13 7Q16 15 20 14q8-1 18 12" fill="#c8763b"/>
          <path d="M19 33q13 3 19-1 10-6 14-17 4-9 15-7 12 2 12 15-1 7-8 15-1 23-25 24Q23 63 19 33Z" fill="#f1bb63"/>
          <path d="M34 39q9 2 21-5 2 11-9 15-7 2-12-4" fill="#e99b48"/>
          <path d="M73 25q7 6 1 11-5 2-6-5" fill="#de7152"/>
          <path d="M77 18l10 4-10 4Z" fill="#f4be4e"/>
          <path d="M56 12q-5-5-1-8 3-2 6 3 0-7 4-6 3 0 3 6 4-5 7-2 2 3-4 7" fill="#dc7657"/>
        </g>
        <circle cx="71" cy="18" r="2" fill="#453a2c"/>
      </symbol>
      <symbol id="coop-bun" viewBox="0 0 96 78">
        <ellipse cx="47" cy="72" rx="35" ry="3.3" fill="#bab3c6" opacity=".5"/>
        <g stroke="#625a71" stroke-width="1.8" stroke-linejoin="round">
          <path d="M29 52h9l-2 13 4 1q4 3-1 4h-9q-2 0-2-4Zm28-3h8l-1 15 4 2q3 3-1 4h-8Z" fill="#b6a8c8"/>
          <circle cx="16" cy="45" r="7" fill="#eee6f2"/>
          <path d="M19 52q-2-17 13-23 11-5 23 0l5-7 12 3q10 3 10 12-1 7-12 9l-3 9q-6 7-18 7H34q-12 0-15-10Z" fill="#d6c6e2"/>
          <path d="M59 28Q43 7 48 4q7-4 18 18Q63 1 69 2q7 0 6 23" fill="#d6c6e2"/>
          <path d="M32 45q-9 8-1 13l9 3-1 6 5 1q5 3-1 4h-9q-4 0-4-5v-4q-9 0-13-5" fill="#d6c6e2" transform="translate(5 -1)"/>
          <path d="M66 48l-1 19 5 1q5 3-1 4h-8q-3 0-3-5l-1-12" fill="#d6c6e2" transform="translate(5 -1)"/>
        </g>
        <path d="m52 9 8 13m10-15 1 13" fill="none" stroke="#e9aac0" stroke-width="3.2" stroke-linecap="round"/>
        <circle cx="74" cy="31" r="2" fill="#44394c"/><path d="m81 36 4 1-3 3Z" fill="#98697c"/>
        <path d="m77 40 9 2m-10 1 8 3" fill="none" stroke="#8e7b94" stroke-width="1.2" stroke-linecap="round"/>
      </symbol>
    </defs>
  </svg>`;

  function picture(rabbit) {
    return `<svg viewBox="0 0 96 78" aria-hidden="true" focusable="false"><use href="#coop-${rabbit ? 'bun' : 'hen'}"/></svg>`;
  }

  function legMarks(count) {
    return '<svg class="coop-leg" viewBox="0 0 16 22" aria-hidden="true" focusable="false"><use href="#coop-leg"/></svg>'.repeat(count);
  }

  function counters(inYard = false) {
    return `<div class="coop-meters" role="group" aria-label="笼里现在的数量">
      <div class="coop-meter"><span>总头数</span><strong>17 <small>个</small></strong><b>始终不变</b></div>
      <div class="coop-meter coop-leg-meter"><span>现在的腿数</span><strong><i data-meter-legs ${inYard ? 'data-legs' : ''}></i> <small>条</small></strong><b data-leg-delta>目标 42 条</b></div>
      <div class="coop-meter coop-rabbit-meter"><span>兔子数</span><strong><i data-meter-rabbits></i> <small>只</small></strong><b data-rabbit-delta>从 0 只开始</b></div>
    </div>`;
  }

  function mount(workspace) {
    document.body.classList.add('coop-active');
    const animals = Array(heads).fill(false);
    let timer = null;
    let paused = false;
    let lastRabbitCount = null;

    workspace.innerHTML = `<article class="coop-lesson">
      ${drawings}
      <header class="coop-intro">
        <div><p class="coop-topic">数学实验室 <span>/</span> 图解应用题</p>
          <h1>鸡兔同笼</h1><p class="coop-question">笼子里有 <strong>17 个头</strong>、<strong>42 条腿</strong>。<br>兔子和鸡各有几只？</p></div>
        <div class="coop-key">
          <figure>${picture(false)}<figcaption>鸡 <b>2</b> 条腿</figcaption></figure>
          <figure>${picture(true)}<figcaption>兔 <b>4</b> 条腿</figcaption></figure>
        </div>
      </header>
      <div class="coop-body">
        <section class="coop-model" aria-labelledby="coop-model-title">
          <h2 id="coop-model-title">为什么用 8 除以 2？</h2>
          <p>先把 17 只动物都当作鸡，每只先数 2 条腿。把题目里的 <b>42 条腿</b>排一排：</p>
          <div class="coop-strip" role="img" aria-label="42 条腿中，棕色的 34 条已经算过，紫色的 8 条还要分。">
            <div class="coop-base-strip"><b>已算过的 34 条</b><div class="coop-strokes">${legMarks(startingLegs)}</div></div>
            <div class="coop-extra-strip"><b>多出的 8 条</b><div class="coop-strokes">${legMarks(missingLegs)}</div></div>
          </div>
          <p class="coop-subtract">17 × 2 = 34（条）<span>42 − 34 = 8（条）</span></p>
          <h3>把多出的 8 条腿分给兔子</h3>
          <div class="coop-one-rabbit" role="img" aria-label="一只兔子的四条腿等于已经数过的两条加上还要补的两条。">
            <figure>${picture(true)}<figcaption>一只兔有 4 条</figcaption></figure><b>=</b>
            <figure><span>${legMarks(chickenLegs)}</span><figcaption>已数过 2 条</figcaption></figure><b>+</b>
            <figure><span>${legMarks(extraPerRabbit)}</span><figcaption>还要补 2 条</figcaption></figure>
          </div>
          <p>刚才把它当作鸡，已经数了 2 条。现在只要补 <strong>4 − 2 = 2 条腿</strong>，就能把这一只改成兔子。</p>
          <div class="coop-sharing">
            <div class="coop-pile"><b>还没分的腿</b><span data-remaining></span><div data-pile></div></div>
            <div class="coop-recipients"><b>每一组给一只兔子</b><div data-recipients></div><small data-group-sum></small></div>
          </div>
          <div class="coop-drag">
            <div class="coop-drag-heading"><label for="coop-share-range">拖动分腿</label><span>目标 42 条腿 · <b data-drag-gap></b></span></div>
            ${counters()}
            <p id="coop-drag-help">向右拖一格，给一只兔子补 2 条腿；向左拖一格，收回 2 条腿。</p>
            <input id="coop-share-range" type="range" min="0" max="${missingLegs / extraPerRabbit}" step="1" value="0" aria-describedby="coop-drag-help">
            <div class="coop-ticks" aria-hidden="true">${Array.from({length: missingLegs / extraPerRabbit + 1}, (_, i) => `<span>${i} 组</span>`).join('')}</div>
          </div>
          <div class="coop-actions"><button type="button" class="primary" data-give>分出 2 条腿</button><button type="button" data-take>收回 2 条腿</button></div>
          <p class="coop-share-note" data-share-note></p>
          <div class="coop-quotient" hidden>
            <div><b>8</b><small>多出的腿数</small></div><span>÷</span><div><b>2</b><small>每只兔补的腿数</small></div><span>=</span><div><b>4</b><small>兔子只数</small></div>
          </div>
        </section>
        <div class="coop-board-heading"><h2>动手换一换</h2>
          <div class="coop-counts"><span>鸡 <b data-chickens></b> 只</span><span>兔 <b data-rabbits></b> 只</span></div>
        </div>
        <p class="coop-instruction">先假设全是鸡。点一只鸡，把它换成兔子。再点一次就能换回来。</p>
        <div class="coop-yard" role="group" aria-label="笼子里的 17 只动物"></div>
        ${counters(true)}
        <div class="coop-gap"><b data-gap></b></div>
        <div class="coop-actions"><button class="primary" type="button" data-play></button>
          <button type="button" data-reset>重新开始</button></div>
        <p class="coop-sr" role="status" aria-atomic="true"></p>
        <section class="coop-solution" hidden>
          <h3>刚好！4 只兔子，13 只鸡。</h3>
          <p>17 只鸡有 17 × 2 = 34 条腿，还差 42 − 34 = 8 条。每把一只鸡换成一只兔，头数相同，多出 4 − 2 = 2 条腿。</p>
          <p>所以要换 <b>8 ÷ 2 = 4</b> 只兔子，剩下 <b>17 − 4 = 13</b> 只鸡。</p>
          <p class="coop-check">验算　4 + 13 = 17 个头，4 × 4 + 13 × 2 = 42 条腿。</p>
        </section>
      </div>
    </article>`;

    const find = selector => workspace.querySelector(selector);
    const yard = find('.coop-yard');
    const play = find('[data-play]');
    const reset = find('[data-reset]');
    const range = find('#coop-share-range');
    const panels = Array.from(workspace.querySelectorAll('.coop-meters'));
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const buttons = animals.map((_, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.addEventListener('click', () => {
        stop();
        animals[index] = !animals[index];
        refresh();
      });
      yard.append(button);
      return button;
    });

    function stop(canResume = false) {
      clearInterval(timer);
      timer = null;
      paused = canResume;
    }

    function showGroups(rabbits, gap) {
      const groups = Math.min(rabbits, missingLegs / extraPerRabbit);
      const remaining = missingLegs - groups * extraPerRabbit;
      find('[data-remaining]').textContent = `${remaining} 条`;
      find('[data-pile]').innerHTML = remaining ? legMarks(remaining) : '<small>分完了</small>';
      find('[data-recipients]').innerHTML = groups
        ? Array.from({length: groups}, (_, i) => `<figure class="coop-pair-card"><span>${legMarks(extraPerRabbit)}</span>${picture(true)}<figcaption>第 ${i + 1} 只兔</figcaption></figure>`).join('')
        : '<small>点「分出 2 条腿」，看看第一组给谁。</small>';
      find('[data-group-sum]').textContent = groups > 1
        ? `${Array(groups).fill(extraPerRabbit).join(' + ')} = ${groups * extraPerRabbit}（条）` : '';
      let note = '试着每次分出 2 条腿，数数 8 条腿一共能分几组。';
      if (gap < 0) note = `8 条腿已经分完了。笼里还有 ${rabbits - groups} 只兔子没分到，按现在的只数，比题目多算了 ${-gap} 条腿。`;
      else if (gap === 0) note = '8 条腿正好分成 4 组，每组给 1 只兔，所以有 4 只兔子，另外 13 只是鸡。';
      else if (groups) note = `已经分了 ${groups} 组，找出了 ${groups} 只兔子。还剩 ${remaining} 条腿。`;
      find('[data-share-note]').textContent = note;
      find('.coop-quotient').hidden = gap !== 0;
      find('[data-give]').disabled = remaining === 0;
      find('[data-take]').disabled = rabbits === 0;
      find('[data-take]').textContent = gap < 0 ? '撤回多换的兔子' : '收回 2 条腿';
      return note;
    }

    function updateCounters(rabbits, legs) {
      const change = lastRabbitCount === null ? 0 : rabbits - lastRabbitCount;
      lastRabbitCount = rabbits;
      for (const panel of panels) {
        const legNumber = panel.querySelector('[data-meter-legs]');
        const rabbitNumber = panel.querySelector('[data-meter-rabbits]');
        legNumber.textContent = legs;
        rabbitNumber.textContent = rabbits;
        if (!change) continue;
        const verb = change > 0 ? '刚多' : '刚少';
        panel.querySelector('[data-leg-delta]').textContent = `${verb} ${Math.abs(change) * extraPerRabbit} 条`;
        panel.querySelector('[data-rabbit-delta]').textContent = `${verb} ${Math.abs(change)} 只`;
        panel.dataset.direction = change > 0 ? 'up' : 'down';
        for (const number of [legNumber, rabbitNumber]) {
          if (reducedMotion.matches || !number.animate) continue;
          number.getAnimations().forEach(animation => animation.cancel());
          number.animate([{transform:'scale(1)'}, {transform:'scale(1.18)',offset:.35}, {transform:'scale(1)'}], {duration:360,easing:'ease-out'});
        }
      }
    }

    function refresh() {
      const rabbits = animals.filter(Boolean).length;
      const legs = startingLegs + extraPerRabbit * rabbits;
      const gap = targetLegs - legs;
      const difference = gap > 0 ? `还差 ${gap} 条腿` : gap < 0 ? `多了 ${-gap} 条腿` : '正好 42 条腿';
      buttons.forEach((button, i) => {
        const rabbit = animals[i];
        if (button.getAttribute('aria-pressed') === String(rabbit)) return;
        button.setAttribute('aria-pressed', String(rabbit));
        button.setAttribute('aria-label', `第 ${i + 1} 只，${rabbit ? '兔子，4' : '鸡，2'} 条腿`);
        button.innerHTML = picture(rabbit);
      });
      find('[data-chickens]').textContent = heads - rabbits;
      find('[data-rabbits]').textContent = rabbits;
      updateCounters(rabbits, legs);
      const groups = Math.min(rabbits, Number(range.max));
      range.value = groups;
      range.style.setProperty('--shared', `${100 * groups / Number(range.max)}%`);
      range.setAttribute('aria-valuetext', `已分 ${groups} 组，${groups * extraPerRabbit} 条腿`);
      find('[data-drag-gap]').textContent = gap === 0 ? '正好' : difference;
      find('[data-gap]').textContent = difference;
      find('.coop-gap').dataset.state = gap === 0 ? 'match' : gap < 0 ? 'over' : 'under';
      const shareNote = showGroups(rabbits, gap);
      find('.coop-solution').hidden = gap !== 0;
      find('[role="status"]').textContent = `${shareNote} 笼里有 ${heads} 个头，${legs} 条腿。${difference}。`;
      play.textContent = timer !== null ? '暂停演示' : paused ? '▶ 继续演示' : '▶ 演示换法';
      reset.disabled = !rabbits && timer === null && !paused;
    }

    function setRabbitCount(count) {
      stop();
      const change = count - animals.filter(Boolean).length;
      for (let i = 0; i < Math.abs(change); i++) {
        if (change > 0) animals[animals.indexOf(false)] = true;
        else animals[animals.lastIndexOf(true)] = false;
      }
      refresh();
    }
    range.onpointerdown = () => {
      if (timer !== null) {
        stop();
        refresh();
      }
    };
    range.oninput = () => setRabbitCount(range.valueAsNumber);
    find('[data-give]').onclick = () => setRabbitCount(animals.filter(Boolean).length + 1);
    find('[data-take]').onclick = () => setRabbitCount(animals.filter(Boolean).length - 1);

    play.onclick = () => {
      if (timer !== null) {
        stop(true);
      } else {
        if (!paused) animals.fill(false);
        paused = false;
        timer = setInterval(() => {
          animals[animals.indexOf(false)] = true;
          if (animals.filter(Boolean).length * extraPerRabbit === missingLegs) stop();
          refresh();
        }, 1200);
      }
      refresh();
    };
    reset.onclick = () => {
      stop();
      animals.fill(false);
      refresh();
    };
    function onVisibility() {
      if (document.hidden && timer !== null) {
        stop(true);
        refresh();
      }
    }
    document.addEventListener('visibilitychange', onVisibility);
    refresh();
    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
      document.body.classList.remove('coop-active');
    };
  }
  window.CoopUI = {mount};
})();
