(function () {
  'use strict';
  const C = window.AlgebraLesson;
  const names = ['数的机器', '长条表示关系', '小棒找规律', '周长和面积', '代入求值', '小挑战'];

  function mount(host, options = {}) {
    host.classList.add('algebra-workspace');
    let step = 0;
    let disposed = false;
    let observer = null;
    let drag = null;
    let redraw = () => {};
    const s = {
      a: 3,
      rule: 'add',
      machineStep: 0,
      x: 8,
      barMode: 'more',
      sticks: 3,
      selectedStick: 0,
      side: 3,
      shapeMode: 'perimeter',
      edges: 0,
      rows: 0,
      va: 3,
      vb: 2,
      expression: 0,
      subStep: 0,
      quizAnswers: {}
    };
    const revealed = Array(names.length).fill(false);
    const used = Array(names.length).fill(false);

    host.innerHTML = `<div class="algebra-lesson">
      <span class="badge">数学 · 字母表示数量关系</span>
      <h2>让字母说清数量关系</h2>
      <p class="lead">先动手看变化，再用字母说出规律，最后做 5 道小挑战巩固。这是学习方程的基础，先不急着解方程。</p>
      <ol class="alg-steps" aria-label="六步学习顺序">${names
        .map((name, i) => `<li><button type="button" data-step="${i}">${i + 1} · ${name}</button></li>`)
        .join('')}</ol>
      <div id="algStage" class="alg-stage"></div>
      <div class="alg-pager">
        <button id="algPrev" type="button">← 上一步</button>
        <button id="algNext" class="primary" type="button">下一步 →</button>
      </div>
      <p class="mini-note">根据提供的教材第89—95页设计互动例子；不代表整套教材配套。前五步动手操作不计入作答记录；第 6 步小挑战答错会自动加入“数学错题”。</p>
    </div>`;

    const $ = id => host.querySelector('#' + id);
    function touched() {
      used[step] = true;
      if ($('algHint')) $('algHint').hidden = true;
    }

    function shell(title, task, controls, visual, more = '', withReveal = true) {
      $('algStage').innerHTML = `<h3 id="algHeading" tabindex="-1">${step + 1} / ${names.length} · ${title}</h3>
        <p class="alg-task">${task}</p>
        ${
          withReveal
            ? `<p id="algHint" class="alg-hint" ${used[step] ? 'hidden' : ''}>${
                step === 2
                  ? '点“增加一个”，再点四边形数一数。'
                  : step === 4
                    ? '拖动数字牌的滑块，再点“把字母换成数”。'
                    : '拖动滑块或图中的蓝色圆点，看看哪里变了。'
              }</p>`
            : ''
        }
        ${controls}
        <div class="alg-visual">${visual}</div>
        ${more}
        ${
          withReveal
            ? `<button id="algReveal" class="yellow" type="button" aria-expanded="${revealed[step]}">${
                revealed[step] ? '收起字母式子' : '看字母式子'
              }</button><div id="algRule" class="alg-rule" ${revealed[step] ? '' : 'hidden'}></div>`
            : ''
        }`;
      if (step === 0 && $('algHint')) $('algHint').textContent = '拖动输入滑块，再点“送入机器”。';
      if (withReveal && $('algReveal')) {
        $('algReveal').onclick = () => {
          revealed[step] = !revealed[step];
          $('algRule').hidden = !revealed[step];
          $('algReveal').setAttribute('aria-expanded', String(revealed[step]));
          $('algReveal').textContent = revealed[step] ? '收起字母式子' : '看字母式子';
        };
      }
    }

    function range(id, label, value, min, max, stepSize = 1) {
      return `<label for="${id}">${label}：<output id="${id}Value">${value}</output><input id="${id}" type="range" min="${min}" max="${max}" step="${stepSize}" value="${value}"></label>`;
    }
    function bindRange(id, change) {
      $(id).oninput = () => {
        touched();
        change(Number($(id).value));
      };
    }
    function setRange(id, n) {
      $(id).value = n;
      $(id + 'Value').textContent = n;
    }
    function rule(formula, text) {
      $('algRule').innerHTML = `<p class="alg-formula">${formula}</p><p>${text}</p>`;
    }

    function machine() {
      shell(
        '数的机器',
        '把一个数送进去。换几个输入，找找机器始终在做什么。',
        `<div class="alg-controls">${range('algInput', '输入的数', s.a, 1, 20)}<label>机器规则<select id="algMachineRule">${Object.entries(
          C.rules
        )
          .map(([key, r]) => `<option value="${key}" ${key === s.rule ? 'selected' : ''}>${r.name}</option>`)
          .join('')}</select></label><button id="algSend" class="primary" type="button">送入机器</button></div>`,
        `<div id="algFlow" class="alg-flow"></div><p id="algMachineStatus" class="alg-result" role="status"></p>`
      );
      function draw() {
        const m = C.machine(s.a, s.rule);
        setRange('algInput', s.a);
        $('algFlow').innerHTML = m.values
          .map(
            (v, i) =>
              `${i ? `<span aria-hidden="true">→</span><span class="alg-machine">${m.operations[i - 1]}</span><span aria-hidden="true">→</span>` : ''}<span class="alg-flow-number ${i === s.machineStep ? 'alg-lit' : ''}">${i <= s.machineStep ? v : '？'}</span>`
          )
          .join('');
        const done = s.machineStep === m.values.length - 1;
        $('algMachineStatus').textContent =
          s.machineStep === 0
            ? '准备好了：你猜输出会是多少？'
            : `走了 ${s.machineStep} 步：现在得到 ${m.values[s.machineStep]}。${done ? '换个输入再试。' : ''}`;
        $('algSend').textContent = done ? '再走一遍' : s.machineStep === 0 ? '送入机器' : '继续下一步';
        rule(
          `输入 a → 输出 ${m.formula}`,
          `a 可以代表不同的输入。${
            s.rule === 'add'
              ? '输入变了，输出始终比输入多10。'
              : s.rule === 'multiply'
                ? '4a 就是4×a，表示输入的4倍。'
                : '10a − 5 表示先把输入乘10，再减5；顺序不能交换。'
          } 这里是在表达规则，不必找一个唯一的 a。`
        );
      }
      bindRange('algInput', n => {
        s.a = n;
        s.machineStep = 0;
        draw();
      });
      $('algMachineRule').onchange = () => {
        touched();
        s.rule = $('algMachineRule').value;
        s.machineStep = 0;
        draw();
      };
      $('algSend').onclick = () => {
        touched();
        const last = C.machine(s.a, s.rule).values.length - 1;
        s.machineStep = s.machineStep === last ? 0 : s.machineStep + 1;
        draw();
      };
      redraw = draw;
      draw();
    }

    function bars() {
      shell(
        '长条表示关系',
        '小锐的漫画卡变多或变少时，小谨的卡怎样跟着变？比较两条长条。',
        `<div class="alg-controls">${range('algBase', '小锐的卡 / 张', s.x, 5, 20)}<label>两人的关系<select id="algBarMode"><option value="more">小谨比小锐多5张</option><option value="less">小谨比小锐少5张</option><option value="double">小谨是小锐的2倍</option></select></label></div>`,
        `<div id="algBars"></div><svg id="algBarDrag" class="alg-drag-surface" height="64" role="img" aria-label="拖动蓝点改变小锐的卡片数量，也可用上面的滑块"></svg><p id="algBarStatus" class="alg-result" role="status"></p>`
      );
      $('algBarMode').value = s.barMode;
      function draw() {
        const m = C.bars(s.x, s.barMode);
        setRange('algBase', s.x);
        const segment = (n, cls = '') =>
          `<span class="alg-bar ${cls}" style="width:${(n / 40) * 100}%" aria-hidden="true"></span>`;
        $('algBars').innerHTML = `<div class="alg-bar-row"><p>小锐：${s.x} 张</p><div class="alg-track">${segment(s.x)}</div></div><div class="alg-bar-row"><p>小谨：${m.result} 张</p><div class="alg-track">${
          s.barMode === 'more'
            ? segment(s.x) + segment(5, 'alg-extra')
            : s.barMode === 'less'
              ? segment(s.x - 5) + segment(5, 'alg-removed')
              : segment(s.x) + segment(s.x, 'alg-extra')
        }</div></div>`;
        const svg = $('algBarDrag');
        const w = svg.clientWidth;
        const u = (w - 40) / 15;
        const x = 20 + (s.x - 5) * u;
        svg.innerHTML = `<line x1="20" y1="27" x2="${w - 20}" y2="27" stroke="#cbd7ce" stroke-width="2"/><circle data-drag="bar" cx="${x}" cy="27" r="13" fill="#116f92" stroke="white" stroke-width="3"/><text x="20" y="59">5张</text><text x="${w - 20}" y="59" text-anchor="end">20张</text>`;
        $('algBarStatus').textContent =
          s.barMode === 'more'
            ? '黄色一段始终是多出的5张。'
            : s.barMode === 'less'
              ? '斜线部分是拿走的5张；只数留下的实色部分。'
              : '第二条由两段一样长的长条组成。';
        rule(
          `小锐 x 张 → 小谨 ${m.formula} 张`,
          `x 变，${s.barMode === 'double' ? '“2倍”的关系' : '“相差5张”的关系'}不变。${
            s.barMode === 'less' ? '这里 x 至少是5，才够拿走5张。' : '黄色部分的含义跟着所选关系一起显示。'
          } 先看谁多、谁少，再决定用加法、减法还是乘法。`
        );
      }
      bindRange('algBase', n => {
        s.x = n;
        draw();
      });
      $('algBarMode').onchange = () => {
        touched();
        s.barMode = $('algBarMode').value;
        draw();
      };
      bindDrag($('algBarDrag'), 'bar', (x, y, svg) => {
        s.x = Math.max(5, Math.min(20, Math.round(5 + (x - 20) / ((svg.clientWidth - 40) / 15))));
        draw();
      });
      redraw = draw;
      draw();
    }

    function sticks() {
      shell(
        '小棒找规律',
        '每个四边形单独摆，不共用边。增加一个图形，会增加几根小棒？',
        `<div class="alg-controls"><button id="algRemove" type="button">减少一个</button><button id="algAdd" class="primary" type="button">增加一个</button>${range('algCount', '独立四边形 / 个', s.sticks, 1, 12)}</div>`,
        `<div id="algSticks" class="alg-stick-grid"></div><p id="algStickStatus" class="alg-result" role="status"></p>`,
        `<table class="alg-table"><caption>点表里的个数，也可以改变图形</caption><thead><tr><th scope="col">四边形 / 个</th><th scope="col">小棒 / 根</th></tr></thead><tbody id="algStickTable"></tbody></table><p class="alg-micro">注意：如果把图形连起来共用边，就要重新数，不能直接套这里的规律。</p>`
      );
      function draw() {
        const m = C.sticks(s.sticks);
        setRange('algCount', s.sticks);
        $('algAdd').disabled = s.sticks === 12;
        $('algRemove').disabled = s.sticks === 1;
        $('algSticks').innerHTML = m.groups
          .map(
            (_, i) =>
              `<button type="button" data-stick="${i + 1}" aria-pressed="${s.selectedStick === i + 1}" aria-label="第${i + 1}个四边形，4根小棒"><svg viewBox="0 0 60 60" aria-hidden="true"><line x1="9" y1="9" x2="51" y2="9"/><line x1="51" y1="9" x2="51" y2="51"/><line x1="51" y1="51" x2="9" y2="51"/><line x1="9" y1="51" x2="9" y2="9"/></svg><span>第${i + 1}个</span></button>`
          )
          .join('');
        $('algStickStatus').textContent = `${m.count} 个四边形，共 ${m.total} 根小棒。${s.selectedStick ? '点亮的这个有4根。' : ''}`;
        const counts = [...new Set([1, 2, 3, s.sticks])].sort((a, b) => a - b);
        $('algStickTable').innerHTML = counts
          .map(n => `<tr aria-current="${n === s.sticks}"><td><button type="button" data-count="${n}">${n}</button></td><td>${4 * n}</td></tr>`)
          .join('');
        rule(
          'x 个独立四边形 → 4x 根小棒',
          '每个4根，x个就是x组4根。4x = 4 × x，不能把4x当成“四十几”。这里 x 是个数，取正整数。'
        );
      }
      function count(n) {
        touched();
        s.sticks = n;
        s.selectedStick = 0;
        draw();
      }
      bindRange('algCount', count);
      $('algAdd').onclick = () => count(Math.min(12, s.sticks + 1));
      $('algRemove').onclick = () => count(Math.max(1, s.sticks - 1));
      $('algSticks').onclick = e => {
        const b = e.target.closest('[data-stick]');
        if (!b) return;
        touched();
        s.selectedStick = Number(b.dataset.stick);
        draw();
      };
      $('algStickTable').onclick = e => {
        const b = e.target.closest('[data-count]');
        if (b) count(Number(b.dataset.count));
      };
      redraw = draw;
      draw();
    }

    function shape() {
      shell(
        '周长和面积',
        '拖动正方形的蓝点改变边长。描一圈是在量长度，铺满内部是在量面积。',
        `<div class="alg-controls">${range('algSide', '正方形边长 / 厘米', s.side, 1, 8)}</div><div id="algShapeTabs" class="alg-tabs" aria-label="选择观察方式">${[
          ['perimeter', '沿边量周长'],
          ['area', '方格铺面积'],
          ['compare', '比较 2a 和 a²']
        ]
          .map(([v, t]) => `<button type="button" data-mode="${v}">${t}</button>`)
          .join('')}</div>`,
        `<div id="algShapeMain"><svg id="algSquare" class="alg-drag-surface" role="img" aria-label="正方形边长拖动图"></svg></div><div id="algCompare" class="alg-comparison" hidden></div><div class="alg-controls"><button id="algShapeAction" class="primary" type="button"></button><button id="algShapeFill" type="button">一次铺满</button></div><p id="algShapeStatus" class="alg-result" role="status"></p>`
      );
      function grid(cols, rows, cell) {
        return `<div class="alg-tiles" style="--cell:${cell}px;grid-template-columns:repeat(${cols},${cell}px)" aria-hidden="true">${'<span></span>'.repeat(cols * rows)}</div>`;
      }
      function draw() {
        const m = C.square(s.side);
        setRange('algSide', s.side);
        host.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === s.shapeMode)));
        const comparing = s.shapeMode === 'compare';
        $('algShapeMain').hidden = comparing;
        $('algCompare').hidden = !comparing;
        $('algShapeAction').hidden = comparing;
        $('algShapeFill').hidden = s.shapeMode !== 'area';
        if (comparing) {
          const cell = Math.min(23, Math.floor(($('algCompare').clientWidth - 20) / 8) - 2);
          $('algCompare').innerHTML = `<div><p>2排，每排${m.side}格</p>${grid(m.side, 2, Math.max(12, cell))}<p>2 × ${m.side} = ${m.double} 格</p></div><div><p>${m.side}排，每排${m.side}格</p>${grid(m.side, m.side, Math.max(12, cell))}<p>${m.side} × ${m.side} = ${m.area} 格</p></div>`;
          $('algShapeStatus').textContent =
            m.side === 2 ? '边长为2时，结果碰巧相同；换个数再比较。' : '2个数相加，与2个数相乘，摆法和结果都不同。';
          rule(
            '2a = a ＋ a；a² = a × a',
            '2a 是2个 a 相加，a²是2个 a 相乘。a=2时两式的值恰好相等，不能据此认为它们永远相同。此处用整数格子观察；字母在其他题目里也可以表示小数。'
          );
          return;
        }
        const svg = $('algSquare');
        const w = svg.clientWidth;
        const u = Math.min(32, (w - 83) / 8);
        const z = m.side * u;
        const x = 16;
        const y = 35;
        const area = s.shapeMode === 'area';
        svg.setAttribute('height', String(Math.max(130, z + 85)));
        const edges = [
          [x, y, x + z, y],
          [x + z, y, x + z, y + z],
          [x + z, y + z, x, y + z],
          [x, y + z, x, y]
        ];
        let cells = '';
        if (area) {
          for (let row = 0; row < m.side; row++) {
            for (let col = 0; col < m.side; col++) {
              cells += `<rect x="${x + col * u}" y="${y + row * u}" width="${u}" height="${u}" fill="${row < s.rows ? '#cbe4ee' : '#fff'}" stroke="#cbd7ce"/>`;
            }
          }
        }
        svg.innerHTML = `<rect x="${x}" y="${y}" width="${z}" height="${z}" fill="#e8f3f8"/>${cells}${edges
          .map(
            (p, i) =>
              `<line x1="${p[0]}" y1="${p[1]}" x2="${p[2]}" y2="${p[3]}" stroke="${!area && i < s.edges ? '#bb7b15' : '#116f92'}" stroke-width="${!area && i < s.edges ? 6 : 2}"/>`
          )
          .join('')}<text x="${x}" y="20">边长 ${m.side} 厘米</text><text x="${x + z + 12}" y="${y + z / 2}" dominant-baseline="middle">${m.side}厘米</text><circle data-drag="square" cx="${x + z}" cy="${y + z}" r="12" fill="#116f92" stroke="white" stroke-width="3"/><text x="${x}" y="${y + z + 35}">蓝点可拖动 ↗</text>`;
        $('algShapeAction').textContent = area
          ? s.rows === m.side
            ? '重新铺方格'
            : '铺一排'
          : s.edges === 4
            ? '重新描边'
            : '沿边走一步';
        $('algShapeStatus').textContent = area
          ? `已铺 ${s.rows} 排 × 每排 ${m.side} 格 = ${s.rows * m.side} 平方厘米${s.rows === m.side ? '，铺满了。' : '。'}`
          : `已走 ${s.edges} 条边：${s.edges === 0 ? '从起点开始' : Array(s.edges).fill(m.side).join(' ＋ ') + ' = ' + s.edges * m.side + ' 厘米'}${s.edges === 4 ? '，回到起点。' : ''}`;
        rule(
          area ? 'S = a × a = a²' : 'C = a ＋ a ＋ a ＋ a = 4a',
          area
            ? `每个小格是1平方厘米，每排${m.side}格，共${m.side}排，所以面积是${m.area}平方厘米。a²读作“a的平方”。`
            : `四条边一样长，周长是${m.perimeter}厘米。周长量的是一圈的长度，单位是厘米，不能写成平方厘米。`
        );
      }
      bindRange('algSide', n => {
        s.side = n;
        s.edges = 0;
        s.rows = 0;
        draw();
      });
      $('algShapeTabs').onclick = e => {
        const b = e.target.closest('[data-mode]');
        if (!b) return;
        touched();
        s.shapeMode = b.dataset.mode;
        draw();
      };
      $('algShapeAction').onclick = () => {
        touched();
        if (s.shapeMode === 'area') s.rows = s.rows === s.side ? 0 : s.rows + 1;
        else s.edges = s.edges === 4 ? 0 : s.edges + 1;
        draw();
      };
      $('algShapeFill').onclick = () => {
        touched();
        s.rows = s.side;
        draw();
      };
      bindDrag($('algSquare'), 'square', (px, py, svg) => {
        const u = Math.min(32, (svg.clientWidth - 83) / 8);
        const n = Math.max(1, Math.min(8, Math.round(Math.max(px - 16, py - 35) / u)));
        if (n !== s.side) {
          s.side = n;
          s.rows = 0;
          s.edges = 0;
          draw();
        }
      });
      redraw = draw;
      draw();
    }

    function substitution() {
      shell(
        '代入求值',
        '给字母一张数字牌。同一个式子里的所有 a，都必须换成同一个数。',
        `<div class="alg-value-row">${range('algValueA', 'a 的数字牌', s.va, 1, 10, 0.5)}${range('algValueB', 'b 的数字牌', s.vb, 1, 10, 0.5)}</div><div class="alg-controls"><label>观察哪个式子<select id="algExpression">${C.substitution(
          s.va,
          s.vb
        )
          .map((e, i) => `<option value="${i}" ${s.expression === i ? 'selected' : ''}>${e.formula}</option>`)
          .join('')}</select></label><button id="algSubstitute" class="primary" type="button">把字母换成数</button></div>`,
        `<div id="algTokens" class="alg-tokens"></div><p id="algSubStatus" class="alg-result" role="status"></p>`
      );
      function draw() {
        setRange('algValueA', s.va);
        setRange('algValueB', s.vb);
        const e = C.substitution(s.va, s.vb)[s.expression];
        const expanded = ['a ＋ a', '2 × a', 'a × a', '3 × a ＋ b', '( a ＋ b ) × 2'][s.expression];
        $('algTokens').innerHTML =
          expanded
            .split(' ')
            .map(t =>
              t === 'a' || t === 'b'
                ? `<span class="alg-token ${t === 'b' ? 'alg-token-b' : ''}" aria-label="${t}${s.subStep ? '换成' + (t === 'a' ? s.va : s.vb) : ''}">${s.subStep ? (t === 'a' ? s.va : s.vb) : t}</span>`
                : `<span>${t}</span>`
            )
            .join('') + (s.subStep === 2 ? `<span>= ${e.answer}</span>` : '');
        $('algSubStatus').textContent =
          s.subStep === 0
            ? '先猜一猜：式子中的每个字母要换成什么？'
            : s.subStep === 1
              ? e.why
              : `${e.replacement} = ${e.answer}。${e.why}`;
        $('algSubstitute').textContent = ['把字母换成数', '按顺序计算', '再看字母式子'][s.subStep];
        rule(
          `${e.formula} → ${e.replacement} → ${e.answer}`,
          '先说清字母代表什么，再代入，最后按运算顺序计算。a 和 b 可以碰巧相等；同一个 a 不能在同一次计算中一会儿是3，一会儿是4。数字牌每次变化后，都要重新代入。'
        );
      }
      bindRange('algValueA', n => {
        s.va = n;
        s.subStep = 0;
        draw();
      });
      bindRange('algValueB', n => {
        s.vb = n;
        s.subStep = 0;
        draw();
      });
      $('algExpression').onchange = () => {
        touched();
        s.expression = Number($('algExpression').value);
        s.subStep = 0;
        draw();
      };
      $('algSubstitute').onclick = () => {
        touched();
        s.subStep = (s.subStep + 1) % 3;
        draw();
      };
      redraw = draw;
      draw();
    }

    // 第 6 步：5 道小挑战，答错自动通过 onAttempt 写入数学错题本
    function challenge() {
      shell(
        '小挑战 · 检验一下',
        '结合前面五步的观察，独立选出正确答案。答错的题会自动放进“数学错题”，方便之后复习。',
        `<div class="alg-quiz-bar"><strong id="algQuizScore" role="status"></strong><button type="button" id="algQuizReset">重新做这 5 题</button></div>`,
        `<div id="algQuizList" class="alg-quiz-list"></div>`,
        '',
        false
      );
      function draw() {
        const answered = Object.keys(s.quizAnswers).length;
        const right = Object.values(s.quizAnswers).filter(x => x.correct).length;
        $('algQuizScore').textContent =
          answered === C.challenges.length
            ? `全部完成：答对 ${right} / ${C.challenges.length} 题${right === C.challenges.length ? '，完全掌握了！' : '，错题已放进数学错题本。'}`
            : `已完成 ${answered} / ${C.challenges.length} 题 · 当前答对 ${right} 题`;

        $('algQuizList').replaceChildren();
        C.challenges.forEach((q, idx) => {
          const card = document.createElement('article');
          card.className = 'alg-quiz-card';
          const title = document.createElement('h4');
          title.textContent = `第 ${idx + 1} 题 · ${q.prompt}`;
          const row = document.createElement('div');
          row.className = 'choice-list';
          const prev = s.quizAnswers[idx];

          for (const choice of q.choices) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.textContent = choice;
            if (prev) {
              btn.disabled = true;
              if (prev.choice === choice) btn.classList.add('selected');
            }
            btn.onclick = () => {
              if (s.quizAnswers[idx]) return;
              const res = C.checkChallenge(idx, choice);
              s.quizAnswers[idx] = { choice, ...res };
              if (typeof options.onAttempt === 'function') {
                options.onAttempt(res.item, choice, res.correct);
              }
              draw();
            };
            row.append(btn);
          }

          card.append(title, row);
          if (prev) {
            const fb = document.createElement('div');
            fb.className = 'feedback' + (prev.correct ? '' : ' wrong');
            fb.innerHTML = `<strong>${prev.correct ? '答对了！' : `正确答案是 ${prev.expected}，已加入数学错题。`}</strong><p>${prev.explanation}</p>`;
            card.append(fb);
          }
          $('algQuizList').append(card);
        });
      }
      $('algQuizReset').onclick = () => {
        s.quizAnswers = {};
        draw();
      };
      redraw = draw;
      draw();
    }

    function bindDrag(svg, type, change) {
      svg.onpointerdown = e => {
        if (!e.target.closest(`[data-drag="${type}"]`)) return;
        e.preventDefault();
        touched();
        drag = { svg, change, id: e.pointerId };
        svg.setPointerCapture(e.pointerId);
      };
      svg.onpointermove = e => {
        if (!drag || drag.svg !== svg || drag.id !== e.pointerId) return;
        const r = svg.getBoundingClientRect();
        change(e.clientX - r.left, e.clientY - r.top, svg);
      };
      svg.onpointerup = svg.onpointercancel = () => {
        drag = null;
      };
    }

    function select(i, focus) {
      if (disposed) return;
      drag = null;
      step = i;
      host.querySelectorAll('[data-step]').forEach(b => {
        if (Number(b.dataset.step) === step) b.setAttribute('aria-current', 'step');
        else b.removeAttribute('aria-current');
      });
      const lastStep = names.length - 1;
      $('algPrev').disabled = step === 0;
      $('algNext').disabled = step === lastStep;
      $('algNext').textContent = step === lastStep ? '已到最后一步' : '下一步 →';
      [machine, bars, sticks, shape, substitution, challenge][step]();
      if (focus) $('algHeading').focus({ preventScroll: true });
    }

    host.querySelectorAll('[data-step]').forEach(b => {
      b.onclick = () => select(Number(b.dataset.step), true);
    });
    $('algPrev').onclick = () => select(Math.max(0, step - 1), true);
    $('algNext').onclick = () => select(Math.min(names.length - 1, step + 1), true);

    if ('ResizeObserver' in window) {
      let lastWidth = host.getBoundingClientRect().width;
      observer = new ResizeObserver(() => {
        const width = host.getBoundingClientRect().width;
        if (!disposed && width !== lastWidth) {
          lastWidth = width;
          redraw();
        }
      });
      observer.observe(host);
    }

    select(0, false);
    return () => {
      disposed = true;
      drag = null;
      observer?.disconnect();
      host.classList.remove('algebra-workspace');
    };
  }

  window.AlgebraUI = { mount };
})();
