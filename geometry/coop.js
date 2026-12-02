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
          <path d="M29 52h9l-2 13 4 1q4 3-1 4h-9q-2 0-2-4Zm28-3h8l-1 15 4 2q3 3-1 4h-8Z" fill="var(--coop-extra-foot, #b6a8c8)" stroke="var(--coop-extra-line, #625a71)"/>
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
    // Keep the order so dragging back restores the chicken most recently changed.
    const rabbitPlaces = [];
    const solution = missingLegs / extraPerRabbit;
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
        <div class="coop-board-heading"><h2>把鸡换成兔子</h2><b class="coop-gap" data-gap></b></div>
        <p class="coop-instruction">先假设 17 只都是鸡。拖动滑杆、点一只动物，或按「演示换法」，看笼子里哪一只变了。</p>
        <div class="coop-yard" role="group" aria-label="笼子里的 17 只动物"></div>
        <p class="coop-step" role="status" aria-atomic="true"><b data-change></b><span data-sum></span></p>
        <div class="coop-meters" aria-label="笼内数量">
          <div><small>头数</small><strong>17 <em>个</em></strong></div>
          <div><small>鸡</small><strong><i data-chickens></i> <em>只</em></strong></div>
          <div><small>兔子</small><strong><i data-rabbits></i> <em>只</em></strong></div>
          <div><small>总腿数</small><strong><i data-legs></i> <em>条</em></strong></div>
        </div>
        <div class="coop-drag">
          <label for="coop-swap">拖动换鸡兔</label>
          <input id="coop-swap" type="range" min="0" max="${heads}" step="1" value="0" aria-describedby="coop-swap-help">
          <div id="coop-swap-help" class="coop-ticks"><span>← 换回鸡</span><span>换成兔子 →</span></div>
        </div>
        <div class="coop-actions"><button class="primary" type="button" data-play></button><button type="button" data-reset>重新开始</button></div>
        <section class="coop-solution" hidden>
          <h3>刚好！4 只兔子，13 只鸡。</h3>
          <p>从 34 条腿到 42 条腿，一共多了 8 条。每换一只多 2 条，所以换了 <b>8 ÷ 2 = 4</b> 只兔子，剩下 <b>17 − 4 = 13</b> 只鸡。</p>
        </section>
      </div>
    </article>`;

    const find = selector => workspace.querySelector(selector);
    const yard = find('.coop-yard');
    const range = find('#coop-swap');
    const play = find('[data-play]');
    const reset = find('[data-reset]');
    const buttons = Array.from({length: heads}, (_, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.addEventListener('click', () => {
        stop();
        const before = rabbitPlaces.length;
        const pos = rabbitPlaces.indexOf(index);
        if (pos === -1) rabbitPlaces.push(index);
        else rabbitPlaces.splice(pos, 1);
        draw(before);
      });
      yard.append(button);
      return button;
    });

    function stop(canResume = false) {
      clearInterval(timer);
      timer = null;
      paused = canResume;
    }

    function controls() {
      play.textContent = timer !== null ? '暂停演示' : paused ? '▶ 继续演示' : '▶ 演示换法';
      reset.disabled = rabbitPlaces.length === 0 && timer === null && !paused;
    }

    function draw(before = null) {
      const rabbits = rabbitPlaces.length;
      const delta = before === null ? 0 : rabbits - before;
      const legs = startingLegs + rabbits * extraPerRabbit;
      const changeLegs = Math.abs(delta) * extraPerRabbit;
      buttons.forEach((button, index) => {
        const rabbit = rabbitPlaces.includes(index);
        const changed = button.getAttribute('aria-pressed') !== String(rabbit);
        button.classList.toggle('coop-just-changed', !!delta && changed);
        if (!changed && !button.querySelector('[data-returned]')) return;
        button.setAttribute('aria-pressed', String(rabbit));
        button.setAttribute('aria-label', `第 ${index + 1} 只，${rabbit ? '兔子，4' : '鸡，2'} 条腿`);
        const returned = !rabbit && changed && delta < 0;
        const badge = rabbit ? '<span>＋2 条</span>' : returned ? '<span data-returned>−2 条</span>' : '';
        button.innerHTML = picture(rabbit) + badge;
      });
      find('[data-chickens]').textContent = heads - rabbits;
      find('[data-rabbits]').textContent = rabbits;
      find('[data-legs]').textContent = legs;
      const gap = targetLegs - legs;
      find('[data-gap]').textContent = gap === 0 ? '正好 42 条腿' : gap > 0 ? `还差 ${gap} 条腿` : `比题目多 ${-gap} 条腿`;
      const note = find('[data-change]');
      const sum = find('[data-sum]');
      if (delta) {
        const count = Math.abs(delta);
        note.textContent = delta > 0 ? `${count} 只鸡换成兔子，多 ${changeLegs} 条腿` : `${count} 只兔子换回鸡，少 ${changeLegs} 条腿`;
        sum.textContent = `${startingLegs + before * extraPerRabbit} ${delta > 0 ? '+' : '−'} ${changeLegs} = ${legs} 条`;
        if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          for (const number of [find('[data-rabbits]'), find('[data-legs]')]) {
            number.getAnimations().forEach(animation => animation.cancel());
            number.animate([{transform:'scale(1)'}, {transform:'scale(1.14)',offset:.35}, {transform:'scale(1)'}], {duration:320});
          }
        }
      } else {
        note.textContent = '先按 17 只鸡来数腿';
        sum.textContent = `17 × 2 = ${startingLegs} 条`;
      }
      range.value = rabbits;
      range.style.setProperty('--shared', `${100 * rabbits / heads}%`);
      range.setAttribute('aria-valuetext', `${rabbits} 只兔子，${heads - rabbits} 只鸡，${legs} 条腿`);
      find('.coop-solution').hidden = gap !== 0;
      controls();
    }

    function setCount(count) {
      const before = rabbitPlaces.length;
      if (count === before) return;
      if (count < before) rabbitPlaces.splice(count);
      else {
        for (let i = 0; rabbitPlaces.length < count; i++) {
          if (!rabbitPlaces.includes(i)) rabbitPlaces.push(i);
        }
      }
      draw(before);
    }

    range.onpointerdown = () => { stop(); controls(); };
    range.oninput = () => { stop(); setCount(range.valueAsNumber); controls(); };
    reset.onclick = () => { stop(); rabbitPlaces.length = 0; draw(); };
    play.onclick = () => {
      if (timer !== null) stop(true);
      else {
        if (rabbitPlaces.length === solution) {
          rabbitPlaces.length = 0;
          draw();
        }
        paused = false;
        timer = setInterval(() => {
          setCount(rabbitPlaces.length + Math.sign(solution - rabbitPlaces.length));
          if (rabbitPlaces.length === solution) { stop(); controls(); }
        }, 1500);
      }
      controls();
    };
    function onVisibility() {
      if (document.hidden && timer !== null) { stop(true); controls(); }
    }
    document.addEventListener('visibilitychange', onVisibility);
    draw();
    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
      document.body.classList.remove('coop-active');
    };
  }
  window.CoopUI = {mount};
})();
