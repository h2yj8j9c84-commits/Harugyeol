/* ============================================================
   NORMA — 데모 데이터 (안양 바른치과 · 안양 바른피부과 프리셋)
   날짜는 최초 실행 시점 기준 상대값으로 생성되므로,
   언제 열어도 D-Day가 살아 있는 데모가 된다.
   ============================================================ */
(function () {
  function d(offset) {
    var t = new Date();
    t.setHours(12, 0, 0, 0);
    t.setDate(t.getDate() + offset);
    return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
  }
  function ts(offsetMin) {
    var t = new Date();
    t.setMinutes(t.getMinutes() + (offsetMin || 0));
    return t.toISOString();
  }

  var hospitals = [
    { id: 'h1', name: '안양 바른치과의원', branch: '본원', plan: 'growth', director: '김도현', address: '경기도 안양시 동안구 시민대로 248, 3층', bizNo: '123-45-67890', openedAt: '2016-03-02', phone: '031-386-0000' },
    { id: 'h2', name: '안양 바른피부과의원', branch: '평촌점', plan: 'multi', director: '서지안', address: '경기도 안양시 동안구 평촌대로 121, 5층', bizNo: '214-88-01234', openedAt: '2019-09-17', phone: '031-382-0000' },
    { id: 'h3', name: '범계 미소한의원', branch: '본원', plan: 'core', director: '박하늘', address: '경기도 안양시 동안구 범계로 88, 4층', bizNo: '301-22-45678', openedAt: '2021-05-10', phone: '031-381-0000' },
    { id: 'h4', name: '평촌 서울성형외과의원', branch: '본원', plan: 'multi', director: '이재훈', address: '경기도 안양시 동안구 시민대로 180, 8층', bizNo: '142-09-33445', openedAt: '2013-11-01', phone: '031-387-0000' },
    { id: 'h5', name: '인덕원 연세치과의원', branch: '본원', plan: 'core', director: '정민석', address: '경기도 안양시 동안구 흥안대로 414, 2층', bizNo: '211-14-77889', openedAt: '2018-04-22', phone: '031-424-0000' },
    { id: 'h6', name: '과천 푸른피부과의원', branch: '본원', plan: 'growth', director: '한유리', address: '경기도 과천시 별양로 12, 6층', bizNo: '138-25-66778', openedAt: '2017-07-03', phone: '02-502-0000' }
  ];

  var ads = [
    /* ── 안양 바른치과 ───────────────────────────── */
    {
      id: 'ad-1101', hospitalId: 'h1', title: '임플란트 봄 시즌 안내', channel: '네이버 플레이스', status: '승인',
      reviewNo: '제2024-0312호', validFrom: d(-980), validTo: d(115), agency: '메디언스',
      url: 'https://place.naver.com/hospital/1029384', submittedAt: d(-1010),
      resultNote: '승인 — 2024-03-12 치과의료광고심의위원회',
      copy: '봄맞이 임플란트 상담 이벤트. 국내 최고 수준의 3D 정밀 식립으로 부작용 없이 하루 만에 완성합니다. 지금 상담하시면 임플란트 20% 할인.',
      updatedAt: d(-1010)
    },
    {
      id: 'ad-1102', hospitalId: 'h1', title: '투명교정 무료 상담', channel: '블로그', status: '승인',
      reviewNo: '제2023-1187호', validFrom: d(-900), validTo: d(25), agency: '메디언스',
      url: 'https://blog.naver.com/bareun-dental/22310001', submittedAt: d(-930),
      resultNote: '승인 — 2023-11-08', copy: '투명교정 무료 상담 · 교정 전 정밀 진단 · 부분교정부터 전체교정까지',
      updatedAt: d(-930)
    },
    {
      id: 'ad-1103', hospitalId: 'h1', title: '앞니 라미네이트 전후 사진', channel: '인스타그램', status: '심의중',
      reviewNo: '', validFrom: d(0), validTo: d(1095), agency: '메디언스',
      url: 'https://instagram.com/p/CzQ1234', submittedAt: d(-3),
      resultNote: '2026-11-27 접수 · 치과위원회 격주 화요일 회의 대기',
      copy: '전후 사진으로 보는 앞니 라미네이트. 자연치아처럼 보이는 최상의 결과.',
      updatedAt: d(-3)
    },
    {
      id: 'ad-1104', hospitalId: 'h1', title: '치아미백 패키지 안내', channel: '인스타그램', status: '보완',
      reviewNo: '', validFrom: d(0), validTo: d(1095), agency: '메디언스',
      url: 'https://instagram.com/p/CyQ9988', submittedAt: d(-9),
      resultNote: '보완 요청 — 비급여 진료비용 할인으로 해석될 수 있는 표현 수정 (2026-11-21)',
      copy: '전문가 미백 3회 패키지 특가. 첫 방문 50% 할인, 주변 지인 추천 시 추가 할인.',
      updatedAt: d(-9)
    },
    {
      id: 'ad-1105', hospitalId: 'h1', title: '소아 치과 주니어 클리닉', channel: '유튜브', status: '승인',
      reviewNo: '제2025-0455호', validFrom: d(-200), validTo: d(300), agency: '메디언스',
      url: 'https://youtube.com/watch?v=n0rmaDemo1', submittedAt: d(-230),
      resultNote: '승인 — 2025-05-14', copy: '아이 눈높이 진료 · 불소도포 · 실란트 · 성장기 교정 상담',
      updatedAt: d(-230)
    },
    {
      id: 'ad-1106', hospitalId: 'h1', title: '구강검진 안내 배너', channel: '홈페이지', status: '승인',
      reviewNo: '제2023-0902호', validFrom: d(-1105), validTo: d(-12), agency: '직접 운영',
      url: 'https://bareun-dental.co.kr/checkup', submittedAt: d(-1130),
      resultNote: '승인 — 2023-10-24', copy: '연 1회 구강검진으로 치아 건강을 지키세요.',
      updatedAt: d(-1130)
    },
    {
      id: 'ad-1107', hospitalId: 'h1', title: '사랑니 발치 당일진료', channel: '네이버 플레이스', status: '승인',
      reviewNo: '제2025-0771호', validFrom: d(-120), validTo: d(600), agency: '메디언스',
      url: 'https://place.naver.com/hospital/1029384?tab=info', submittedAt: d(-150),
      resultNote: '승인 — 2025-07-02', copy: '매복 사랑니 발치 · 당일 진료 가능 · CT 정밀 진단 후 안내',
      updatedAt: d(-150)
    },
    {
      id: 'ad-1108', hospitalId: 'h1', title: '잇몸치료 4주 프로그램', channel: '블로그', status: '심의중',
      reviewNo: '', validFrom: d(0), validTo: d(1095), agency: '메디언스',
      url: 'https://blog.naver.com/bareun-dental/22319999', submittedAt: d(-6),
      resultNote: '2026-11-24 접수', copy: '잇몸치료 4주 완성 프로그램. 통증 없는 치료, 재발 없는 잇몸.',
      updatedAt: d(-6)
    },

    /* ── 안양 바른피부과 (평촌점) ─────────────────── */
    {
      id: 'ad-2101', hospitalId: 'h2', title: '레이저 토닝 패키지', channel: '인스타그램', status: '승인',
      reviewNo: '제2024-0620호', validFrom: d(-700), validTo: d(18), agency: '메디언스',
      url: 'https://instagram.com/p/CxT7788', submittedAt: d(-730),
      resultNote: '승인 — 2024-12-03', copy: '레이저 토닝 10회 패키지 · 피부톤 개선 · 시술 전 상담 필수',
      updatedAt: d(-730)
    },
    {
      id: 'ad-2102', hospitalId: 'h2', title: '여드름 흉터 치료 프로그램', channel: '블로그', status: '승인',
      reviewNo: '제2025-0118호', validFrom: d(-300), validTo: d(420), agency: '메디언스',
      url: 'https://blog.naver.com/bareun-skin/22300112', submittedAt: d(-330),
      resultNote: '승인 — 2025-02-11', copy: '여드름 흉터 단계별 치료 · 프락셀·서브시전 병행',
      updatedAt: d(-330)
    },
    {
      id: 'ad-2103', hospitalId: 'h2', title: '피부관리 체험단 모집', channel: '인스타그램', status: '보완',
      reviewNo: '', validFrom: d(0), validTo: d(1095), agency: '메디언스',
      url: 'https://instagram.com/p/CzR5566', submittedAt: d(-11),
      resultNote: '보완 요청 — 체험단 대가성 문구 및 후기 동의 증빙 필요 (2026-11-19)',
      copy: '블로그 체험단 5명 모집! 시술 후 솔직 후기 작성 시 관리비 전액 지원.',
      updatedAt: d(-11)
    },
    {
      id: 'ad-2104', hospitalId: 'h2', title: '안티에이징 리프팅 안내', channel: '유튜브', status: '승인',
      reviewNo: '제2025-0640호', validFrom: d(-90), validTo: d(200), agency: '메디언스',
      url: 'https://youtube.com/watch?v=n0rmaDemo2', submittedAt: d(-120),
      resultNote: '승인 — 2025-08-05', copy: '얼굴선 리프팅 · 초음파·고주파 병행 · 개인별 플랜 상담',
      updatedAt: d(-120)
    },
    {
      id: 'ad-2105', hospitalId: 'h2', title: '겨울 보습 관리 이벤트', channel: '네이버 플레이스', status: '심의중',
      reviewNo: '', validFrom: d(0), validTo: d(1095), agency: '메디언스',
      url: 'https://place.naver.com/hospital/2200113', submittedAt: d(-1),
      resultNote: '2026-11-29 접수', copy: '건조한 겨울, 수분 관리 이벤트. 관리 1회 추가 증정.',
      updatedAt: d(-1)
    },

    /* ── 범계 미소한의원 ─────────────────────────── */
    {
      id: 'ad-3101', hospitalId: 'h3', title: '다이어트 한약 프로그램', channel: '블로그', status: '승인',
      reviewNo: '제2024-0441호', validFrom: d(-600), validTo: d(60), agency: '직접 운영',
      url: 'https://blog.naver.com/miso-hani/22305566', submittedAt: d(-630),
      resultNote: '승인 — 2024-09-30', copy: '체질별 다이어트 한약 · 12주 프로그램 · 식단 상담 포함',
      updatedAt: d(-630)
    },
    {
      id: 'ad-3102', hospitalId: 'h3', title: '공진단 가을 시즌', channel: '인스타그램', status: '승인',
      reviewNo: '제2025-0229호', validFrom: d(-150), validTo: d(500), agency: '직접 운영',
      url: 'https://instagram.com/p/CxM1122', submittedAt: d(-180),
      resultNote: '승인 — 2025-04-08', copy: '환절기 보양 공진단 · 원장 직접 조제',
      updatedAt: d(-180)
    },
    {
      id: 'ad-3103', hospitalId: 'h3', title: '산후조리 한약 안내', channel: '네이버 플레이스', status: '보완',
      reviewNo: '', validFrom: d(0), validTo: d(1095), agency: '직접 운영',
      url: 'https://place.naver.com/hospital/3300122', submittedAt: d(-14),
      resultNote: '보완 요청 — 효능 보장 표현 삭제 (2026-11-16)',
      copy: '산후 회복을 확실히 보장하는 맞춤 한약.',
      updatedAt: d(-14)
    },

    /* ── 평촌 서울성형외과 ───────────────────────── */
    {
      id: 'ad-4101', hospitalId: 'h4', title: '코 성형 상담 안내', channel: '네이버 플레이스', status: '승인',
      reviewNo: '제2024-0512호', validFrom: d(-500), validTo: d(95), agency: '메디언스',
      url: 'https://place.naver.com/hospital/4400333', submittedAt: d(-530),
      resultNote: '승인 — 2024-10-22', copy: '코 성형 · 3D 시뮬레이션 상담 · 개인별 디자인',
      updatedAt: d(-530)
    },
    {
      id: 'ad-4102', hospitalId: 'h4', title: '안면윤곽 전후 사진', channel: '인스타그램', status: '승인',
      reviewNo: '제2024-0799호', validFrom: d(-420), validTo: d(240), agency: '메디언스',
      url: 'https://instagram.com/p/CwQ8899', submittedAt: d(-450),
      resultNote: '승인 — 2024-12-19', copy: '안면윤곽 3개월 전후 · 개인차 있음 · 상담 후 결정',
      updatedAt: d(-450)
    },
    {
      id: 'ad-4103', hospitalId: 'h4', title: '겨울 시즌 이벤트', channel: '블로그', status: '심의중',
      reviewNo: '', validFrom: d(0), validTo: d(1095), agency: '메디언스',
      url: 'https://blog.naver.com/seoul-plastic/22312233', submittedAt: d(-4),
      resultNote: '2026-11-26 접수', copy: '겨울 시즌 상담 이벤트 · 상담 예약 시 우선 배정.',
      updatedAt: d(-4)
    },
    {
      id: 'ad-4104', hospitalId: 'h4', title: '지방흡입 회복 안내', channel: '홈페이지', status: '승인',
      reviewNo: '제2023-0666호', validFrom: d(-1000), validTo: d(-5), agency: '직접 운영',
      url: 'https://seoul-plastic.co.kr/liposuction', submittedAt: d(-1030),
      resultNote: '승인 — 2023-08-14', copy: '지방흡입 회복 과정 안내 · 압박복 착용 기간',
      updatedAt: d(-1030)
    },

    /* ── 인덕원 연세치과 ─────────────────────────── */
    {
      id: 'ad-5101', hospitalId: 'h5', title: '교정 상담 이벤트', channel: '블로그', status: '승인',
      reviewNo: '제2025-0301호', validFrom: d(-100), validTo: d(700), agency: '직접 운영',
      url: 'https://blog.naver.com/yonsei-indeok/22304455', submittedAt: d(-130),
      resultNote: '승인 — 2025-06-10', copy: '교정 상담 이벤트 · 치아 모형 제작 무료 · 상담 후 결정',
      updatedAt: d(-130)
    },
    {
      id: 'ad-5102', hospitalId: 'h5', title: '충치 치료 안내', channel: '네이버 플레이스', status: '심의중',
      reviewNo: '', validFrom: d(0), validTo: d(1095), agency: '직접 운영',
      url: 'https://place.naver.com/hospital/5500444', submittedAt: d(-8),
      resultNote: '2026-11-22 접수', copy: '충치 치료 · 레진·인레이 · 당일 치료 가능',
      updatedAt: d(-8)
    },

    /* ── 과천 푸른피부과 ─────────────────────────── */
    {
      id: 'ad-6101', hospitalId: 'h6', title: '기미 치료 프로그램', channel: '블로그', status: '승인',
      reviewNo: '제2024-0703호', validFrom: d(-350), validTo: d(35), agency: '메디언스',
      url: 'https://blog.naver.com/pureun-skin/22307788', submittedAt: d(-380),
      resultNote: '승인 — 2024-11-25', copy: '기미 단계별 치료 · 레이저 병행 · 자외선 차단 안내',
      updatedAt: d(-380)
    },
    {
      id: 'ad-6102', hospitalId: 'h6', title: '아토피 관리 클리닉', channel: '인스타그램', status: '승인',
      reviewNo: '제2025-0555호', validFrom: d(-180), validTo: d(480), agency: '메디언스',
      url: 'https://instagram.com/p/CyU3344', submittedAt: d(-210),
      resultNote: '승인 — 2025-05-27', copy: '아토피 관리 클리닉 · 보습·약물 병행 · 소아 진료',
      updatedAt: d(-210)
    },
    {
      id: 'ad-6103', hospitalId: 'h6', title: '연말 패키지 안내', channel: '유튜브', status: '보완',
      reviewNo: '', validFrom: d(0), validTo: d(1095), agency: '메디언스',
      url: 'https://youtube.com/watch?v=n0rmaDemo3', submittedAt: d(-7),
      resultNote: '보완 요청 — 가격 할인 표현 수정 (2026-11-23)',
      copy: '연말 한정 패키지 30% 할인 · 12월 예약 시 적용.',
      updatedAt: d(-7)
    }
  ];

  var prices = [
    { id: 'pr-1', hospitalId: 'h1', item: '임플란트 (국산, 1치)', price: 1150000, prevPrice: 1200000, changedAt: d(-3), reportedAt: '', note: '봄 시즌 단가 조정' },
    { id: 'pr-2', hospitalId: 'h1', item: '투명교정 (부분)', price: 3500000, prevPrice: 3200000, changedAt: d(-48), reportedAt: d(-40), note: '재료 단가 인상 반영' },
    { id: 'pr-3', hospitalId: 'h1', item: '치아미백 (전문가)', price: 450000, prevPrice: 400000, changedAt: d(-2), reportedAt: '', note: '장비 교체 후 재설정' },
    { id: 'pr-4', hospitalId: 'h1', item: '라미네이트 (1치)', price: 700000, prevPrice: 700000, changedAt: '', reportedAt: '', note: '변동 없음' },
    { id: 'pr-5', hospitalId: 'h1', item: '사랑니 발치 (매복)', price: 150000, prevPrice: 130000, changedAt: d(-120), reportedAt: d(-118), note: '난이도 기준 세분화' },
    { id: 'pr-6', hospitalId: 'h1', item: '스케일링 (급여)', price: 16000, prevPrice: 16000, changedAt: '', reportedAt: '', note: '급여 항목 — 보고 대상 아님' },

    { id: 'pr-11', hospitalId: 'h2', item: '레이저 토닝 (10회)', price: 350000, prevPrice: 300000, changedAt: d(-5), reportedAt: '', note: '장비 추가 도입' },
    { id: 'pr-12', hospitalId: 'h2', item: '프락셀 (전안면)', price: 450000, prevPrice: 450000, changedAt: '', reportedAt: '', note: '변동 없음' },

    { id: 'pr-21', hospitalId: 'h3', item: '다이어트 한약 (12주)', price: 1200000, prevPrice: 1100000, changedAt: d(-30), reportedAt: d(-25), note: '' },

    { id: 'pr-31', hospitalId: 'h4', item: '코 성형 (기본)', price: 5500000, prevPrice: 5000000, changedAt: d(-9), reportedAt: '', note: '재료·마취 비용 반영' },
    { id: 'pr-32', hospitalId: 'h4', item: '안면윤곽 (3종)', price: 15000000, prevPrice: 15000000, changedAt: '', reportedAt: '', note: '' },

    { id: 'pr-41', hospitalId: 'h5', item: '투명교정 (전체)', price: 6000000, prevPrice: 5800000, changedAt: d(-60), reportedAt: d(-55), note: '' },

    { id: 'pr-51', hospitalId: 'h6', item: '기미 레이저 (10회)', price: 900000, prevPrice: 800000, changedAt: d(-6), reportedAt: '', note: '레이저 기종 변경' }
  ];

  var reviews = [
    { id: 'rv-1', hospitalId: 'h1', patient: '박**', channel: '인스타그램', postedAt: d(-5), consentAt: d(-6), method: '서면 동의서', url: 'https://instagram.com/p/CzQ5555', deletedAt: '' },
    { id: 'rv-2', hospitalId: 'h1', patient: '이**', channel: '네이버 블로그', postedAt: d(-12), consentAt: d(-13), method: '서면 동의서', url: 'https://blog.naver.com/guest/22314444', deletedAt: '' },
    { id: 'rv-3', hospitalId: 'h1', patient: '최**', channel: '유튜브', postedAt: d(-2), consentAt: '', method: '', url: 'https://youtube.com/shorts/demo55', deletedAt: '' },
    { id: 'rv-4', hospitalId: 'h1', patient: '정**', channel: '인스타그램', postedAt: d(-30), consentAt: d(-31), method: '전자 동의', url: 'https://instagram.com/p/CxQ1111', deletedAt: d(-1) },
    { id: 'rv-5', hospitalId: 'h1', patient: '김**', channel: '네이버 블로그', postedAt: d(-20), consentAt: d(-21), method: '서면 동의서', url: 'https://blog.naver.com/guest/22312222', deletedAt: '' },

    { id: 'rv-11', hospitalId: 'h2', patient: '한**', channel: '인스타그램', postedAt: d(-4), consentAt: d(-5), method: '전자 동의', url: 'https://instagram.com/p/CzR9999', deletedAt: '' },
    { id: 'rv-12', hospitalId: 'h2', patient: '오**', channel: '네이버 블로그', postedAt: d(-8), consentAt: '', method: '', url: 'https://blog.naver.com/guest/22315555', deletedAt: '' },
    { id: 'rv-13', hospitalId: 'h2', patient: '서**', channel: '유튜브', postedAt: d(-25), consentAt: d(-26), method: '서면 동의서', url: 'https://youtube.com/shorts/demo66', deletedAt: '' },

    { id: 'rv-21', hospitalId: 'h3', patient: '강**', channel: '네이버 블로그', postedAt: d(-7), consentAt: d(-8), method: '서면 동의서', url: 'https://blog.naver.com/guest/22316666', deletedAt: '' },

    { id: 'rv-31', hospitalId: 'h4', patient: '윤**', channel: '인스타그램', postedAt: d(-3), consentAt: '', method: '', url: 'https://instagram.com/p/CzT2222', deletedAt: '' },
    { id: 'rv-32', hospitalId: 'h4', patient: '임**', channel: '유튜브', postedAt: d(-15), consentAt: d(-16), method: '전자 동의', url: 'https://youtube.com/shorts/demo77', deletedAt: '' },

    { id: 'rv-51', hospitalId: 'h6', patient: '권**', channel: '네이버 블로그', postedAt: d(-9), consentAt: d(-10), method: '서면 동의서', url: 'https://blog.naver.com/guest/22317777', deletedAt: '' }
  ];

  var deadlines = [
    { id: 'dl-1', hospitalId: 'h1', title: '개설신고 변경 (진료과목 추가)', due: d(12), owner: '원무팀', kind: '개설·변경', doneAt: '' },
    { id: 'dl-2', hospitalId: 'h1', title: '방사선발생장치 정기검사', due: d(40), owner: '김실장', kind: '장비 검사', doneAt: '' },
    { id: 'dl-3', hospitalId: 'h1', title: '의료인 보수교육 이수', due: d(75), owner: '김도현', kind: '법정교육', doneAt: '' },
    { id: 'dl-4', hospitalId: 'h1', title: '의료기기 사용기한 점검', due: d(-3), owner: '원무팀', kind: '장비 검사', doneAt: '' },
    { id: 'dl-5', hospitalId: 'h1', title: '의료기관 인증 자율신고', due: d(150), owner: '김실장', kind: '인증', doneAt: '' },

    { id: 'dl-11', hospitalId: 'h2', title: '특수의료장비 정기검사', due: d(21), owner: '서지안', kind: '장비 검사', doneAt: '' },
    { id: 'dl-12', hospitalId: 'h2', title: '간호인력 신고', due: d(95), owner: '원무팀', kind: '신고', doneAt: '' },
    { id: 'dl-13', hospitalId: 'h2', title: '비급여 진료비용 연 1회 보고', due: d(140), owner: '행정사', kind: '비급여', doneAt: '' },

    { id: 'dl-21', hospitalId: 'h3', title: '한약재 품질검사 서류 보관', due: d(30), owner: '박하늘', kind: '기록', doneAt: '' },
    { id: 'dl-22', hospitalId: 'h3', title: '개설자 지위승계 신고', due: d(5), owner: '원무팀', kind: '개설·변경', doneAt: '' },

    { id: 'dl-31', hospitalId: 'h4', title: '마취통증의학과 협진 체계 점검', due: d(18), owner: '이재훈', kind: '인증', doneAt: '' },
    { id: 'dl-32', hospitalId: 'h4', title: '의료광고 심의 담당자 교육', due: d(60), owner: '김실장', kind: '법정교육', doneAt: '' },

    { id: 'dl-41', hospitalId: 'h5', title: '구강방사선장치 검사', due: d(33), owner: '정민석', kind: '장비 검사', doneAt: '' },
    { id: 'dl-42', hospitalId: 'h5', title: '요양기관 정보 변경 신고', due: d(-8), owner: '원무팀', kind: '신고', doneAt: '' },

    { id: 'dl-51', hospitalId: 'h6', title: '비급여 진료비용 연 1회 보고', due: d(130), owner: '행정사', kind: '비급여', doneAt: '' },
    { id: 'dl-52', hospitalId: 'h6', title: '감염관리 위원회 회의록', due: d(9), owner: '한유리', kind: '기록', doneAt: '' }
  ];

  var logs = [
    { id: 'lg-1', at: ts(-95), hospitalId: 'h1', actor: '김실장', action: '광고 「임플란트 봄 시즌 안내」 심의필 유효기간 확인' },
    { id: 'lg-2', at: ts(-260), hospitalId: 'h1', actor: '메디언스', action: '광고 「잇몸치료 4주 프로그램」 접수 (2026-11-24)' },
    { id: 'lg-3', at: ts(-410), hospitalId: 'h1', actor: '김도현', action: '비급여 「치아미백 (전문가)」 가격 변경 승인' },
    { id: 'lg-4', at: ts(-1440), hospitalId: 'h1', actor: '김실장', action: '후기 「정**」 삭제 요청 기록' },
    { id: 'lg-5', at: ts(-2100), hospitalId: 'h2', actor: '서지안', action: '대행사 좌석 초대 (메디언스, 2명)' }
  ];

  window.NORMA_SEED = {
    version: 1,
    role: 'owner',
    plan: 'growth',
    activeHospitalId: 'h1',
    hospitals: hospitals,
    ads: ads,
    prices: prices,
    reviews: reviews,
    deadlines: deadlines,
    logs: logs
  };
})();
