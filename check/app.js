/* 서울스코프 금지어 점검 — UI */
(function () {
  var S = window.SS;

  var state = {
    cat: 'food',
    hfs: false,
    text: '',
    result: null,
    filter: 'all',
    checks: {}
  };

  var $ = function (id) { return document.getElementById(id); };
  var input = $('copyInput');
  var resultBody = $('resultBody');
  var emptyState = $('emptyState');
  var resultTools = $('resultTools');
  var toastEl = $('toast');
  var toastTimer;

  var CHECKLIST = [
    { key: 'ai1', label: 'AI로 만든 가상 인물이 제품을 추천·보증하는 장면이 없습니다.', auto: ['a-ai-persona', 'a-ai-avatar', 'a-endorse', 'a-ai-voice'] },
    { key: 'ai2', label: '가상 인물을 쓴다면 광고 안에 “AI 생성 이미지·가상 인물”임을 표시했습니다.', auto: ['a-ai-persona', 'a-ai-avatar', 'a-ai-voice'] },
    { key: 'ai3', label: '등장인물이 의사·약사·교수로 보이지 않습니다(가운·청진기·진료실 배경 포함).', auto: ['a-labcoat', 'a-prof-title'] },
    { key: 'ai4', label: '실존 인물의 이름·얼굴·소속을 허락 없이 쓰지 않았습니다.', auto: ['a-real-person'] },
    { key: 'ai5', label: '“의사 추천·약사 추천·병원에서 사용” 문구에 서면 동의와 근거가 있습니다.', auto: ['a-expert-recommend', 'a-hospital', 'c-expert-generic', 'd-clinic-use'] },
    { key: 'ai6', label: 'AI가 진단·처방·치료하는 것처럼 보이는 표현이 없습니다.', auto: ['a-ai-doctor'] },
    { key: 'rev', label: '후기·체험기는 실제 구매자 것이고, 대가를 준 사실을 밝혔습니다.', auto: ['c-review', 'f-testimonial', 'd-testimonial'] },
    { key: 'before', label: '사용 전후 사진은 같은 조건에서 실제 촬영했고 보정·합성하지 않았습니다.', auto: ['c-beforeafter', 'd-beforeafter'] },
    { key: 'type', label: '제품 유형(일반식품·건강기능식품·화장품·의료기기)이 페이지에서 드러납니다.', auto: ['f-hfs-name', 'f-supplement'] },
    { key: 'proof', label: '인체적용시험·기능성 심사·허가증 등 근거 자료를 요청받으면 제시할 수 있습니다.', auto: ['c-clinical', 'b-test', 'd-clinical'] }
  ];

  var SAMPLES = {
    food: [
      '[2026 신제품] 장이 편해지는 하루 유산균 30포',
      '',
      '“먹어보니 2주 만에 4kg 빠졌어요” 실제 구매자 후기',
      '대한민국 1위 유산균 전문가가 직접 추천합니다.',
      '장내 유익균을 늘려 변비와 과민성 대장을 개선하고, 면역력까지 강화해 드립니다.',
      '식약처 인증 기능성 원료 사용. 항염·항암 효과가 있는 특허 원료 100% 함유.',
      '운동 없이 먹으면서 빼는 다이어트 보조제, 부작용 없이 안전합니다.',
      '코막힘과 비염에도 좋아 환절기마다 찾는 제품.',
      '단 3일 만에 효과를 보장합니다. 주문 폭주로 곧 품절됩니다.',
      '1일 3회 복용, 투여 용량 안내 / 국산 원료 100%'
    ].join('\n'),
    beauty: [
      '[리뉴얼] 시카 리페어 크림 50ml',
      '',
      '피부과 원장이 강력 추천하는 재생 크림.',
      '피부 재생을 촉진하고 아토피·여드름을 치료합니다.',
      '코막힘 완화와 두통 완화에도 도움을 준다는 사용 후기.',
      '100% 천연 성분, 무자극, 0% 자극 테스트 완료.',
      '미백·주름개선 기능성 화장품(심사 미진행).',
      '사용 전후 사진으로 확인하세요. 3일 만에 피부가 달라집니다.',
      '보톡스 대체 홈케어, 시술 없이 리프팅 효과.'
    ].join('\n'),
    ai: [
      'AI 가상 전문가 광고 스크립트 (30초)',
      '',
      '“저는 15년 경력의 피부과 전문의입니다. 이 크림은 임상적으로 입증된 성분으로',
      '여드름과 아토피를 치료합니다. 제가 직접 진료실에서 사용하고 있습니다.”',
      '',
      '- AI 생성 이미지로 만든 가상 인물(가운 착용, 진료실 배경)',
      '- AI 진단으로 고객 피부를 분석해 맞춤 처방',
      '- 약사 추천 문구 삽입, 병원에서 사용 중이라고 표기',
      '- 고객 후기 3건은 AI로 생성',
      '- 식약처 인증 원료 100% 함유, 최고급 프리미엄 라인'
    ].join('\n')
  };

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-on'); }, 1800);
  }

  function copyText(text, okMsg) {
    var done = function () { toast(okMsg || '복사했습니다'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text, done); });
    } else fallbackCopy(text, done);
  }
  function fallbackCopy(text, done) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed'; ta.style.left = '-9999px';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { toast('복사할 수 없습니다'); }
    document.body.removeChild(ta);
  }

  function countRules(cat, hfs) {
    return S.rules.filter(function (r) {
      if (r.cat !== 'all' && r.cat !== 'ai' && r.cat !== cat && cat !== 'all') return false;
      if (r.cat === 'food' && hfs && r.skipHFS) return false;
      return true;
    }).length;
  }

  /* ── 검사 실행 ─────────────────────────────────── */
  var timer;
  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(run, 220);
  }

  function run() {
    var text = input.value;
    state.text = text;
    $('charCount').textContent = text.length.toLocaleString('ko-KR') + '자';
    if (!text.trim()) {
      state.result = null;
      emptyState.hidden = false;
      resultBody.hidden = true;
      resultTools.hidden = true;
      $('statRules').textContent = countRules(state.cat, state.hfs).toLocaleString('ko-KR');
      return;
    }
    state.result = S.analyze(text, state.cat, { hfs: state.cat === 'food' && state.hfs });
    state.filter = 'all';
    emptyState.hidden = true;
    resultBody.hidden = false;
    resultTools.hidden = false;
    render();
  }

  /* ── 렌더 ──────────────────────────────────────── */
  function render() {
    var r = state.result;
    if (!r) return;
    var catLabel = S.CATS[state.cat].label + (state.cat === 'food' ? (state.hfs ? ' · 건강기능식품' : ' · 일반식품') : '');

    var msg, sub;
    if (r.verdict === 'risk') {
      msg = '금지·위험 표현 ' + r.risk + '건이 발견됐습니다.';
      sub = '노출 전에 수정이 필요합니다. 아래 대체 문구로 바꾸면 위험을 줄일 수 있습니다.';
    } else if (r.verdict === 'warn') {
      msg = '주의 표현 ' + r.warn + '건이 발견됐습니다.';
      sub = '그대로 올려도 되지만 근거를 표기하거나 표현을 낮추면 안전합니다.';
    } else {
      msg = '걸리는 표현이 없습니다.';
      sub = '규칙에 없는 표현도 광고 전체 인상에 따라 문제가 될 수 있으니 문맥을 함께 확인하세요.';
    }

    var groupsHtml = '';
    var gkeys = Object.keys(r.groups).sort(function (a, b) { return r.groups[b] - r.groups[a]; });
    if (gkeys.length) {
      groupsHtml = '<div class="group-row">' + gkeys.map(function (k) {
        return '<span class="group-pill">' + esc(S.GROUPS[k] || '기타') + '<b>' + r.groups[k] + '</b></span>';
      }).join('') + '</div>';
    }

    var html = '' +
      '<div class="verdict verdict-' + r.verdict + '">' +
        '<div class="v-top"><span class="v-label">진단 결과</span>' +
          '<span class="v-badge">' + (r.verdict === 'risk' ? '위험' : r.verdict === 'warn' ? '주의' : '양호') + '</span></div>' +
        '<p class="v-msg">' + esc(msg) + '<small>' + esc(sub) + '</small></p>' +
        '<div class="v-counts">' +
          '<div class="c-risk"><b>' + r.risk + '</b><span>위험</span></div>' +
          '<div class="c-warn"><b>' + r.warn + '</b><span>주의</span></div>' +
          '<div class="c-ok"><b>' + r.checked.toLocaleString('ko-KR') + '</b><span>검사 항목</span></div>' +
          '<div class="c-ok"><b>' + r.marks.length + '</b><span>본문 표시</span></div>' +
        '</div>' + groupsHtml +
      '</div>';

    if (r.marks.length) {
      html += '<div class="block">' +
        '<div class="block-head"><h3>본문에서 짚은 위치</h3>' +
          '<div class="legend"><span><i class="l-risk"></i>위험</span><span><i class="l-warn"></i>주의</span></div></div>' +
        '<div class="marked" id="markedBox">' + renderMarked(state.text, r.marks) + '</div>' +
      '</div>';
    }

    html += '<div class="block">' +
      '<div class="block-head"><h3>걸린 표현 ' + r.findings.length + '곳</h3>' +
        '<div class="filter-row">' +
          '<button type="button" class="filter' + (state.filter === 'all' ? ' is-on' : '') + '" data-filter="all">전체 ' + r.findings.length + '</button>' +
          '<button type="button" class="filter' + (state.filter === 'risk' ? ' is-on' : '') + '" data-filter="risk">위험 ' + r.risk + '</button>' +
          '<button type="button" class="filter' + (state.filter === 'warn' ? ' is-on' : '') + '" data-filter="warn">주의 ' + r.warn + '</button>' +
        '</div></div>' +
      '<div class="findings">' + renderFindings() + '</div>' +
    '</div>';

    html += renderChecklist();

    html += '<div class="cta">' +
      '<h3>위험 문구 수정과 전체 리뉴얼이 필요하다면</h3>' +
      '<p>진단 결과를 바탕으로 상세페이지 문구와 순서를 다시 짭니다. 기본 5,000원부터, 12월 한 달 리뷰 3건 한정.</p>' +
      '<div class="cta-btns">' +
        '<a class="cta-btn cta-btn-primary" href="https://kmong.com/gig/898294" target="_blank" rel="noopener">크몽에서 진단·제작 의뢰</a>' +
        '<a class="cta-btn" href="../renewal/">리뉴얼 전/후 사례 보기</a>' +
      '</div>' +
      '<p class="cta-note">법령·의약품·화장품·식품 표시광고 기준 위험 문구 사전 점검과 대체 카피 제안까지 포함합니다. 법률 자문이나 심의 통과를 보장하지는 않습니다.</p>' +
    '</div>';

    resultBody.innerHTML = html;
  }

  function renderMarked(text, marks) {
    var out = '', pos = 0;
    for (var i = 0; i < marks.length; i++) {
      var m = marks[i];
      out += esc(text.slice(pos, m.start));
      out += '<mark class="hl-' + m.sev + '" data-fid="' + m.fids.join(' ') + '">' +
             esc(text.slice(m.start, m.end)) + '</mark>';
      pos = m.end;
    }
    out += esc(text.slice(pos));
    return out;
  }

  function renderFindings() {
    var r = state.result;
    var list = r.findings.filter(function (f) {
      return state.filter === 'all' || f.sev === state.filter;
    });
    if (!list.length) {
      return '<p style="padding:18px 0;font-size:12.5px;color:var(--muted)">해당 등급의 표현이 없습니다.</p>';
    }
    return list.map(function (f, i) {
      var quote = f.quote.length > 110 ? f.quote.slice(0, 110) + '…' : f.quote;
      var more = f.quoteCount > 1 ? '<span class="more">외 ' + (f.quoteCount - 1) + '곳</span>' : '';
      return '<article class="finding" id="card-' + f.id + '" data-fid="' + f.id + '">' +
        '<span class="f-sev sev-' + f.sev + '">' + (f.sev === 'risk' ? '위험' : '주의') + '</span>' +
        '<div class="f-main">' +
          '<h4 class="f-title">' + esc(f.rule.t) + '</h4>' +
          '<div class="f-meta"><span class="f-law">' + esc(f.rule.law || '') + '</span>' +
            '<button type="button" class="f-loc" data-goto="' + f.id + '">본문 보기</button></div>' +
          '<p class="f-quote"><q>' + esc(quote) + '</q>' + more + '</p>' +
          '<p class="f-why">' + esc(f.rule.why) + '</p>' +
          '<div class="f-alt"><b>대체 표현</b>' + esc(f.rule.alt) +
            '<button type="button" class="f-alt-copy" data-copy="' + f.id + '">복사</button></div>' +
        '</div>' +
        '<button type="button" class="f-copy" title="이 항목 복사" aria-label="이 항목 복사" data-copy="' + f.id + '">' +
          '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="7" y="7" width="9" height="9" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M13 4.5H4.5V13" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>' +
        '</button>' +
      '</article>';
    }).join('');
  }

  function renderChecklist() {
    var flagged = {};
    state.result.findings.forEach(function (f) {
      CHECKLIST.forEach(function (c) {
        if (c.auto.indexOf(f.rule.id) !== -1) flagged[c.key] = true;
      });
    });
    var done = 0;
    var items = CHECKLIST.map(function (c) {
      var on = !!state.checks[c.key];
      if (on) done++;
      return '<div class="check-item' + (flagged[c.key] && !on ? ' has-flag' : '') + '">' +
        '<input type="checkbox" id="chk-' + c.key + '" data-check="' + c.key + '"' + (on ? ' checked' : '') + '>' +
        '<label for="chk-' + c.key + '">' + esc(c.label) +
          (flagged[c.key] ? '<span class="auto">본문에서 발견</span>' : '') + '</label>' +
      '</div>';
    }).join('');
    return '<div class="block">' +
      '<div class="check-head"><h3>AI·전문가 표기 체크리스트</h3><span>' + done + ' / ' + CHECKLIST.length + ' 확인</span></div>' +
      '<div class="checklist" id="checklist">' + items + '</div>' +
    '</div>';
  }

  /* ── 결과 이벤트 ───────────────────────────────── */
  function bindResultEvents() {
    var box = resultBody;
    box.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-goto],[data-copy],[data-filter],.marked mark,[data-check]') : null;
      if (!t) return;

      if (t.matches('.marked mark')) {
        var fid = t.getAttribute('data-fid').split(' ')[0];
        var card = document.getElementById('card-' + fid);
        if (card) {
          card.scrollIntoView({ behavior: 'smooth', block: 'center' });
          card.classList.add('is-flash');
          setTimeout(function () { card.classList.remove('is-flash'); }, 1400);
        }
        return;
      }
      if (t.hasAttribute('data-goto')) {
        var id = t.getAttribute('data-goto');
        var marks = box.querySelectorAll('.marked mark[data-fid]');
        var target = null;
        for (var i = 0; i < marks.length; i++) {
          if (marks[i].getAttribute('data-fid').split(' ').indexOf(id) !== -1) { target = marks[i]; break; }
        }
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'center' });
          target.classList.add('is-flash');
          setTimeout(function () { target.classList.remove('is-flash'); }, 1400);
        }
        return;
      }
      if (t.hasAttribute('data-copy')) {
        var f = state.result.findings.filter(function (x) { return x.id === t.getAttribute('data-copy'); })[0];
        if (f) copyText(f.rule.alt, '대체 문구를 복사했습니다');
        return;
      }
      if (t.hasAttribute('data-filter')) {
        state.filter = t.getAttribute('data-filter');
        render();
      }
    });

    box.addEventListener('change', function (e) {
      var t = e.target;
      if (t && t.hasAttribute && t.hasAttribute('data-check')) {
        state.checks[t.getAttribute('data-check')] = t.checked;
        var done = CHECKLIST.filter(function (c) { return state.checks[c.key]; }).length;
        var counter = box.querySelector('.check-head span');
        if (counter) counter.textContent = done + ' / ' + CHECKLIST.length + ' 확인';
        var row = t.closest('.check-item');
        if (row && t.checked) row.classList.remove('has-flag');
      }
    });
  }

  /* ── 복사용 텍스트 ─────────────────────────────── */
  function buildReport() {
    var r = state.result;
    if (!r) return '';
    var catLabel = S.CATS[state.cat].label + (state.cat === 'food' ? (state.hfs ? ' · 건강기능식품' : ' · 일반식품') : '');
    var d = new Date();
    var date = d.getFullYear() + '.' + (d.getMonth() + 1) + '.' + d.getDate();
    var lines = [];
    lines.push('[서울스코프] 상세페이지 문구 점검 결과');
    lines.push('유형: ' + catLabel + ' | 점검일: ' + date);
    lines.push('결과: ' + (r.verdict === 'risk' ? '위험' : r.verdict === 'warn' ? '주의' : '양호') + ' (위험 ' + r.risk + ' · 주의 ' + r.warn + ')');
    lines.push('');
    r.findings.forEach(function (f, i) {
      lines.push((i + 1) + '. [' + (f.sev === 'risk' ? '위험' : '주의') + '] ' + f.rule.t);
      lines.push('   발견: "' + f.quote.replace(/\s+/g, ' ').slice(0, 80) + '"' + (f.quoteCount > 1 ? ' 외 ' + (f.quoteCount - 1) + '곳' : ''));
      lines.push('   → 대체: ' + f.rule.alt);
    });
    lines.push('');
    lines.push('※ 참고용 자가진단이며 법률 자문이나 공식 심의를 대체하지 않습니다.');
    lines.push('검사기: https://steadydh-cmd.github.io/seoulscope/check/');
    return lines.join('\n');
  }

  /* ── 검사 기준 카드 ────────────────────────────── */
  function renderCriteria() {
    var cats = [
      { cat: 'food', title: '식품·건강기능식품' },
      { cat: 'beauty', title: '화장품·뷰티' },
      { cat: 'device', title: '의료기기·생활용품' },
      { cat: 'ai', title: 'AI·전문가 연출', aiOnly: true }
    ];
    $('critGrid').innerHTML = cats.map(function (c) {
      var list = S.rules.filter(function (r) {
        if (c.aiOnly) return r.cat === 'ai';
        return r.cat === c.cat || r.cat === 'all';
      });
      var tally = {};
      list.forEach(function (r) { tally[r.g || 'claim'] = (tally[r.g || 'claim'] || 0) + 1; });
      var rows = Object.keys(tally).sort(function (a, b) { return tally[b] - tally[a]; }).slice(0, 4)
        .map(function (k) { return '<li><span>' + esc(S.GROUPS[k] || '기타') + '</span><b>' + tally[k] + '</b></li>'; }).join('');
      return '<div class="crit-card"><h3>' + c.title + '</h3>' +
        '<p class="n">' + list.length + '<small>개 규칙</small></p>' +
        '<ul>' + rows + '</ul></div>';
    }).join('');
  }

  /* ── 이벤트 바인딩 ─────────────────────────────── */
  function setCat(cat) {
    state.cat = cat;
    Array.prototype.forEach.call(document.querySelectorAll('#catChips .chip'), function (b) {
      var on = b.getAttribute('data-cat') === cat;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    $('hfsField').style.display = cat === 'food' ? '' : 'none';
    $('statRules').textContent = countRules(cat, state.hfs).toLocaleString('ko-KR');
    if (state.text.trim()) run();
  }
  function setHfs(v) {
    state.hfs = v;
    Array.prototype.forEach.call(document.querySelectorAll('#hfsChips .chip'), function (b) {
      var on = (b.getAttribute('data-hfs') === 'true') === v;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    if (state.text.trim()) run();
  }

  $('catChips').addEventListener('click', function (e) {
    var b = e.target.closest('.chip');
    if (b) setCat(b.getAttribute('data-cat'));
  });
  $('hfsChips').addEventListener('click', function (e) {
    var b = e.target.closest('.chip');
    if (b) setHfs(b.getAttribute('data-hfs') === 'true');
  });

  input.addEventListener('input', schedule);
  input.addEventListener('paste', schedule);

  $('clearBtn').addEventListener('click', function () {
    input.value = '';
    input.focus();
    run();
  });

  Array.prototype.forEach.call(document.querySelectorAll('.sample'), function (b) {
    b.addEventListener('click', function () {
      var key = b.getAttribute('data-sample');
      input.value = SAMPLES[key];
      if (key === 'food') setCat('food');
      else if (key === 'beauty') setCat('beauty');
      else setCat('beauty');
      run();
      input.focus();
      window.scrollTo({ top: document.querySelector('.tool').offsetTop - 70, behavior: 'smooth' });
    });
  });

  $('copyAllBtn').addEventListener('click', function () {
    copyText(buildReport(), '점검 결과를 복사했습니다');
  });
  $('printBtn').addEventListener('click', function () { window.print(); });

  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { run(); }
  });

  bindResultEvents();
  renderCriteria();

  /* 예시 링크: ?sample=food | beauty | ai */
  try {
    var sp = new URLSearchParams(location.search).get('sample');
    if (sp && SAMPLES[sp]) {
      input.value = SAMPLES[sp];
      setCat(sp === 'ai' ? 'beauty' : sp);
      run();
    }
  } catch (e) {}
  $('statRules').textContent = countRules(state.cat, state.hfs).toLocaleString('ko-KR');
})();
