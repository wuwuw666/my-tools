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

  function mount(workspace) {
    document.body.classList.add('coop-active');
    const animals = Array(heads).fill(false);
    let timer = null;
    let paused = false;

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
        <div class="coop-board-heading"><h2>动手换一换</h2>
          <div class="coop-counts"><span>鸡 <b data-chickens></b> 只</span><span>兔 <b data-rabbits></b> 只</span></div>
        </div>
        <p class="coop-instruction">先假设全是鸡。点一只鸡，把它换成兔子。再点一次就能换回来。</p>
        <div class="coop-yard" role="group" aria-label="笼子里的 17 只动物"></div>
        <div class="coop-reading">
          <div><small>头数</small><strong>17 <em>个</em></strong></div>
          <div><small>现在的腿数</small><strong><span data-legs></span> <em>条</em></strong></div>
          <div class="coop-gap"><b data-gap></b>
            <div class="coop-pairs" aria-hidden="true">${'<i></i>'.repeat(missingLegs)}</div>
          </div>
        </div>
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
      find('[data-legs]').textContent = legs;
      find('[data-gap]').textContent = difference;
      find('.coop-gap').dataset.state = gap === 0 ? 'match' : gap < 0 ? 'over' : 'under';
      find('.coop-pairs').querySelectorAll('i').forEach((dot, i) => dot.classList.toggle('filled', i < legs - startingLegs));
      find('.coop-solution').hidden = gap !== 0;
      find('[role="status"]').textContent = `${rabbits} 只兔子，${heads - rabbits} 只鸡，17 个头，${legs} 条腿。${difference}。`;
      play.textContent = timer !== null ? '暂停演示' : paused ? '▶ 继续演示' : '▶ 演示换法';
      reset.disabled = !rabbits && timer === null && !paused;
    }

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
