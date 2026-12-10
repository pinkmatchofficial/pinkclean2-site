/* 핑크홈클린 공통 스크립트. 페이지별 값은 window.PC (build_clean.py가 넣음) */
(function () {
  var PC = window.PC || {};
  var $ = function (id) { return document.getElementById(id); };
  var Q = new URLSearchParams(location.search);
  var QTXT = ((Q.get('n_query') || '') + ' ' + (Q.get('n_keyword') || Q.get('utm_term') || '')).replace(/\s+/g, '');

  // 1) 검색어 지역과 페이지 지역이 다르면(확장검색) 검색어 지역 페이지로 옮김
  (function fixRegion() {
    if (Q.get('pm_rd')) return;
    var q = (Q.get('n_query') || Q.get('utm_term') || '').replace(/\s+/g, '');
    var kw0 = (Q.get('n_keyword') || '').replace(/\s+/g, '');
    if ((!q || q.length < 3) && kw0.length < 3) return;
    var slug = PC.slug || '';
    var isSub = slug.indexOf('/') > 0;
    if (isSub && PC.label && (q.indexOf(PC.label) >= 0 || kw0.indexOf(PC.label) >= 0)) return;
    fetch('/static/rg.json').then(function (r) { return r.json(); }).then(function (RG) {
      var clean = function (t) { return t.replace(/입주청소|이사청소|거주청소|신축아파트|신축|입주|이사|거주|대청소|사이청소|청소업체|청소|업체|비용|가격|견적|추천|후기|아파트|원룸|오피스텔|빌라|줄눈|탄성코트|새집증후군|평당|전문|근처|잘하는곳|잘하는|저렴한/g, '|'); };
      var gHits = function (text) {
        var gk = Object.keys(RG.g).filter(function (k) { return k.length >= 2 && text.indexOf(k) >= 0; }).sort(function (a, b) { return b.length - a.length; });
        var g = gk.length ? RG.g[gk[0]] : [];
        if (g.length > 1) { var all = []; gk.forEach(function (k) { all = all.concat(RG.g[k]); }); var nw = all.filter(function (v, i, a) { return a.indexOf(v) !== i; }); if (nw.length) g = [nw[0]]; }
        return g;
      };
      var base = slug.split('/')[0];
      var sidoKey = base.split('-')[0];
      var findDong = function (text) {
        var g = gHits(text);
        var keys = Object.keys(RG.d).filter(function (k) { return k.length >= 2 && text.indexOf(k) >= 0 && !RG.g[k]; }).sort(function (a, b) { return b.length - a.length; });
        for (var i = 0; i < keys.length; i++) {
          var c = RG.d[keys[i]];
          if (g.length) c = c.filter(function (x) { return g.indexOf(x[1]) >= 0 || g.indexOf(x[0]) >= 0; });
          else if (base) { var h = c.filter(function (x) { return x[1] === base; }); c = h.length ? h : c.filter(function (x) { return (x[1] || x[0]).split('-')[0] === sidoKey; }); }
          if (c.length === 1) return c[0][0];
        }
        return '';
      };
      var target = findDong(clean(q));
      if (!target && kw0) target = findDong(clean(kw0));
      var gs = gHits(clean(q));
      if (!target && gs.length === 1) target = gs[0];
      if (target && target !== slug) {
        Q.set('pm_rd', '1');
        location.replace('/' + target + '/?' + Q.toString() + location.hash);
      }
    }).catch(function () {});
  })();

  // 2) 검색어에 맞춰 첫 화면 문구와 청소 종류 맞춤 (입주 · 신축 · 이사 · 거주 + 준공 · 사무실 · 상가 · 공장 · 줄눈 · 탄성코트 · 새집증후군 · 에어컨 · 특수청소)
  //    [키, 접수 종류, 검색어 규칙, 제목, 첫 화면 설명(없으면 기본)]
  var CATS = [
    ['yupum', '유품정리', /유품/, '유품정리', '유품 분류, 정리, 폐기물 처리, 마무리 청소까지'],
    ['trash', '쓰레기집청소', /쓰레기|저장강박|특수청소|고독사/, '쓰레기집청소', '쌓인 짐과 쓰레기 반출, 분리 배출, 마무리 청소까지'],
    ['jul', '줄눈시공', /줄눈/, '줄눈시공', '욕실, 현관, 베란다 바닥과 벽 타일 줄눈까지'],
    ['saejib', '새집증후군', /새집증후군|새집냄새|베이크아웃|피톤치드/, '새집증후군 시공', '새 가구, 벽지, 바닥재에서 나오는 냄새와 유해물질까지'],
    ['tansung', '탄성코트', /탄성/, '탄성코트', '베란다, 다용도실 벽 결로와 곰팡이를 막는 코팅까지'],
    ['aircon', '에어컨청소', /에어컨/, '에어컨청소', '벽걸이, 스탠드, 천장형까지 분해해서 속까지'],
    ['factory', '공장청소', /공장|창고|물류센터/, '공장청소', '작업장 바닥 기름때, 창고 먼지, 사무동까지'],
    ['shop', '상가청소', /상가|매장|식당|카페|점포|음식점/, '상가청소', '오픈 전, 폐업 후, 인테리어 공사 뒤 매장까지'],
    ['office', '사무실청소', /사무실|오피스|학원|병원|어린이집|교회/, '사무실청소', '이전 전후 사무실, 학원, 병원 바닥과 창틀까지'],
    ['junggong', '준공청소', /준공|인테리어|리모델링|공사후|공사청소/, '준공청소', '공사 분진, 페인트, 실리콘 자국, 창틀 레일까지'],
    ['leak', '누수청소', /누수|침수|물난리/, '누수청소', '누수, 침수 뒤 물기 제거, 오염 청소, 냄새 정리까지'],
    ['sinchuk', '입주청소', /신축/, '신축 입주청소'],
    ['ipju', '입주청소', /입주/, '입주청소'],
    ['isa', '이사청소', /이사|사이청소/, '이사청소'],
    ['geoju', '거주청소', /거주|대청소/, '거주청소'],
    ['night', '야간청소', /야간|새벽/, '야간청소', '영업 끝난 뒤, 사람 없는 시간에 맞춰 진행해요'],
    ['sameday', '당일청소', /당일|급청소|오늘청소|급한청소/, '당일청소', '급한 일정도 가능한 날짜부터 먼저 확인해요']
  ];
  var cat = null;
  if (PC.cat) { CATS.forEach(function (c) { if (c[0] === PC.cat) cat = c; }); }
  else if (QTXT) { for (var i = 0; i < CATS.length; i++) if (CATS[i][2].test(QTXT)) { cat = CATS[i]; break; } }
  function setSvc(v) { [].forEach.call(document.querySelectorAll('#svcChips .chip'), function (x) { x.setAttribute('aria-pressed', String(x.textContent === v)); }); }
  if (cat) {
    // 기본 3종(입주 · 이사 · 거주)에 없는 종류면 접수 폼에 그 종류 버튼을 맨 앞에 추가
    var sc = $('svcChips');
    if (sc && ![].some.call(sc.querySelectorAll('.chip'), function (x) { return x.textContent === cat[1]; })) {
      var nb = document.createElement('button'); nb.type = 'button'; nb.className = 'chip'; nb.textContent = cat[1];
      nb.setAttribute('aria-pressed', 'false'); sc.insertBefore(nb, sc.firstChild);
    }
    setSvc(cat[1]);
    var mc = $('mcard'); if (mc && !PC.cat) mc.classList.add('s-' + cat[0]);
    if (!PC.cat && $('hbCat')) $('hbCat').textContent = cat[1];
    if (!PC.cat) [].forEach.call(document.querySelectorAll('.h1c'), function (x) { x.textContent = cat[1]; });
    if (cat[4]) { var lb = document.querySelector('.lead b'); if (lb) lb.textContent = cat[4]; }
    if (cat[4]) { var hd = document.querySelector('.hdr .small, header .small'); if (hd && !PC.cat) hd.textContent = (PC.short ? PC.short + ' ' : '') + cat[1]; }
  }

  // 0) 상담 시간(오전 9시~오후 7시, 한국 시간) 밖에는 전화 대신 접수 폼으로. 내일 오전에 먼저 연락한다고 안내
  var KH = (new Date().getUTCHours() + 9) % 24;
  var OFF = Q.get('pc_off') === '1' || (Q.get('pc_off') !== '0' && (KH < 9 || KH >= 19));
  if (OFF) {
    var tom = KH >= 19 ? '내일 오전' : '오늘 오전';
    document.documentElement.classList.add('pc-off');
    [].forEach.call(document.querySelectorAll('a[href^="tel:"]'), function (a) {
      a.setAttribute('href', '#form'); a.removeAttribute('aria-label');
      var b = a.querySelector('.c2-t b'), sm = a.querySelector('.c2-t small');
      if (b) b.textContent = '상담 예약 남기기';
      if (sm) sm.textContent = tom + ' 9시에 먼저 연락드려요';
      var CAL = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>';
      var ico = a.querySelector('.c2-ic'); if (ico) ico.innerHTML = CAL;
      if (a.id === 'dockCall') { a.innerHTML = CAL.replace(/24/g, '18') + '상담 예약'; }
    });
    var cw = $('callWrap');
    if (cw) {
      var hint = cw.querySelector('.hint');
      if (hint) { hint.innerHTML = '지금은 상담 시간(오전 9시~오후 7시)이 아니에요.<br>남겨주시면 <b>' + tom + '에 가장 먼저</b> 연락드릴게요.'; hint.hidden = false; }
    }
    var dn = $('doneCard') && $('doneCard').querySelector('p');
    if (dn) dn.textContent = '상담 시간이 아니라 ' + tom + ' 9시 이후 가장 먼저 연락드릴게요. 견적만 받아보셔도 됩니다.';
  }

  // 3) 칩 · 폼
  function grp(id) { var el = $(id); if (!el) return; el.addEventListener('click', function (e) { var b = e.target.closest('.chip'); if (!b) return; [].forEach.call(el.children, function (x) { x.setAttribute('aria-pressed', String(x === b)); }); }); }
  function pick(id) { var b = document.querySelector('#' + id + ' .chip[aria-pressed="true"]'); return b ? b.textContent : ''; }
  grp('svcChips'); grp('pyChips');
  [].forEach.call(document.querySelectorAll('.svc a,.svc2 a,.fit a'), function (a) { a.addEventListener('click', function () { setSvc(a.dataset.svc); }); });
  // 유입 출처: 핑크배관 랜딩과 같은 규칙 (네이버 광고 꼬리표가 있으면 '네이버 파워링크', 매체 번호는 ref에 남김). 마지막 유입 기준으로 30일 기억
  var src = (function () {
    var g = function (k) { return (Q.get(k) || '').slice(0, 100); };
    var ref = document.referrer && document.referrer.indexOf(location.hostname) < 0 ? document.referrer : '';
    var host = ''; try { host = ref ? new URL(ref).hostname : ''; } catch (e) {}
    var now = { kw: g('n_keyword') || g('utm_term') || g('keyword'), query: g('n_query'),
      campaign: [g('n_campaign') || g('utm_campaign'), g('n_ad_group')].filter(Boolean).join(' / '),
      cid: g('pm_cid') || g('utm_id'), gid: g('n_ad_group') || g('pm_gid'), media: '',
      ref: (g('n_media') ? 'n_media=' + g('n_media') + ' ' : '') + ref.slice(0, 180),
      device: /Mobi|Android|iPhone/i.test(navigator.userAgent) ? '모바일' : 'PC' };
    if (g('n_media') || g('n_keyword') || g('n_query')) now.media = g('n_campaign_type') === '2' ? '네이버 쇼핑검색' : '네이버 파워링크';
    else if (g('gclid') || g('gad_source')) now.media = '구글 광고';
    else if (g('utm_source')) now.media = g('utm_source') + (g('utm_medium') ? ' / ' + g('utm_medium') : '');
    else if (/naver\./.test(host)) now.media = '네이버 검색(자연)';
    else if (/google\./.test(host)) now.media = '구글 검색(자연)';
    else if (/daum\.|kakao\./.test(host)) now.media = '다음·카카오';
    else if (host) now.media = host;
    var saved = null; try { saved = JSON.parse(localStorage.getItem('pc_src') || 'null'); } catch (e) {}
    if (saved && Date.now() - (saved.t || 0) > 30 * 864e5) saved = null;
    var out = now.media ? now : (saved || now);
    if (!out.media) out.media = '직접 방문';
    out.device = now.device;
    try { localStorage.setItem('pc_src', JSON.stringify(Object.assign({}, out, { t: now.media ? Date.now() : (saved ? saved.t : Date.now()) }))); } catch (e) {}
    var r = {}; for (var k in out) if (k !== 't') r[k] = out[k]; return r;
  })();
  function err(t) { var e = $('formErr'); e.textContent = t; e.hidden = !t; }
  function fmt(p) { return p.length === 11 ? p.slice(0, 3) + '-' + p.slice(3, 7) + '-' + p.slice(7) : p.slice(0, 3) + '-' + p.slice(3, 6) + '-' + p.slice(6); }
  var busy = false;
  var form = $('leadForm');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault(); if (busy) return;
    var p = $('fPhone').value.replace(/\D/g, '');
    var area = $('fArea').value.trim().split(/\s+/).filter(Boolean);
    if (area.length < 2) { err('청소 지역을 시, 구까지 적어주세요'); return; }
    if (!/^01\d{8,9}$/.test(p)) { err('휴대폰 번호를 확인해주세요'); return; }
    if (!$('fAgree').checked) { err('개인정보 동의에 체크해주세요'); return; }
    err(''); busy = true; $('submitBtn').disabled = true;
    var note = ['평수: ' + (pick('pyChips') || '미선택'), '희망일: ' + ($('fDate').value || '미정')].join(', ');
    fetch('https://app.pinkmatch.kr/api/leads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
      category: '청소', name: $('fName').value.trim(), phone: fmt(p), sido: area[0].slice(0, 20), sigungu: (area[1] || '').slice(0, 30), dong: (area.slice(2).join(' ')).slice(0, 30),
      addr: area.join(' ').slice(0, 200), req: pick('svcChips') || '입주청소', note: note, landing: (location.hostname + location.pathname).slice(0, 100), source: 'form', src: src, website: $('website').value }) })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (x) {
        if (!x.ok) throw new Error((x.d && x.d.detail) || '접수에 실패했어요');
        $('formCard').hidden = true; $('doneCard').hidden = false; $('doneCard').scrollIntoView({ behavior: 'smooth', block: 'center' });
        if (!(x.d && x.d.status === 'free' && x.d.reason === '중복 문의') && window.pmNaverConv) window.pmNaverConv('lead');  // 네이버: 폼 접수 (중복 제외)
      })
      .catch(function (e) { err(typeof e.message === 'string' && e.message.length < 60 && !/fetch/i.test(e.message) ? e.message : '접수가 잠시 안 되고 있어요. 잠시 후 다시 시도해주세요'); })
      .finally(function () { busy = false; $('submitBtn').disabled = false; });
  });

  // 전화 버튼 클릭 기록 (통화 기록과 시간으로 맞춰 키워드 추정)
  [].forEach.call(document.querySelectorAll('a[href^="tel:"]'), function (a) { a.addEventListener('click', function () {
    var body = JSON.stringify({ landing: 'clean:' + (PC.slug || PC.cat || 'main'), src: src });
    try { if (!navigator.sendBeacon('https://app.pinkmatch.kr/api/click', new Blob([body], { type: 'text/plain' }))) throw 0; }
    catch (e) { fetch('https://app.pinkmatch.kr/api/click', { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain' }, body: body, keepalive: true }).catch(function () {}); }
    if (window.pmNaverConv) window.pmNaverConv('custom001');  // 네이버: 전화 버튼 클릭
  }); });

  // 4) 상담원 메시지 팝업: 전화번호(tel:)가 있을 때만. 1.5초 뒤 등장 → 10초 뒤 아이콘으로 접힘
  (function msgPop() {
    var tel = document.querySelector('a[href^="tel:"]');
    if (!tel && !OFF) return;
    if (!document.querySelector('.call2')) return;
    try { if (sessionStorage.getItem('pc_msgpop')) return; } catch (e) {}
    var el = document.createElement('div');
    el.className = 'msgpop'; el.id = 'msgPop'; el.hidden = true;
    var ic = '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"/></svg>';
    var MSG = OFF ? '지금은 상담 시간이 아니에요.<br><strong>남겨주시면</strong> ' + tom + '에 먼저 연락드릴게요 😊' : '편하게 <strong>문의</strong>해주세요!<br>친절하게 상담해드릴게요 😊';
    var CTA = OFF ? '누르면 상담 예약 화면으로 가요' : ic + '누르면 바로 전화 연결돼요';
    el.innerHTML = '<a class="mp-body" href="' + (OFF ? '#form' : tel.getAttribute('href')) + '" aria-label="' + (OFF ? '상담 예약 남기기' : '전화 상담 연결') + '"><span class="mp-av" aria-hidden="true" style="background-image:url(/static/face_clean.jpg)"><i></i></span><span class="mp-txt"><span class="mp-top"><b>핑크홈클린 상담원</b><small>방금</small></span><span class="mp-msg">' + MSG + '</span><span class="mp-cta">' + CTA + '</span></span></a><button type="button" class="mp-x" aria-label="닫기">×</button>';
    document.body.appendChild(el);
    var body = el.querySelector('.mp-body');
    var done = function () { try { sessionStorage.setItem('pc_msgpop', '1'); } catch (e) {} };
    var foldT = 0;
    var fold = function () { el.classList.add('mini'); };
    body.addEventListener('click', function (e) {
      if (el.classList.contains('mini')) { e.preventDefault(); el.classList.remove('mini'); clearTimeout(foldT); foldT = setTimeout(fold, 10000); return; }
      done();
      if (OFF) { e.preventDefault(); var t = $('formCard'); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); el.classList.remove('show'); }
    });
    el.querySelector('.mp-x').addEventListener('click', function () { done(); el.classList.remove('show'); setTimeout(function () { el.hidden = true; }, 300); });
    setTimeout(function () { el.hidden = false; requestAnimationFrame(function () { el.classList.add('show'); }); foldT = setTimeout(fold, 10000); }, 1500);
  })();
})();
