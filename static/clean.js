/* 핑크홈클린 공통 스크립트. 페이지별 값은 window.PC (build_clean.py가 넣음) */
(function () {
  var PC = window.PC || {};
  var $ = function (id) { return document.getElementById(id); };
  var Q = new URLSearchParams(location.search);
  var QTXT = ((Q.get('n_query') || '') + ' ' + (Q.get('n_keyword') || Q.get('utm_term') || '')).replace(/\s+/g, '');

  // 1) 검색어 지역과 페이지 지역이 다르면(확장검색) 검색어 지역 페이지로 옮김
  (function fixRegion() {
    if (Q.get('pm_rd') || PC.fixed) return;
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
    ['saejib', '새집증후군', /새집증후군|새집냄새|베이크아웃|피톤치드/, '새집증후군 시공', '열풍기로 새집 냄새와 유해물질을 빼내요'],
    ['tansung', '탄성코트', /탄성/, '탄성코트', '베란다, 다용도실 벽 결로와 곰팡이를 막는 코팅까지'],
    ['aircon', '에어컨청소', /에어컨/, '에어컨청소', '벽걸이, 스탠드, 천장형까지 분해해서 속까지'],
    ['factory', '공장청소', /공장|창고|물류센터/, '공장청소', '작업장 바닥 기름때, 창고 먼지, 사무동까지'],
    ['shop', '상가청소', /상가|매장|식당|카페|점포|음식점/, '상가청소', '오픈 전, 폐업 후, 인테리어 공사 뒤 매장까지'],
    ['office', '사무실청소', /사무실|오피스|학원|병원|어린이집|교회/, '사무실청소', '이전 전후 사무실, 학원, 병원 바닥과 창틀까지'],
    ['junggong', '준공청소', /준공|인테리어|리모델링|공사후|공사청소/, '준공청소', '공사 분진, 페인트, 실리콘 자국, 창틀 레일까지'],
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
    if ($('heroKind')) {  // 첫 화면 카드: '○○ 전문 / 프리미엄 / {서비스} 브랜드'
      $('heroKind').textContent = cat[1];
      if (mc) { mc.classList.remove('k5', 'k6'); if (cat[1].length >= 5) mc.classList.add(cat[1].length >= 6 ? 'k6' : 'k5'); }
    }
    if (cat[4]) { var lb = document.querySelector('.lead b'); if (lb) lb.textContent = cat[4]; }
    if (cat[4]) { var hd = document.querySelector('.hdr .small, header .small'); if (hd && !PC.cat) hd.textContent = (PC.short ? PC.short + ' ' : '') + cat[1]; }
  }

  // 3) 업종별 본문 맞춤 (신규 업종으로 들어오면 체크 목록 · 이유 · 진행 · 금액 안내 · 크기 항목 · 자주 묻는 질문을 그 업종 내용으로)
  var SV = {"junggong": {"chk": "공사 끝난 뒤 남는 것까지 챙겨요", "spot": ["바닥 시멘트, 석고 가루", "창틀 레일 공사 분진", "유리, 샷시 보호필름 자국", "실리콘, 페인트 튄 자국", "조명, 스위치 위 먼지", "싱크대, 수납장 안쪽 분진", "욕실 타일 시멘트 얼룩", "문틀, 몰딩 위 먼지"], "why": ["공사 일정에 맞춰 예약", "인테리어가 끝나는 날짜에 맞춰 바로 들어가요."], "team": ["준공청소 경험 많은 팀", "공사 분진 특성을 알고 순서대로 걷어내요."], "price": [["📏", "평수와 공사 범위", "를 알려주시면 대략적인 금액을 바로 말씀드려요."], ["🧱", "전체 리모델링인지 부분 공사인지", " 말씀해주시면 더 정확해요."], ["💬", "듣고 나서 결정", "하셔도 괜찮아요. 상담은 무료예요."]], "faq": [["공사가 다 안 끝났는데 미리 예약해도 되나요?", "네, 예상 완료일로 먼저 잡아두시고 일정이 바뀌면 상담으로 다시 조율해요."], ["페인트나 실리콘 자국도 지워지나요?", "마감재가 상하지 않는 선에서 최대한 제거해요. 현장 상태를 보고 먼저 안내드려요."], ["상가나 사무실 인테리어 뒤에도 되나요?", "네, 집뿐 아니라 상가, 사무실 공사 뒤 청소도 진행해요."], ["시공사가 아니어도 맡길 수 있나요?", "네, 건물주, 세입자, 인테리어 업체 누구든 직접 맡기실 수 있어요."], ["준공 검사나 입주 날짜에 맞춰야 해요", "날짜를 알려주시면 그 전에 끝나도록 일정부터 먼저 맞춰드려요."]], "badge": "공사 분진 전문", "gear": ["전용 장비와 세제", "공사 분진용 장비와 마감재에 맞는 세제를 써요."], "step3": "청소 진행", "size": ["면적", ["20평 미만", "20~40평", "40~60평", "60평 이상"]]}, "office": {"chk": "매일 쓰는 공간이라 더 꼼꼼히 봐요", "spot": ["책상, 파티션 위 먼지", "바닥 얼룩, 왁스 자국", "탕비실 싱크대, 냉장고 주변", "화장실 변기, 세면대 물때", "창틀, 블라인드 먼지", "출입문, 손잡이 손때", "에어컨 겉면, 조명 위 먼지", "이전 뒤 남은 짐 자리"], "why": ["영업 시간 피해서 진행", "업무에 방해되지 않게 퇴근 뒤, 주말에도 맞춰드려요."], "team": ["사무 공간 청소 경험 팀", "사무실, 학원, 병원 구조에 맞춰 순서대로 진행해요."], "size": ["면적", ["30평 미만", "30~60평", "60~100평", "100평 이상"]], "price": [["📏", "면적과 층수", "를 알려주시면 대략적인 금액을 바로 말씀드려요."], ["🗓️", "이전 청소인지 정기 청소인지", " 말씀해주시면 더 정확해요."], ["💬", "듣고 나서 결정", "하셔도 괜찮아요. 상담은 무료예요."]], "faq": [["업무 시간 끝나고 해줄 수 있나요?", "네, 퇴근 뒤 야간이나 주말에도 일정을 맞춰드려요."], ["사무실 이전할 때 나가는 곳, 들어가는 곳 둘 다 되나요?", "네, 두 곳 모두 진행할 수 있어요. 날짜를 같이 알려주시면 함께 잡아드려요."], ["학원이나 병원도 되나요?", "네, 학원, 병원, 어린이집처럼 사람이 많이 드나드는 공간도 진행해요."], ["직원이 있는 시간에도 할 수 있나요?", "네, 업무에 방해가 덜 되는 구역부터 순서를 정해 진행해요. 퇴근 뒤나 주말을 원하시면 그 시간으로 맞춰드려요."], ["책상 위 서류나 컴퓨터는 어떻게 하나요?", "서류와 개인 물건은 건드리지 않아요. 중요한 물건을 미리 치워주시면 그 자리까지 깨끗하게 닦아드려요."], ["정기적으로 맡길 수도 있나요?", "사무실 사용 방식을 듣고 가능 여부와 주기를 상담 때 안내드려요."], ["견적은 어떻게 받나요?", "평수, 층수, 화장실과 탕비실 개수를 알려주시면 대략적인 금액을 안내드리고, 필요하면 현장을 보고 정확하게 알려드려요."]], "badge": "영업 후 작업 가능", "gear": ["업소용 장비", "넓은 바닥용 장비로 빠르고 깨끗하게 끝내요."], "step3": "청소 진행"}, "shop": {"chk": "손님 눈에 보이는 곳부터 챙겨요", "spot": ["매장 바닥 묵은 때", "주방 후드, 벽면 기름때", "유리문, 쇼윈도 얼룩", "테이블, 의자 다리 먼지", "화장실 변기, 세면대 물때", "간판 아래, 출입구 흙먼지", "진열대, 선반 안쪽 먼지", "배수구 주변 찌든 때"], "why": ["영업 일정에 맞춰 진행", "오픈 전, 마감 뒤, 휴무일에 맞춰 날짜를 잡아드려요."], "team": ["상가 청소 경험 많은 팀", "식당, 카페, 매장 구조에 맞춰 순서대로 진행해요."], "size": ["면적", ["20평 미만", "20~40평", "40~60평", "60평 이상"]], "price": [["📏", "면적과 업종", "을 알려주시면 대략적인 금액을 바로 말씀드려요."], ["🍳", "주방이 있는 매장인지", " 말씀해주시면 더 정확해요."], ["💬", "듣고 나서 결정", "하셔도 괜찮아요. 상담은 무료예요."]], "faq": [["오픈 전에 하루 만에 끝낼 수 있나요?", "면적과 상태에 따라 달라서, 상담 때 걸리는 시간을 먼저 안내드려요."], ["폐업하고 원상복구 청소도 되나요?", "네, 짐 뺀 뒤 반납 전 청소도 진행해요."], ["식당 주방 기름때도 되나요?", "네, 후드, 벽면, 바닥 기름때까지 상태를 보고 진행해요."], ["영업 중에도 할 수 있나요?", "손님이 있는 시간을 피해 오픈 전이나 마감 뒤로 일정을 맞춰드려요."]], "badge": "영업 일정 맞춤", "gear": ["업소용 장비와 세제", "주방 기름때용 세제와 업소용 장비를 써요."], "step3": "청소 진행"}, "factory": {"chk": "넓은 현장도 구역별로 나눠서 해요", "spot": ["작업장 바닥 기름때", "창고 선반, 랙 위 먼지", "천장, 배관 위 먼지", "사무동, 휴게실", "화장실, 샤워실 물때", "출입구, 하역장 흙먼지", "창문, 창틀 먼지", "설비 주변 바닥"], "why": ["가동 일정에 맞춰 진행", "라인이 쉬는 날, 주말, 야간에 맞춰 날짜를 잡아드려요."], "team": ["대형 현장 경험 팀", "현장 규모에 맞춰 인원과 장비를 나눠서 들어가요."], "size": ["면적", ["100평 미만", "100~300평", "300~1,000평", "1,000평 이상"]], "price": [["📏", "면적과 현장 종류", "를 알려주시면 대략적인 금액을 말씀드려요."], ["🏭", "작업장, 창고, 사무동 중 어디까지인지", " 말씀해주시면 더 정확해요."], ["💬", "현장 확인 뒤 결정", "하셔도 괜찮아요. 상담은 무료예요."]], "faq": [["공장이 돌아가는 중에도 할 수 있나요?", "안전을 위해 가동이 멈춘 시간에 진행하는 걸 권해드려요. 일정은 상담으로 맞춰드려요."], ["현장을 먼저 보고 견적을 받을 수 있나요?", "네, 규모가 큰 현장은 상황을 듣고 방문 확인 여부를 먼저 안내드려요."], ["창고나 물류센터도 되나요?", "네, 창고, 물류센터, 공장 사무동까지 진행해요."], ["규모가 커도 되나요?", "현장 크기를 먼저 확인하고 인원과 장비를 맞춰 진행해요. 넓은 곳은 구역을 나눠 순서대로 해요."]], "badge": "대형 현장 전문", "gear": ["산업용 장비", "고압 세척기, 바닥 세척기처럼 현장에 맞는 장비를 써요."], "step3": "청소 진행"}, "jul": {"chk": "물때가 끼는 줄눈부터 새로 채워요", "spot": ["욕실 바닥 줄눈", "욕실 벽 타일 줄눈", "샤워 부스 하단", "현관 바닥 타일", "베란다 바닥 타일", "주방 벽 타일", "세면대, 욕조 주변", "변기 주변 바닥"], "why": ["원하는 날짜에 시공", "입주 전, 살고 있는 집 모두 날짜를 맞춰드려요."], "team": ["줄눈 시공 경험 팀", "기존 줄눈을 정리하고 새로 채워서 마감해요."], "size": ["시공 범위", ["욕실 1곳", "욕실 2곳", "욕실+현관", "욕실+현관+베란다"]], "price": [["📏", "시공할 곳과 개수", "를 알려주시면 대략적인 금액을 바로 말씀드려요."], ["🎨", "원하시는 줄눈 색상", "은 상담 때 같이 골라드려요."], ["💬", "듣고 나서 결정", "하셔도 괜찮아요. 상담은 무료예요."]], "faq": [["살고 있는 집도 시공할 수 있나요?", "네, 가능해요. 시공 뒤 사용할 수 있는 시간은 상담 때 안내드려요."], ["색상은 고를 수 있나요?", "네, 타일 색에 맞춰 상담 때 같이 골라드려요."], ["입주청소와 같이 해도 되나요?", "네, 같은 날 순서를 맞춰 진행할 수 있어요."], ["시공은 얼마나 걸리나요?", "욕실 크기와 시공할 곳 개수에 따라 달라요. 시공할 곳을 알려주시면 상담 때 예상 시간을 함께 안내드려요."], ["시공 후 바로 물을 써도 되나요?", "줄눈재가 굳는 동안은 물을 쓰지 않는 게 좋아요. 사용해도 되는 시간은 시공 후 꼭 안내드려요."], ["기존 줄눈이 깨지고 까매졌어요", "오래된 줄눈은 파낸 뒤 새로 채워야 깔끔하게 붙어요. 상태는 사진이나 상담으로 먼저 확인해요."], ["어디까지 시공할 수 있나요?", "욕실 바닥과 벽, 현관, 베란다, 주방 타일까지 원하시는 곳만 골라서 할 수 있어요."]], "badge": "전문 장비 시공", "gear": ["줄눈 전용 장비와 재료", "기존 줄눈 정리부터 시공까지 전용 장비로 진행해요."], "step3": "시공 진행", "redo": ["미흡하면 다시", "검수 때 아쉬운 곳이 보이면 그 자리에서 다시 손봐요."]}, "tansung": {"chk": "결로와 곰팡이가 생기는 벽부터 막아요", "spot": ["베란다 벽, 천장", "다용도실 벽", "세탁실 벽", "실외기실 벽", "창고, 팬트리 벽", "곰팡이 생긴 모서리"], "why": ["원하는 날짜에 시공", "입주 전, 살고 있는 집 모두 날짜를 맞춰드려요."], "team": ["탄성코트 시공 경험 팀", "벽면 정리부터 코팅 마감까지 한 번에 진행해요."], "size": ["시공 범위", ["베란다 1곳", "베란다 2곳", "베란다+다용도실", "3곳 이상"]], "price": [["📏", "시공할 곳과 개수", "를 알려주시면 대략적인 금액을 바로 말씀드려요."], ["🎨", "원하시는 색상", "은 상담 때 같이 골라드려요."], ["💬", "듣고 나서 결정", "하셔도 괜찮아요. 상담은 무료예요."]], "faq": [["곰팡이가 이미 생긴 벽도 되나요?", "네, 곰팡이를 먼저 정리한 뒤 시공해요. 상태는 상담 때 먼저 확인해요."], ["시공 후 바로 써도 되나요?", "코팅이 마르는 동안은 환기하며 비워 두시는 게 좋아요. 시간은 현장 상태에 따라 상담 때 안내드려요."], ["짐이 있어도 시공할 수 있나요?", "시공할 벽 앞 짐은 옮겨주셔야 해요. 자세한 건 상담 때 안내드려요."], ["탄성코트는 어디에 하나요?", "베란다, 다용도실, 세탁실처럼 결로와 곰팡이가 잘 생기는 벽과 천장에 주로 해요."], ["냄새가 나나요?", "시공하는 동안 냄새가 날 수 있어요. 창문을 열어 환기하며 진행하고, 마르는 동안에도 환기를 권해드려요."], ["입주청소, 줄눈과 같이 해도 되나요?", "네, 같은 날 함께 할 수 있어요. 작업 순서는 상담 때 현장에 맞춰 정해드려요."]], "badge": "전문 장비 시공", "gear": ["곰팡이 정리 후 시공", "곰팡이와 들뜬 면을 먼저 정리하고 코팅해요."], "step3": "시공 진행", "redo": ["미흡하면 다시", "검수 때 아쉬운 곳이 보이면 그 자리에서 다시 손봐요."]}, "saejib": {"chk": "열과 환기로 유해물질을 빼내요", "spot": ["붙박이장, 수납장 안쪽", "새 벽지, 바닥재", "주방 상하부장", "신발장, 드레스룸", "방마다 온도 측정", "시공 후 환기"], "why": ["입주 전 날짜에 맞춰 시공", "입주일에 맞춰 미리 날짜를 잡아드려요."], "team": ["새집증후군 시공 경험 팀", "집 구조에 맞춰 빠짐없이 시공해요."], "price": [["📏", "평수", "를 알려주시면 대략적인 금액을 바로 말씀드려요."], ["🧹", "입주청소와 같이 하실지", " 말씀해주시면 더 정확해요."], ["💬", "듣고 나서 결정", "하셔도 괜찮아요. 상담은 무료예요."]], "faq": [["어떻게 시공하나요?", "전용 열풍기로 실내 온도를 높여 가구와 벽지 속 유해물질이 빠져나오게 하고, 온도계로 확인하며 진행해요. 끝나면 충분히 환기해요."], ["언제 하는 게 좋은가요?", "입주청소가 끝난 뒤, 짐이 들어오기 전에 하시는 걸 권해드려요."], ["아이나 반려동물이 있어도 괜찮나요?", "시공 뒤 환기 시간과 주의할 점을 상담 때 먼저 안내드려요."], ["베이크아웃이 뭔가요?", "실내 온도를 높여 벽지, 바닥재, 붙박이 가구에서 나오는 유해물질을 한꺼번에 빼낸 뒤 환기하는 방법이에요."]], "badge": "베이크아웃 시공", "gear": ["열풍기와 온도 측정", "전용 열풍기로 실내 온도를 높이고 온도계로 확인하며 진행해요."], "step3": "시공 진행", "redo": ["끝난 뒤 환기 안내", "시공이 끝나면 환기 시간과 주의할 점을 알려드려요."], "size": ["평수", ["20평대", "30평대", "40평대", "50평 이상"]]}, "aircon": {"chk": "겉은 멀쩡해도 속은 이래요", "spot": ["열교환기 핀 사이 먼지", "송풍팬 곰팡이", "드레인 판 물때", "필터 먼지", "토출구 검은 얼룩", "본체 겉면 손때"], "why": ["원하는 날짜에 방문", "여름 성수기 전에 미리 잡으시면 날짜 고르기 좋아요."], "team": ["에어컨 분해 세척 팀", "분해해서 속까지 세척하고 다시 조립해요."], "size": ["에어컨 대수", ["1대", "2대", "3대", "4대 이상"]], "price": [["❄️", "종류와 대수", "를 알려주시면 대략적인 금액을 바로 말씀드려요."], ["🏷️", "벽걸이, 스탠드, 천장형, 시스템", "인지 말씀해주시면 더 정확해요."], ["💬", "듣고 나서 결정", "하셔도 괜찮아요. 상담은 무료예요."]], "faq": [["분해 세척은 어떻게 하나요?", "커버, 필터, 송풍팬처럼 분해할 수 있는 부품을 떼어내고 전용 세척기로 속까지 씻어낸 뒤 다시 조립해요. 분해 범위는 모델에 따라 상담 때 안내드려요."], ["어떤 에어컨이 되나요?", "벽걸이, 스탠드, 천장형, 시스템 에어컨까지 상담 때 모델을 듣고 안내드려요."], ["냄새가 나는데 세척하면 좋아지나요?", "냄새는 내부 곰팡이와 먼지 때문인 경우가 많아서, 분해 세척으로 속까지 닦아내요."], ["얼마나 걸리나요?", "에어컨 종류와 대수에 따라 달라요. 모델과 대수를 알려주시면 상담 때 예상 시간을 안내드려요."], ["세척 후 바로 쓸 수 있나요?", "조립한 뒤 작동까지 확인하고 마무리해요. 내부가 잘 마르도록 송풍을 잠시 돌려두시면 좋아요."], ["언제 하는 게 좋나요?", "여름에는 예약이 몰려요. 본격적으로 틀기 전인 봄이나 초여름에 미리 하시면 날짜 잡기 좋아요."]], "badge": "분해 세척", "gear": ["분해 세척 장비", "분해한 부품과 내부를 전용 세척기로 속까지 씻어내요."], "step3": "세척 진행", "redo": ["미흡하면 다시", "검수 때 아쉬운 곳이 보이면 그 자리에서 다시 세척해요."]}, "trash": {"chk": "반출부터 마무리 청소까지 한 번에 해요", "spot": ["쌓인 쓰레기 분류, 반출", "부피 큰 짐 정리", "바닥 오염, 얼룩", "주방 음식물, 기름때", "욕실, 변기 찌든 때", "냄새 정리", "벌레 흔적 청소", "마무리 청소"], "why": ["조용히, 원하는 날짜에", "이웃 눈에 띄지 않게 일정과 방식을 맞춰드려요."], "team": ["특수청소 경험 팀", "분류, 반출, 청소를 한 팀이 순서대로 끝내요."], "size": ["집 크기", ["원룸", "투룸", "쓰리룸", "30평대 이상"]], "price": [["📏", "집 크기와 짐 양", "을 알려주시면 대략적인 금액을 말씀드려요."], ["🚚", "버릴 짐이 얼마나 되는지", " 말씀해주시면 더 정확해요."], ["💬", "듣고 나서 결정", "하셔도 괜찮아요. 상담은 무료예요."]], "faq": [["짐이 정말 많은데 가능할까요?", "네, 양이 많아도 가능해요. 상담 때 짐 양을 듣고 인원과 일정을 안내드려요."], ["이웃에게 알려지지 않게 할 수 있나요?", "네, 작업 시간과 반출 방식을 최대한 조용하게 맞춰드려요."], ["쓰레기 버리는 것까지 해주나요?", "네, 분류와 반출까지 진행해요. 처리 비용은 견적 때 함께 안내드려요."], ["버리면 안 되는 물건이 있어요", "귀중품, 서류, 사진처럼 남길 물건은 미리 말씀해주시면 따로 분류해드려요."], ["냄새나 벌레도 정리되나요?", "치운 뒤 바닥과 벽을 청소하고 환기해요. 추가 작업이 필요하면 현장에서 먼저 안내드려요."]], "badge": "반출까지 한 번에", "gear": ["반출 · 청소 장비", "분류, 반출, 마무리 청소에 필요한 장비를 갖추고 가요."], "step3": "정리 진행"}, "yupum": {"chk": "하나하나 확인하면서 정리해요", "spot": ["남길 물건, 버릴 물건 분류", "귀중품, 서류 따로 보관", "가구, 가전 반출", "의류, 생활용품 정리", "폐기물 분리 처리", "빈 집 마무리 청소"], "why": ["가족 일정에 맞춰 진행", "장례 뒤 일정, 집 반납 날짜에 맞춰 날짜를 잡아드려요."], "team": ["유품정리 경험 팀", "물건 하나하나 확인하면서 정성껏 정리해요."], "size": ["집 크기", ["원룸", "투룸", "쓰리룸", "30평대 이상"]], "price": [["📏", "집 크기와 짐 양", "을 알려주시면 대략적인 금액을 말씀드려요."], ["📦", "남길 물건이 있는지", " 말씀해주시면 더 정확해요."], ["💬", "듣고 나서 결정", "하셔도 괜찮아요. 상담은 무료예요."]], "faq": [["가족이 같이 있어야 하나요?", "처음에 남길 물건만 알려주시면 돼요. 함께 계셔도, 맡겨주셔도 괜찮아요."], ["귀중품이나 서류가 나오면 어떻게 하나요?", "따로 모아서 가족분께 전해드려요."], ["정리 뒤 청소까지 해주나요?", "네, 짐을 다 뺀 뒤 마무리 청소까지 진행해요."], ["급하게 비워야 해요", "계약이나 이사 날짜를 알려주시면 가능한 빠른 날짜부터 확인해드려요."]], "badge": "정성껏 정리", "gear": ["분류부터 정리까지", "남길 물건과 정리할 물건을 하나하나 확인해요."], "step3": "정리 진행", "redo": ["확인하며 진행", "중간중간 가족분께 확인하면서 진행해요."]}, "night": {"why": ["야간에도 진행", "영업 끝난 뒤, 사람 없는 시간에 맞춰 들어가요."], "faq": [["밤에도 청소할 수 있나요?", "네, 상가, 사무실처럼 낮에 영업하는 곳은 마감 뒤 야간에 진행해요."], ["어떤 곳을 야간에 하나요?", "상가, 사무실, 학원, 병원처럼 낮에 영업하는 곳이에요. 다음 날 영업 전에 마무리되도록 일정을 맞춰요."], ["출입은 어떻게 하나요?", "비밀번호나 열쇠 전달 방법, 경비실 출입 절차를 미리 정하고 진행해요."], ["끝난 뒤 확인은 어떻게 하나요?", "다음 날 확인하시고 부족한 곳이 있으면 말씀해주세요. 바로 확인해드려요."]]}, "sameday": {"why": ["급한 일정도 먼저 확인", "오늘, 내일처럼 급한 날짜도 가능한지부터 바로 알려드려요."], "faq": [["오늘 바로 청소할 수 있나요?", "그날 일정에 따라 달라요. 전화 주시면 가능한 시간부터 바로 확인해드려요."], ["몇 시까지 연락하면 되나요?", "그날 일정이 남아 있는지에 따라 달라요. 최대한 빨리 전화 주시면 바로 확인해드려요."], ["당일이면 청소 범위가 줄어드나요?", "청소 범위는 상담 때 먼저 정하고, 정한 범위대로 진행해요."], ["이사 당일에 맞춰 할 수 있나요?", "네, 짐이 빠진 뒤나 들어오기 전 시간에 맞춰 잡아드려요. 이사 시간을 미리 알려주시면 좋아요."]]}};
  var PYL = '평수';
  (function () {
    var k = cat && cat[0], v = k && SV[k];
    if (!v) return;
    var q = function (s) { return document.querySelector(s); };
    if (v.chk && $('chkT')) $('chkT').textContent = v.chk;
    // 업종에 안 맞는 공통 문구 정리 (배지 · 장비 · 상태 확인 · 다시 작업 · 진행 단계 · 접수 항목 이름)
    if (v.badge) { var bw = q('.bd .w'); if (bw) bw.textContent = v.badge; var b1 = q('.badges .b1'), b2 = q('.badges .b2'); if (b1) b1.textContent = v.badge; }
    var wd0 = document.querySelectorAll('.why > div');
    var setw = function (d, p) { if (d && p) { d.querySelector('b').textContent = p[0]; d.querySelector('span').textContent = p[1]; } };
    if (v.gear) setw(wd0[3], v.gear);
    if (v.spot) {
      setw(wd0[4], ['작업 전 상태 확인', '시작 전에 현장 상태를 함께 확인하고, 끝나면 같이 둘러봐요.']);
      setw(wd0[5], v.redo || ['미흡하면 다시', '검수 때 아쉬운 곳이 보이면 그 자리에서 다시 작업해요.']);
      [].forEach.call(document.querySelectorAll('.vs td'), function (t) { if (t.textContent === '청소 범위') t.textContent = '작업 범위'; });
      var sl = $('svcLabel'); if (sl && sl.firstChild) sl.firstChild.nodeValue = '서비스 종류 ';
      var dl = $('fDate') && $('fDate').parentNode.querySelector('span'); if (dl && dl.firstChild) dl.firstChild.nodeValue = '희망 날짜 ';
    }
    if (v.step3) { var s3 = q('.fb-row li:nth-child(3) b'); if (s3) s3.textContent = v.step3; }

    if (v.spot && ['junggong', 'jul', 'saejib'].indexOf(k) < 0) [].forEach.call(document.querySelectorAll('.reel, .reel-k'), function (x) { x.hidden = true; });
    if (v.spot) {
      var ul = q('ul.spot'); if (ul) ul.innerHTML = v.spot.map(function (t) { return '<li>' + t + '</li>'; }).join('');
      var ph = q('.sphoto'); if (ph) ph.hidden = true;
      var hn = ul && ul.nextElementSibling; if (hn && hn.classList.contains('hint')) hn.textContent = '현장마다 상태가 달라서, 신경 쓰이는 곳을 말씀해주시면 더 꼼꼼히 봐드려요.';
    }
    var wd = document.querySelectorAll('.why > div');
    [[v.why, 1], [v.team, 2]].forEach(function (p) { var d = wd[p[1]]; if (p[0] && d) { d.querySelector('b').textContent = p[0][0]; d.querySelector('span').textContent = p[0][1]; } });
    if (v.price) {
      var hp = q('.howp'); if (hp) hp.innerHTML = v.price.map(function (p) { return '<div><em>' + p[0] + '</em><p><b>' + p[1] + '</b>' + p[2] + '</p></div>'; }).join('');
      var ft = q('.fb-row li:nth-child(2) .tag'); if (ft) ft.innerHTML = '듣고 나서 <strong>바로</strong>';
      var w0 = wd[0] && wd[0].querySelector('span'); if (w0) w0.textContent = '현장 상태를 듣고 금액부터 알려드려요. 듣고 결정하셔도 됩니다.';
    }
    if (v.size) {
      PYL = v.size[0];
      var pl = $('pyLabel'); if (pl) pl.innerHTML = v.size[0] + ' <span class="opt">(선택)</span>';
      var pc = $('pyChips'); if (pc) pc.innerHTML = v.size[1].map(function (t) { return '<button type="button" class="chip" aria-pressed="false">' + t + '</button>'; }).join('');
    }
    if (v.faq) {
      var fq = q('.faq > div');
      if (fq) {
        var keep = [].slice.call(fq.querySelectorAll('details')).filter(function (d) { return /바로 예약|광고 문자/.test(d.textContent); });
        var add = v.faq.map(function (f) { return '<details><summary>' + f[0] + '</summary><p>' + f[1] + '</p></details>'; }).join('');
        if (v.spot) { fq.innerHTML = add; keep.forEach(function (d) { fq.appendChild(d); }); }
        else fq.insertAdjacentHTML('afterbegin', add);
      }
    }
    // 서비스 영역: 들어온 업종을 맨 위 큰 카드로
    var s2 = q('.svc2 a[data-svc="' + cat[1] + '"]'), sv = q('.svc');
    if (s2 && sv && v.spot) {
      var a = document.createElement('a'); a.href = '#form'; a.dataset.svc = cat[1]; a.className = 'hit';
      a.innerHTML = '<i><svg viewBox="0 0 24 24"><path d="M12 3l1.8 4.6L18.5 9l-4.7 1.6L12 15l-1.8-4.4L5.5 9l4.7-1.4z"/><path d="M18 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/></svg></i><span><b>' + cat[1] + '</b><span class="nw">' + (cat[4] || '') + '</span></span>';
      a.addEventListener('click', function () { setSvc(cat[1]); });
      sv.insertBefore(a, sv.firstChild); s2.remove();
    }
  })();

  // 0) 상담 시간(오전 8시~밤 12시, 한국 시간) 밖에는 전화 대신 접수 폼으로. 내일 오전에 먼저 연락한다고 안내
  var KH = (new Date().getUTCHours() + 9) % 24;
  var OFF = Q.get('pc_off') === '1' || (Q.get('pc_off') !== '0' && (KH < 8));
  if (OFF) {
    var tom = '오늘 오전';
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
      if (hint) { hint.innerHTML = '지금은 상담 시간(오전 8시~밤 12시)이 아니에요.<br>남겨주시면 <b>' + tom + '에 가장 먼저</b> 연락드릴게요.'; hint.hidden = false; }
    }
    var dn = $('doneCard') && $('doneCard').querySelector('p');
    if (dn) dn.textContent = '상담 시간이 아니라 ' + tom + ' 9시 이후 가장 먼저 연락드릴게요. 견적만 받아보셔도 됩니다.';
  }

  // 3) 칩 · 폼
  function grp(id) { var el = $(id); if (!el) return; el.addEventListener('click', function (e) { var b = e.target.closest('.chip'); if (!b) return; [].forEach.call(el.children, function (x) { x.setAttribute('aria-pressed', String(x === b)); }); }); }
  function pick(id) { var b = document.querySelector('#' + id + ' .chip[aria-pressed="true"]'); return b ? b.textContent : ''; }
  grp('svcChips'); grp('pyChips');
  (function () { var mb = $('svcMore'), sc = $('svcChips'); if (!mb || !sc) return; mb.addEventListener('click', function () { sc.classList.add('open'); mb.hidden = true; });
    var cur = sc.querySelector('.chip[aria-pressed="true"]'); if (cur && [].indexOf.call(sc.children, cur) >= 3) sc.insertBefore(cur, sc.firstChild); })();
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
    var note = [PYL + ': ' + (pick('pyChips') || '미선택'), '희망일: ' + ($('fDate').value || '미정')].join(', ');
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
