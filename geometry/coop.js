(function () {
  'use strict';

  const C = window.CoopLesson;

  // 单独画出每只脚，让孩子可以直接在图里数腿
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
    let problem = C.validateProblem(C.presets[0].heads, C.presets[0].targetLegs);
    let activePresetId = C.presets[0].id;
    // 记录变为兔子的槽位顺序，滑杆往回拖时按最近变兔的顺序变回鸡
    const rabbitPlaces = [];
    let buttons = [];
    let timer = null;
    let paused = false;

    workspace.innerHTML = `<article class="coop-lesson">
      ${drawings}
      <header class="coop-intro">
        <div>
          <p class="coop-topic">数学实验室 <span>/</span> 图解应用题</p>
          <h1>鸡兔同笼</h1>
          <p class="coop-question">笼子里有 <strong data-q-heads>17 个头</strong>、<strong data-q-legs>42 条腿</strong>。<br>兔子和鸡各有几只？</p>
        </div>
        <div class="coop-key">
          <figure>${picture(false)}<figcaption>鸡 <b>2</b> 条腿</figcaption></figure>
          <figure>${picture(true)}<figcaption>兔 <b>4</b> 条腿</figcaption></figure>
        </div>
      </header>
      <div class="coop-body">
        <div class="coop-presets" role="group" aria-label="选择鸡兔同笼题目">
          ${C.presets
            .map(
              (p, i) =>
                `<button type="button" data-preset="${p.id}" aria-pressed="${i === 0}">${p.label}</button>`
            )
            .join('')}
        </div>
        <details class="coop-custom-box">
          <summary>自己出一道鸡兔同笼</summary>
          <form class="coop-custom-form" data-custom-form>
            <label>总头数（2～30）<input type="number" min="2" max="30" step="1" data-custom-heads value="17" required></label>
            <label>总腿数（偶数）<input type="number" min="4" max="120" step="2" data-custom-legs value="42" required></label>
            <button type="submit" class="primary">换进笼子</button>
          </form>
          <p class="mini-note" data-custom-error role="status"></p>
        </details>
        <div class="coop-board-heading"><h2>把鸡换成兔子</h2><b class="coop-gap" data-gap></b></div>
        <p class="coop-instruction" data-instruction></p>
        <div class="coop-yard" role="group" aria-label="笼子里的动物"></div>
        <p class="coop-step" role="status" aria-atomic="true"><b data-change></b><span data-sum></span></p>
        <div class="coop-meters" aria-label="笼内数量">
          <div><small>头数</small><strong><i data-heads>17</i> <em>个</em></strong></div>
          <div><small>鸡</small><strong><i data-chickens></i> <em>只</em></strong></div>
          <div><small>兔子</small><strong><i data-rabbits></i> <em>只</em></strong></div>
          <div><small>总腿数</small><strong><i data-legs></i> <em>条</em></strong></div>
        </div>
        <div class="coop-drag">
          <label for="coop-swap">拖动换鸡兔</label>
          <input id="coop-swap" type="range" min="0" max="17" step="1" value="0" aria-describedby="coop-swap-help">
          <div id="coop-swap-help" class="coop-ticks"><span>← 换回鸡</span><span>换成兔子 →</span></div>
        </div>
        <div class="coop-actions">
          <button class="primary" type="button" data-play></button>
          <button type="button" data-reset>重新开始</button>
        </div>
        <section class="coop-solution" hidden>
          <h3 data-sol-title></h3>
          <p data-sol-text></p>
        </section>
      </div>
    </article>`;

    const find = selector => workspace.querySelector(selector);
    const yard = find('.coop-yard');
    const range = find('#coop-swap');
    const play = find('[data-play]');
    const reset = find('[data-reset]');

    function stop(canResume = false) {
      clearInterval(timer);
      timer = null;
      paused = canResume;
    }

    function controls() {
      play.textContent = timer !== null ? '暂停演示' : paused ? '▶ 继续演示' : '▶ 演示换法';
      reset.disabled = rabbitPlaces.length === 0 && timer === null && !paused;
    }

    function rebuildYard() {
      yard.replaceChildren();
      yard.setAttribute('aria-label', `笼子里的 ${problem.heads} 只动物`);
      buttons = Array.from({ length: problem.heads }, (_, index) => {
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
    }

    function applyProblem(nextProblem, presetId) {
      stop();
      problem = nextProblem;
      activePresetId = presetId;
      rabbitPlaces.length = 0;
      find('[data-q-heads]').textContent = `${problem.heads} 个头`;
      find('[data-q-legs]').textContent = `${problem.targetLegs} 条腿`;
      find('[data-heads]').textContent = String(problem.heads);
      find('[data-instruction]').textContent = `先假设 ${problem.heads} 只都是鸡。拖动滑杆、点一只动物，或按「演示换法」，看笼子里哪一只变了。`;
      find('[data-custom-heads]').value = String(problem.heads);
      find('[data-custom-legs]').value = String(problem.targetLegs);
      range.max = String(problem.heads);
      range.value = '0';
      find('[data-sol-title]').textContent = `刚好！${problem.rabbits} 只兔子，${problem.chickens} 只鸡。`;
      find('[data-sol-text]').innerHTML =
        problem.missingLegs === 0
          ? `全部按鸡算正好是 ${problem.startingLegs} 条腿，不需要换成兔子，所以是 <b>0</b> 只兔子、<b>${problem.chickens}</b> 只鸡。`
          : `从 ${problem.startingLegs} 条腿到 ${problem.targetLegs} 条腿，一共多了 ${problem.missingLegs} 条。每换一只多 2 条，所以换了 <b>${problem.missingLegs} ÷ 2 = ${problem.rabbits}</b> 只兔子，剩下 <b>${problem.heads} − ${problem.rabbits} = ${problem.chickens}</b> 只鸡。`;

      workspace.querySelectorAll('[data-preset]').forEach(btn => {
        btn.setAttribute('aria-pressed', String(btn.dataset.preset === activePresetId));
      });
      rebuildYard();
      draw();
    }

    function draw(before = null) {
      const rabbits = rabbitPlaces.length;
      const delta = before === null ? 0 : rabbits - before;
      const status = C.evaluateState(problem, rabbits);
      const changeLegs = Math.abs(delta) * problem.extraPerRabbit;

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

      find('[data-chickens]').textContent = String(status.chickens);
      find('[data-rabbits]').textContent = String(status.rabbits);
      find('[data-legs]').textContent = String(status.legs);
      find('[data-gap]').textContent =
        status.gap === 0
          ? `正好 ${problem.targetLegs} 条腿`
          : status.gap > 0
            ? `还差 ${status.gap} 条腿`
            : `比题目多 ${-status.gap} 条腿`;

      const note = find('[data-change]');
      const sum = find('[data-sum]');
      if (delta) {
        const count = Math.abs(delta);
        note.textContent =
          delta > 0 ? `${count} 只鸡换成兔子，多 ${changeLegs} 条腿` : `${count} 只兔子换回鸡，少 ${changeLegs} 条腿`;
        sum.textContent = `${problem.startingLegs + before * problem.extraPerRabbit} ${delta > 0 ? '+' : '−'} ${changeLegs} = ${status.legs} 条`;
        if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          for (const number of [find('[data-rabbits]'), find('[data-legs]')]) {
            number.getAnimations().forEach(animation => animation.cancel());
            number.animate(
              [{ transform: 'scale(1)' }, { transform: 'scale(1.14)', offset: 0.35 }, { transform: 'scale(1)' }],
              { duration: 320 }
            );
          }
        }
      } else {
        note.textContent = `先按 ${problem.heads} 只鸡来数腿`;
        sum.textContent = `${problem.heads} × 2 = ${problem.startingLegs} 条`;
      }

      range.value = String(rabbits);
      range.style.setProperty('--shared', `${(100 * rabbits) / problem.heads}%`);
      range.setAttribute('aria-valuetext', `${rabbits} 只兔子，${status.chickens} 只鸡，${status.legs} 条腿`);
      find('.coop-solution').hidden = !status.solved;
      controls();
    }

    function setCount(count) {
      const before = rabbitPlaces.length;
      if (count === before) return;
      if (count < before) {
        rabbitPlaces.splice(count);
      } else {
        for (let i = 0; rabbitPlaces.length < count; i++) {
          if (!rabbitPlaces.includes(i)) rabbitPlaces.push(i);
        }
      }
      draw(before);
    }

    workspace.querySelectorAll('[data-preset]').forEach(btn => {
      btn.onclick = () => {
        const preset = C.presets.find(p => p.id === btn.dataset.preset);
        if (!preset) return;
        find('[data-custom-error]').textContent = '';
        applyProblem(C.validateProblem(preset.heads, preset.targetLegs), preset.id);
      };
    });

    find('[data-custom-form]').onsubmit = e => {
      e.preventDefault();
      try {
        const nextProblem = C.validateProblem(find('[data-custom-heads]').value, find('[data-custom-legs]').value);
        find('[data-custom-error]').textContent = `已切换到自定义题目：${nextProblem.heads} 个头、${nextProblem.targetLegs} 条腿。`;
        applyProblem(nextProblem, '');
      } catch (err) {
        find('[data-custom-error]').textContent = err.message;
      }
    };

    range.onpointerdown = () => {
      stop();
      controls();
    };
    range.oninput = () => {
      stop();
      setCount(range.valueAsNumber);
      controls();
    };
    reset.onclick = () => {
      stop();
      rabbitPlaces.length = 0;
      draw();
    };
    play.onclick = () => {
      if (timer !== null) {
        stop(true);
      } else {
        if (rabbitPlaces.length === problem.rabbits) {
          rabbitPlaces.length = 0;
          draw();
        }
        paused = false;
        if (problem.rabbits === 0) {
          draw();
        } else {
          timer = setInterval(() => {
            setCount(rabbitPlaces.length + Math.sign(problem.rabbits - rabbitPlaces.length));
            if (rabbitPlaces.length === problem.rabbits) {
              stop();
              controls();
            }
          }, 1500);
        }
      }
      controls();
    };

    function onVisibility() {
      if (document.hidden && timer !== null) {
        stop(true);
        controls();
      }
    }
    document.addEventListener('visibilitychange', onVisibility);
    applyProblem(problem, activePresetId);

    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
      document.body.classList.remove('coop-active');
    };
  }

  window.CoopUI = { mount };
})();
