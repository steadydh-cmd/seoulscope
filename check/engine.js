/* 서울스코프 금지어 점검 — 룰엔진 */
(function () {
  var S = window.SS;

  S.GROUPS = {
    disease: '질병·의약품 오인',
    functionality: '기능성·인증 오인',
    superlative: '최상급·보증·절대 표현',
    testimonial: '체험기·후기',
    purchase: '구매 유도·과장',
    compare: '비교·비방',
    ingredient: '원료·성분 오인',
    claim: '근거 없는 수치·주장',
    ai: 'AI·전문가 연출'
  };

  S.CATS = {
    food: { label: '식품·건강기능식품', hint: '일반식품·건강기능식품·축산물' },
    beauty: { label: '화장품·뷰티', hint: '스킨케어·색조·두피·구강' },
    device: { label: '의료기기·생활용품', hint: '마사지기·가전·침구·공산품' },
    all: { label: '전체 기준으로 점검', hint: '제품 유형이 애매할 때 (가장 엄격)' }
  };

  function normalize(text) {
    var out = '', map = [], prevSpace = false, i, ch;
    for (i = 0; i < text.length; i++) {
      ch = text[i];
      if (/\s/.test(ch)) {
        if (!prevSpace) { out += ' '; map.push(i); prevSpace = true; }
      } else {
        out += ch; map.push(i); prevSpace = false;
      }
    }
    map.push(text.length);
    return { out: out, map: map };
  }

  function mergeRanges(list) {
    if (!list.length) return list;
    list.sort(function (a, b) { return a[0] - b[0] || b[1] - a[1]; });
    var res = [list[0]];
    for (var i = 1; i < list.length; i++) {
      var last = res[res.length - 1], cur = list[i];
      if (cur[0] <= last[1] + 1) { if (cur[1] > last[1]) last[1] = cur[1]; }
      else res.push(cur);
    }
    return res;
  }

  function applies(rule, cat, opts) {
    if (rule.cat !== 'all' && rule.cat !== 'ai' && rule.cat !== cat && cat !== 'all') return false;
    if (cat === 'all' && rule.cat === 'food' && opts && opts.hfs === false) { /* 그대로 검사 */ }
    if (rule.cat === 'food' && opts && opts.hfs === true && rule.skipHFS) return false;
    return true;
  }

  S.analyze = function (text, cat, opts) {
    opts = opts || {};
    var norm = normalize(text || '');
    var s = norm.out, lower = s.toLowerCase();
    var findings = [], allRanges = [], checked = 0, ruleIndex = 0;

    for (var ri = 0; ri < S.rules.length; ri++) {
      var rule = S.rules[ri];
      if (!applies(rule, cat, opts)) continue;
      checked++;
      var ranges = [], k, r, idx, src, re, m;

      var kws = rule.kw || [];
      for (k = 0; k < kws.length; k++) {
        var lit = String(kws[k]).toLowerCase();
        if (!lit) continue;
        idx = lower.indexOf(lit);
        while (idx !== -1) {
          ranges.push([idx, idx + lit.length]);
          idx = lower.indexOf(lit, idx + Math.max(1, lit.length));
        }
      }

      var srcs = rule.re || [];
      for (k = 0; k < srcs.length; k++) {
        try {
          src = srcs[k];
          re = new RegExp(src, 'gi');
          m = re.exec(s);
          var guard = 0;
          while (m && guard++ < 500) {
            if (m[0].length) ranges.push([m.index, m.index + m[0].length]);
            m = re.exec(s);
          }
        } catch (e) { /* 잘못된 정규식은 건너뜀 */ }
      }

      if (!ranges.length) continue;
      ranges = mergeRanges(ranges);
      var fid = 'f' + ri;
      var sev = (cat === 'food' && opts.hfs && rule.sevHFS) ? rule.sevHFS : rule.sev;

      var mapped = ranges.map(function (rg) {
        return {
          start: norm.map[rg[0]],
          end: norm.map[Math.min(rg[1], norm.out.length)],
          text: text.slice(norm.map[rg[0]], norm.map[Math.min(rg[1], norm.out.length)])
        };
      });

      findings.push({
        id: fid, rule: rule, sev: sev, ranges: mapped,
        quote: mapped[0].text, quoteCount: mapped.length
      });
      for (var q = 0; q < mapped.length; q++) {
        allRanges.push({ start: mapped[q].start, end: mapped[q].end, sev: sev, fid: fid });
      }
      ruleIndex++;
    }

    /* 중복 정리: 같은 구간을 공통 규칙과 카테고리 규칙이 동시에 잡으면 카테고리 규칙만 남김이 */
    findings.sort(function (a, b) {
      var rank = function (f) { return f.rule.cat === 'all' ? 2 : (f.rule.cat === 'ai' ? 1 : 0); };
      return rank(a) - rank(b);
    });
    var keepRanges = [];
    var kept = [];
    findings.forEach(function (f) {
      var covered = f.ranges.every(function (rg) {
        for (var i = 0; i < keepRanges.length; i++) {
          if (keepRanges[i].start <= rg.start && keepRanges[i].end >= rg.end) return true;
        }
        return false;
      });
      if (covered && f.rule.cat === 'all') return;
      kept.push(f);
      f.ranges.forEach(function (rg) { keepRanges.push({ start: rg.start, end: rg.end }); });
    });
    findings = kept;

    findings.sort(function (a, b) {
      if (a.sev !== b.sev) return a.sev === 'risk' ? -1 : 1;
      return a.ranges[0].start - b.ranges[0].start;
    });

    allRanges = [];
    findings.forEach(function (f) {
      f.ranges.forEach(function (rg) {
        allRanges.push({ start: rg.start, end: rg.end, sev: f.sev, fid: f.id });
      });
    });

    allRanges.sort(function (a, b) {
      if (a.start !== b.start) return a.start - b.start;
      if (a.sev !== b.sev) return a.sev === 'risk' ? -1 : 1;
      return (b.end - b.start) - (a.end - a.start);
    });

    var marks = [];
    for (var i = 0; i < allRanges.length; i++) {
      var cur = allRanges[i], last = marks[marks.length - 1];
      if (last && cur.start < last.end) {
        if (last.fids.indexOf(cur.fid) === -1) last.fids.push(cur.fid);
        if (cur.sev === 'risk') last.sev = 'risk';
        continue;
      }
      marks.push({ start: cur.start, end: cur.end, sev: cur.sev, fids: [cur.fid] });
    }

    var risk = findings.filter(function (f) { return f.sev === 'risk'; }).length;
    var warn = findings.length - risk;
    var groups = {};
    findings.forEach(function (f) {
      var g = f.rule.g || 'claim';
      groups[g] = (groups[g] || 0) + 1;
    });

    var verdict = risk > 0 ? 'risk' : (warn > 0 ? 'warn' : 'ok');

    return {
      findings: findings, marks: marks, verdict: verdict,
      risk: risk, warn: warn, checked: checked, groups: groups,
      chars: (text || '').length, empty: !(text || '').trim()
    };
  };
})();
