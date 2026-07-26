const page = document.querySelectorAll('.scrollSection');
const sections = Array.from(page);
const everyThing = document.querySelector('.everyThing');
const future = document.querySelector('.future');
const textSlider = document.querySelector('.text-slider');
const span = document.querySelectorAll('.text-slider span');
const timelineTitle = document.querySelector('.timelineTitle')
const part1Svg = document.querySelector('.svgContainer');
const videoBox = document.querySelector('.videoBox')
const video = document.getElementById('myVideo');
const timeLineSpiega = document.querySelector('.timeLine-Spiega')
const part2Images = document.querySelectorAll('.part2 img');
const btnNuvola = document.querySelector('#nuvolaButton');

let sectionTops = [];
let latestScrollY = 0;
let ticking = false;
let scrollEffectsEnabled = false;
let textIndex = 0;

function cacheSectionTops() {
  sectionTops = sections.map((section) => section.offsetTop);
}

function getSectionTop(index) {
  return sectionTops[index] ?? 0;
}



window.onload = function () {
  window.scrollTo({ top: 0, behavior: 'instant' });
  part1Svg.classList.remove('visible')
  timelineTitle.classList.remove('visible')
  timeLineSpiega.classList.remove('visible')
  cacheSectionTops();
};

everyThing.classList.remove('visible');
future.classList.remove('visible');
textSlider.classList.remove('visible');


// ============================ 开场 ============================
// 设计意图不变:视频播到某一帧停住 → 用户示意继续 → 播完才进入内容。
// 相对旧实现改了三点:
//   1. 暂停点由视频自己的 currentTime 决定,不再用 setTimeout 墙上时钟
//      —— 旧写法在起播慢时会漂移(实测停在 3.47s 而非 3.8s)。
//   2. 全程 overflow:hidden。旧写法在暂停后放开 overflow、再用
//      window.scrollTo 把 scrollY 钳回 1~10px,配合 CSS 的
//      scroll-behavior:smooth 会变成一次可见的"橡皮筋"回弹。
//      现在页面根本不动,改用 wheel / touchmove / keydown 判断意图。
//   3. 加提示和兜底解锁,避免视频不结束时整站永远进不去。

const OPENING_PAUSE_AT = 3.5;       // 停在这一帧(秒)
const OPENING_FALLBACK_MS = 12000;  // 兜底:超时无论如何放行

const openingHint = document.querySelector('#openingHint');
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const INTENT_EVENTS = ['wheel', 'touchmove', 'keydown', 'click'];

let openingResumed = false;
let openingFinished = false;
let openingFallbackTimer = 0;

function setOpeningHint(show) {
  openingHint?.classList.toggle('visible', show);
}

function armIntentListeners() {
  INTENT_EVENTS.forEach((type) => {
    window.addEventListener(type, onContinueIntent, { passive: true });
  });
}

function disarmIntentListeners() {
  INTENT_EVENTS.forEach((type) => {
    window.removeEventListener(type, onContinueIntent);
  });
}

function onContinueIntent(event) {
  // 只按下 Shift / Ctrl 之类的修饰键不算"想继续"
  if (event.type === 'keydown' && ['Shift', 'Control', 'Alt', 'Meta'].includes(event.key)) {
    return;
  }
  resumeOpening();
}

function resumeOpening() {
  if (openingResumed || openingFinished) {
    return;
  }

  openingResumed = true;
  disarmIntentListeners();
  setOpeningHint(false);

  const playPromise = video.play();
  // 播不动就别把用户关在门外
  if (playPromise?.catch) {
    playPromise.catch(finishOpening);
  }
}

function pauseForIntent() {
  if (openingResumed || openingFinished) {
    return;
  }

  video.pause();
  setOpeningHint(true);
  armIntentListeners();
}

function onOpeningTimeUpdate() {
  if (openingResumed || openingFinished) {
    return;
  }

  if (video.currentTime >= OPENING_PAUSE_AT) {
    pauseForIntent();
  }
}

function finishOpening() {
  if (openingFinished) {
    return;
  }

  openingFinished = true;
  openingResumed = true;
  clearTimeout(openingFallbackTimer);
  disarmIntentListeners();
  video.removeEventListener('timeupdate', onOpeningTimeUpdate);
  setOpeningHint(false);

  document.body.style.overflow = '';
  scrollEffectsEnabled = true;
  cacheSectionTops();
  handleScroll();
}

document.body.style.overflow = 'hidden';
video.addEventListener('timeupdate', onOpeningTimeUpdate);
video.addEventListener('ended', finishOpening);
video.addEventListener('error', finishOpening);
openingFallbackTimer = setTimeout(finishOpening, OPENING_FALLBACK_MS);

if (prefersReducedMotion) {
  // 用户要求减少动效:跳过开场
  finishOpening();
} else {
  const introPlay = video.play();

  // 自动播放被浏览器拦下时,直接进入"等待继续"状态
  if (introPlay?.catch) {
    introPlay.catch(pauseForIntent);
  }
}







// console.log(document.querySelector('#mainsvg text'));

// text scroll ----------------

function updateOpacity(scrollY) {

  // console.log(scrollY);
  // Check scroll position for opacity
  const section0 = getSectionTop(0);
  const section1 = getSectionTop(1);
  const section2 = getSectionTop(2);
  const section3 = getSectionTop(3);
  const section10 = getSectionTop(10);

  everyThing.classList.toggle('visible', scrollY >= section0 && scrollY < section3 - 15);
  future.classList.toggle('visible', scrollY >= section0 && scrollY < section3 - 15);
  textSlider.classList.toggle('visible', scrollY >= section0 && scrollY < section3 - 15);

  // Check scroll position for text animation
  if (scrollY >= section2 && scrollY <= section3) {
    textIndex = 2;
  } else if (scrollY >= section1 && scrollY <= section2) {
    textIndex = 1;
  } else {
    textIndex = 0;
  }
  for (let i = 0; i < span.length; i++) {
    span[i].style.left = `${50 + i * 100 - textIndex * 100}%`;
  }


  // Check scroll position for part1Svg
  part1Svg.classList.toggle('visible', scrollY >= section3 && scrollY <= section10 + 200)
  timelineTitle.classList.toggle('visible', scrollY >= section3 && scrollY <= section10 + 200)
  timeLineSpiega.classList.toggle('visible', scrollY >= section3 && scrollY <= section10 + 100)
}

function updatePart2(scrollY) {
  if (scrollY >= getSectionTop(3)) {
    videoBox.style.opacity = 0
  } else {
    videoBox.style.opacity = 1
  }

  // 旧值 +700 / -710 是按 700px 的段高手调的。段高现在是 100vh,
  // 换成视口相对量:nuvola 图的可视区间 = 第 11 段之后一屏 ~ 第 12 段之前一屏。
  const viewportH = window.innerHeight;

  if (btnNuvola) {
    btnNuvola.classList.toggle(
      'visible',
      scrollY >= getSectionTop(11) + viewportH && scrollY <= getSectionTop(12) - viewportH
    )
  }

  if (!part2Images.length) {
    return;
  }

  // 原来是 10 段手写的 else-if,区间完全规律(第 i 张对应第 13+i 段),
  // 这里收成循环,顺便去掉写死的 600px 提前量。
  const firstImageLead = viewportH * 0.85;
  let activeIndex = -1;

  for (let i = 0; i < part2Images.length; i++) {
    const start = i === 0 ? getSectionTop(13) - firstImageLead : getSectionTop(13 + i);
    const end = getSectionTop(14 + i);

    if (scrollY >= start && scrollY <= end) {
      activeIndex = i;
      break;
    }
  }

  for (let i = 0; i < part2Images.length; i++) {
    part2Images[i].classList.toggle('visible', i === activeIndex);
  }
}

function handleScroll() {
  if (!scrollEffectsEnabled) {
    return;
  }

  updateOpacity(latestScrollY);
  updatePart2(latestScrollY);
}

function onScroll() {
  latestScrollY = window.scrollY;

  if (!ticking) {
    ticking = true;
    window.requestAnimationFrame(() => {
      ticking = false;
      handleScroll();
    });
  }
}

window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', () => {
  cacheSectionTops();
  handleScroll();
});

// ------------------

document.addEventListener('DOMContentLoaded', function () {
  // 获取图片元素
  const image1 = document.querySelector('.senzatesto');
  const image2 = document.querySelector('.contesto');

  if (btnNuvola) {
    btnNuvola.addEventListener('click', (d) => {
      d.preventDefault()
      image1.classList.toggle('visible');
      image2.classList.toggle('visible');
    })
  }
})













