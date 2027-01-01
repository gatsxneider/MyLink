/**
 * Sand Whale (모래고래) - Link Collection Main Logic
 * - Cross-Device Cinematic Hero Video Controller (Slow Motion, Smooth Reveal, Smart Pause)
 * - Graceful Fallback for prefers-reduced-motion, saveData, and iOS Low Power Mode
 * - Desktop-Only Soft Mouse Parallax (hover: hover & pointer: fine)
 * - Grouped Links Rendering (Products, Personal)
 * - Security: XSS Sanitization, Safe Protocol Whitelist (http, https, mailto), Tabnabbing Prevention
 */

(function () {
  'use strict';

  // config.js에서 설정을 불러오거나 기본값 사용
  const config = (window.SAND_WHALE_CONFIG || (typeof SAND_WHALE_CONFIG !== 'undefined' ? SAND_WHALE_CONFIG : null)) || {
    profile: {
      name: 'Sand Whale',
      altName: '모래고래',
      bio: '안녕하세요. 김종욱입니다.'
    },
    groups: [
      {
        id: 'products',
        title: 'Products',
        links: [
          {
            id: 'tradersq',
            title: 'TradersQ',
            desc: '스마트한 트레이딩 인사이트와 분석 플랫폼',
            url: 'https://traders-q.vercel.app/',
            icon: 'assets/images/tradersq_2d.svg',
            alt: '귀여운 2D TradersQ 차트와 코인 아이콘'
          },
          {
            id: 'cozy-book-club',
            title: '코지 독서 클럽',
            desc: '다정한 사람들의 온기 있는 서재 및 독서 모임',
            url: '',
            icon: 'assets/images/book_2d.jpg',
            alt: '귀여운 2D 코지 독서 클럽 책과 찻잔 아이콘'
          },
          {
            id: 'market',
            title: '감자 마켓',
            desc: '모래고래 공식 굿즈 및 마켓 둘러보기',
            url: '',
            icon: 'assets/images/market_2d.jpg',
            alt: '귀여운 2D 감자 마켓 쇼핑카트 아이콘'
          }
        ]
      },
      {
        id: 'personal',
        title: 'Personal',
        links: [
          {
            id: 'mail',
            title: '메일 문의',
            desc: '비즈니스 협업 및 문의 메일 보내기',
            url: '',
            icon: 'assets/images/mail_2d.jpg',
            alt: '귀여운 2D 메일 편지봉투 아이콘'
          },
          {
            id: 'youtube',
            title: '유튜브 (YouTube)',
            desc: '모래고래 공식 채널 및 영상 콘텐츠',
            url: '',
            icon: 'assets/images/youtube_2d.jpg',
            alt: '귀여운 2D 유튜브 재생 아이콘'
          },
          {
            id: 'instagram',
            title: '인스타그램 (Instagram)',
            desc: '일상 이야기와 사진 및 최신 소식',
            url: '',
            icon: 'assets/images/instagram_2d.jpg',
            alt: '귀여운 2D 인스타그램 카메라 아이콘'
          }
        ]
      }
    ]
  };

  /* ==========================================================================
     보안 유틸리티 (Security & Anti-XSS Verification)
     - Safe Protocol Whitelisting: http, https, mailto만 허용
     - javascript:, data:, vbscript: 등 악성 스킴 원천 방지
     ========================================================================== */
  function isSafeUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string') return false;
    const trimmed = rawUrl.trim();
    if (trimmed === '' || trimmed === '#') return false;

    if (/^mailto:[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(?:\?.*)?$/i.test(trimmed)) {
      return true;
    }

    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  }

  /* ==========================================================================
     토스트 알림 (미등록 링크 클릭 시 안내)
     ========================================================================== */
  let toastTimer = null;
  function showToast(message) {
    const toast = document.getElementById('toastNotice');
    const toastMsg = document.getElementById('toastMessage');
    if (!toast || !toastMsg) return;

    toastMsg.textContent = message;
    toast.classList.add('show');
    toast.setAttribute('aria-hidden', 'false');

    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
      toast.setAttribute('aria-hidden', 'true');
    }, 3200);
  }

  /* ==========================================================================
     시네마틱 히어로 모래고래 영상 컨트롤러 (PC × Mobile 최적화)
     - 0.8x 몽환적 슬로우 모션 & Smooth Reveal 페이드인
     - prefers-reduced-motion / saveData / iOS 저전력 모드 Graceful Fallback
     - IntersectionObserver & visibilitychange 기반 스마트 배터리/CPU 보호
     - PC(마우스) 전용 2.5D 소프트 패럴랙스
     ========================================================================== */
  function initHeroCinema() {
    const stage = document.getElementById('heroCinemaStage');
    const viewport = document.getElementById('heroVideoViewport');
    const video = document.getElementById('heroVideo');
    const toggleBtn = document.getElementById('videoToggleBtn');
    if (!stage || !viewport || !video) return;

    const SLOW_MOTION_RATE = 0.8;
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const pointerFineQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
    const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    const isSaveData = Boolean(connection && connection.saveData);

    let userPaused = false;
    let isInView = true;

    function updateToggleUI(paused) {
      if (!toggleBtn) return;
      toggleBtn.classList.toggle('is-paused', paused);
      toggleBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
      toggleBtn.setAttribute('aria-label', paused ? '배경 애니메이션 재생' : '배경 애니메이션 일시정지');
    }

    function enterFallbackMode() {
      viewport.classList.add('is-fallback');
      viewport.classList.remove('video-active');
      video.pause();
      updateToggleUI(true);
    }

    function markVideoReady() {
      video.playbackRate = SLOW_MOTION_RATE;
      viewport.classList.remove('is-fallback');
      video.classList.add('is-ready');
      viewport.classList.add('video-active');
    }

    function attemptPlay() {
      video.muted = true;
      video.playbackRate = SLOW_MOTION_RATE;

      const playPromise = video.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            markVideoReady();
            updateToggleUI(false);
          })
          .catch(() => {
            // iOS 저전력 모드 또는 인앱 브라우저 자동재생 정책으로 차단 시 우아한 포스터 폴백
            enterFallbackMode();
          });
      } else {
        markVideoReady();
        updateToggleUI(false);
      }
    }

    video.addEventListener('loadedmetadata', () => {
      video.playbackRate = SLOW_MOTION_RATE;
    });

    video.addEventListener('playing', () => {
      markVideoReady();
      updateToggleUI(false);
    });

    video.addEventListener('error', () => {
      enterFallbackMode();
    });

    // 재생/일시정지 토글 버튼
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        if (video.paused) {
          userPaused = false;
          attemptPlay();
        } else {
          userPaused = true;
          video.pause();
          updateToggleUI(true);
        }
      });
    }

    // 동작 줄이기 또는 데이터 절약 모드 감지 시 초기 자동재생 생략 (포스터 폴백)
    if (reducedMotionQuery.matches || isSaveData) {
      userPaused = true;
      enterFallbackMode();
    } else {
      attemptPlay();
    }

    // OS 동작 줄이기 설정이 실시간으로 변경될 때 대응
    if (typeof reducedMotionQuery.addEventListener === 'function') {
      reducedMotionQuery.addEventListener('change', (event) => {
        if (event.matches) {
          userPaused = true;
          enterFallbackMode();
        } else {
          userPaused = false;
          attemptPlay();
        }
      });
    }

    // 화면 밖으로 스크롤 시 자동 일시정지 (모바일 배터리·발열 보호)
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            isInView = entry.isIntersecting;
            if (!isInView) {
              if (!video.paused) video.pause();
            } else if (!userPaused && !document.hidden && !reducedMotionQuery.matches && !isSaveData) {
              attemptPlay();
            }
          });
        },
        { threshold: 0.1 }
      );
      observer.observe(viewport);
    }

    // 백그라운드 탭 전환 시 자동 일시정지
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (!video.paused) video.pause();
      } else if (isInView && !userPaused && !reducedMotionQuery.matches && !isSaveData) {
        attemptPlay();
      }
    });

    // PC(마우스) 전용 2.5D 소프트 패럴랙스 (풀스크린 대응)
    if (pointerFineQuery.matches && !reducedMotionQuery.matches) {
      let rafId = null;
      let targetX = 0;
      let targetY = 0;

      const applyParallax = () => {
        stage.style.setProperty('--parallax-x', `${targetX.toFixed(2)}px`);
        stage.style.setProperty('--parallax-y', `${targetY.toFixed(2)}px`);
        rafId = null;
      };

      window.addEventListener('mousemove', (e) => {
        if (!window.innerWidth || !window.innerHeight) return;
        const normX = e.clientX / window.innerWidth - 0.5;
        const normY = e.clientY / window.innerHeight - 0.5;
        targetX = normX * -14;
        targetY = normY * -10;
        if (!rafId) {
          rafId = window.requestAnimationFrame(applyParallax);
        }
      });

      document.addEventListener('mouseleave', () => {
        targetX = 0;
        targetY = 0;
        if (!rafId) {
          rafId = window.requestAnimationFrame(applyParallax);
        }
      });
    }
  }

  /* ==========================================================================
     단일 카드 생성 헬퍼
     ========================================================================== */
  function createCardElement(item) {
    const card = document.createElement('a');
    card.className = 'link-card';
    card.id = `link-${item.id}`;

    const isSafe = isSafeUrl(item.url);
    if (isSafe) {
      card.href = item.url.trim();
      if (/^mailto:/i.test(item.url.trim())) {
        card.target = '_self';
      } else {
        card.target = '_blank';
        card.rel = 'noopener noreferrer';
      }
    } else {
      card.href = '#';
      card.setAttribute('role', 'button');
      card.setAttribute('aria-haspopup', 'dialog');
    }

    // 1) 대표 이미지 썸네일
    const thumbWrapper = document.createElement('div');
    thumbWrapper.className = 'link-thumb-wrapper';

    const img = document.createElement('img');
    img.className = 'link-thumb';
    img.src = item.icon;
    img.alt = item.alt || `${item.title} 아이콘`;
    img.loading = 'lazy';
    thumbWrapper.appendChild(img);

    // 2) 텍스트 설명문구 및 부가정보 (XSS 방지: textContent 사용)
    const content = document.createElement('div');
    content.className = 'link-content';

    const title = document.createElement('div');
    title.className = 'link-title';
    title.textContent = item.title;

    const desc = document.createElement('div');
    desc.className = 'link-description';
    desc.textContent = item.desc;

    content.appendChild(title);
    content.appendChild(desc);

    // 3) 이동 화살표 아이콘
    const arrow = document.createElement('div');
    arrow.className = 'link-arrow';
    arrow.setAttribute('aria-hidden', 'true');
    arrow.innerHTML = `
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="9 18 15 12 9 6"></polyline>
      </svg>
    `;

    card.appendChild(thumbWrapper);
    card.appendChild(content);
    card.appendChild(arrow);

    card.addEventListener('click', (e) => {
      if (!isSafe) {
        e.preventDefault();
        showToast(`'${item.title}' 주소를 아직 입력하지 않았습니다. assets/js/config.js 파일에서 입력해주세요.`);
      }
    });

    return card;
  }

  /* ==========================================================================
     링크 목록 렌더링 (그룹화 지원: Products, Personal)
     ========================================================================== */
  function renderLinks() {
    const container = document.getElementById('linksContainer');
    if (!container) return;

    container.innerHTML = '';

    const groups = config.groups || (config.links ? [{ id: 'default', title: '', links: config.links }] : []);

    groups.forEach((group) => {
      const groupWrapper = document.createElement('div');
      groupWrapper.className = 'link-group';
      groupWrapper.id = `group-${group.id}`;

      if (group.title && group.title.trim() !== '') {
        const header = document.createElement('div');
        header.className = 'group-header';

        const titleBadge = document.createElement('h2');
        titleBadge.className = 'group-title';
        titleBadge.textContent = group.title;

        header.appendChild(titleBadge);
        groupWrapper.appendChild(header);
      }

      const cardsWrapper = document.createElement('div');
      cardsWrapper.className = 'group-cards';

      (group.links || []).forEach((item) => {
        const cardElement = createCardElement(item);
        cardsWrapper.appendChild(cardElement);
      });

      groupWrapper.appendChild(cardsWrapper);
      container.appendChild(groupWrapper);
    });
  }

  /* ==========================================================================
     프로필 정보 안전한 동기화 (Anti-XSS textContent 사용)
     ========================================================================== */
  function initProfileInfo() {
    if (!config.profile) return;

    const primaryNameEl = document.querySelector('.brand-name-primary');
    const secondaryNameEl = document.querySelector('.brand-name-secondary');
    const nameContainerEl = document.querySelector('.profile-name');

    if (config.profile.name && primaryNameEl) {
      primaryNameEl.textContent = config.profile.name;
    }
    if (config.profile.altName && secondaryNameEl) {
      secondaryNameEl.textContent = config.profile.altName;
    }
    if (nameContainerEl && config.profile.name) {
      const label = config.profile.altName
        ? `${config.profile.name} (${config.profile.altName})`
        : config.profile.name;
      nameContainerEl.setAttribute('aria-label', label);
    }

    if (config.profile.bio) {
      const bioEl = document.querySelector('.profile-bio');
      if (bioEl) {
        bioEl.textContent = config.profile.bio;
      }
    }
  }

  /* ==========================================================================
     초기화
     ========================================================================== */
  document.addEventListener('DOMContentLoaded', () => {
    initProfileInfo();
    initHeroCinema();
    renderLinks();
  });
})();
