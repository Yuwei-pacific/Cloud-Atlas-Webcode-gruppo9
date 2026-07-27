import { createSceneRegistry } from './scenes.js';
import { createSmoothScroll } from './smooth.js';
import { initTimeline } from './timeline.js';

const CloudAtlasScenes = createSceneRegistry();
const CloudAtlasSmooth = createSmoothScroll();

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
const sceneNav = document.querySelector('#sceneNav');
const sceneNavDots = Array.from(document.querySelectorAll('.sceneNav-dot'));
const jumpVeil = document.querySelector('#jumpVeil');
const desktopContent = document.querySelector('.desktop-content');
const connectionsGraphic = document.querySelector('.nuvola');

const JUMP_VEIL_FADE_MS = 420;   // 与 CSS .jumpVeil.fading 的过渡时长一致
const JUMP_VEIL_TOTAL_MS = JUMP_VEIL_FADE_MS + 280;

let jumpVeilTimer = 0;
let jumpVeilResetTimer = 0;
let latestScrollY = 0;
let ticking = false;
let scrollEffectsEnabled = false;
let textIndex = 0;
let CloudAtlasTimeline = null;

initTimeline(CloudAtlasScenes).then((controller) => {
  CloudAtlasTimeline = controller;
  controller.update(latestScrollY);
});

// 位置查询统一走 scenes.js，按 data-scene 名字而不是位置序号
function cacheSectionTops() {
  CloudAtlasScenes.refresh();
}

function sceneTop(name) {
  return CloudAtlasScenes.top(name);
}



function initializeLoadedLayout() {
  part1Svg.classList.remove('visible')
  timelineTitle.classList.remove('visible')
  timeLineSpiega.classList.remove('visible')
  cacheSectionTops();

  // 带 #timeline 之类的 hash 进站时直达该章节，否则回到顶部
  if (!jumpToHash(window.location.hash)) {
    CloudAtlasSmooth.jumpTo(0);
  }
}

if (document.readyState === 'complete') {
  initializeLoadedLayout();
} else {
  window.addEventListener('load', initializeLoadedLayout, { once: true });
}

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
  clearTimeout(window.__cloudAtlasBootFallback);
  disarmIntentListeners();
  video.removeEventListener('timeupdate', onOpeningTimeUpdate);
  setOpeningHint(false);

  // 走兜底(超时 / 播放被拒 / error)进来时，视频可能还停在开场标题那一帧——
  // 那是整段视频最亮的一帧，会和随后淡入的 FUTURE. PRESENT. PAST. 直接叠在一起。
  // 推到片尾帧，让视觉状态和正常播完时一致(片尾帧亮度已接近背景色)。
  video.pause();

  // 开场结束 = 视频退场。原来它一直留到 scrollY 到达 timeline-intro(2700)，
  // 于是整段简介文字都压在视频末帧上——末帧并不是纯背景色，有几道亮光带。
  // 这里直接淡出，之后不再出现(updatePart2 不再管它)。
  videoBox.style.opacity = '0';

  // 摘掉模块延迟期间的 CSS 兜底锁（见 BaseLayout.astro 的 is-booting）
  document.documentElement.classList.remove('is-booting');
  CloudAtlasSmooth.start();
  // 开场期间文档一直是锁住的，Lenis 记录的尺寸可能是那时的，重新量一次
  CloudAtlasSmooth.resize();
  scrollEffectsEnabled = true;
  cacheSectionTops();
  latestScrollY = window.scrollY;
  handleScroll();
  sceneNav?.classList.add('visible');
}

CloudAtlasSmooth.stop();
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
  const intro = sceneTop('intro');
  const synopsis1 = sceneTop('synopsis-1');
  const synopsis2 = sceneTop('synopsis-2');
  const timelineStart = sceneTop('timeline-intro');
  const timelineEnd = sceneTop('timeline-end');

  everyThing.classList.toggle('visible', scrollY >= intro && scrollY < timelineStart - 15);
  future.classList.toggle('visible', scrollY >= intro && scrollY < timelineStart - 15);
  textSlider.classList.toggle('visible', scrollY >= intro && scrollY < timelineStart - 15);

  // Check scroll position for text animation
  if (scrollY >= synopsis2 && scrollY <= timelineStart) {
    textIndex = 2;
  } else if (scrollY >= synopsis1 && scrollY <= synopsis2) {
    textIndex = 1;
  } else {
    textIndex = 0;
  }
  for (let i = 0; i < span.length; i++) {
    span[i].style.left = `${50 + i * 100 - textIndex * 100}%`;
  }


  // Check scroll position for part1Svg
  part1Svg.classList.toggle('visible', scrollY >= timelineStart && scrollY <= timelineEnd + 200)
  timelineTitle.classList.toggle('visible', scrollY >= timelineStart && scrollY <= timelineEnd + 200)
  timeLineSpiega.classList.toggle('visible', scrollY >= timelineStart && scrollY <= timelineEnd + 100)
}

// 十张插画的区间边界:第 i 张跨 EVOLUTION_SCENES[i] ~ [i+1]
const EVOLUTION_SCENES = [
  'evolution-1', 'evolution-2', 'evolution-3', 'evolution-4', 'evolution-5',
  'evolution-6', 'evolution-7', 'evolution-8', 'evolution-9', 'evolution-10',
  'evolution-end',
];

function updatePart2(scrollY) {
  // 视频的显隐已经交给开场逻辑(finishOpening 时一次性淡出)，
  // 这里不再按滚动位置反复把它设回 opacity 1。

  // 旧值 +700 / -710 是按 700px 的段高手调的。段高现在是 100vh,
  // 换成视口相对量:nuvola 图的可视区间 = connections 之后一屏 ~ evolution 之前一屏。
  const viewportH = window.innerHeight;

  if (btnNuvola && connectionsGraphic) {
    const graphicStart = connectionsGraphic.offsetTop;
    const graphicEnd = graphicStart + connectionsGraphic.offsetHeight - Math.min(viewportH * 0.25, 200);

    btnNuvola.classList.toggle(
      'visible',
      scrollY >= graphicStart && scrollY <= graphicEnd
    )
  }

  if (!part2Images.length) {
    return;
  }

  // 原来是 10 段手写的 else-if,区间完全规律,这里收成循环。
  const firstImageLead = viewportH * 0.85;
  let activeIndex = -1;

  for (let i = 0; i < part2Images.length; i++) {
    const start = i === 0
      ? sceneTop(EVOLUTION_SCENES[0]) - firstImageLead
      : sceneTop(EVOLUTION_SCENES[i]);
    const end = sceneTop(EVOLUTION_SCENES[i + 1]);

    // 左闭右开，理由同 timeline.js:锚点跳转会精确落在边界上，
    // 两端都闭时会稳定显示前一张图。最后一张用 <= 收尾。
    const isLast = i === part2Images.length - 1;

    if (scrollY >= start && (isLast ? scrollY <= end : scrollY < end)) {
      activeIndex = i;
      break;
    }
  }

  for (let i = 0; i < part2Images.length; i++) {
    part2Images[i].classList.toggle('visible', i === activeIndex);
  }
}

// ============================ 章节导航 ============================
// 跳转刻意用 behavior:'instant'。这个站有约 24000px 的滚动行程，
// 平滑滚过去会依次触发中间六个时间轴章节和十张插画的显隐，闪成一片。
// 瞬移到位后，目标图层靠既有的 CSS opacity 过渡自然淡入。

// 落地过场。瞬移本身没有中间态，但目标如果是 credits / connections /
// evolution 这类普通流内容，它们没有自己的 opacity 过渡，硬切会很突兀。
// 用一层同色遮罩统一处理:瞬移前盖上，落地后淡开。
// 盖上遮罩，并关掉所有图层过渡，让接下来的状态切换是瞬时的
function beginJump() {
  if (!jumpVeil || !scrollEffectsEnabled) {
    return false;
  }

  window.clearTimeout(jumpVeilTimer);
  window.clearTimeout(jumpVeilResetTimer);

  desktopContent?.classList.add('is-jumping');
  jumpVeil.classList.remove('fading');
  jumpVeil.style.opacity = '1';

  return true;
}

// 恢复过渡并把遮罩淡开
function endJump() {
  if (!jumpVeil) {
    return;
  }

  // 用 setTimeout 而不是 rAF:后台标签页里 rAF 不触发。
  // 这一小段延迟只是给遮罩一次绘制机会，状态切换本身已经同步做完了。
  jumpVeilTimer = window.setTimeout(() => {
    desktopContent?.classList.remove('is-jumping');
    jumpVeil.classList.add('fading');
    jumpVeil.style.opacity = '0';
  }, 32);

  // 兜底:CSS 过渡在标签页不渲染时不会推进，遮罩会卡在不透明状态把整页盖黑。
  // 到时间一律摘掉过渡并强制归零，保证它绝不可能停在中间。
  jumpVeilResetTimer = window.setTimeout(() => {
    desktopContent?.classList.remove('is-jumping');
    jumpVeil.classList.remove('fading');
    jumpVeil.style.opacity = '0';
  }, JUMP_VEIL_TOTAL_MS);
}

function jumpToScene(name, updateHash) {
  if (!CloudAtlasScenes.has(name)) {
    return false;
  }

  const veiled = beginJump();
  const top = CloudAtlasScenes.top(name);

  CloudAtlasSmooth.jumpTo(top);

  // 一律用目标值往下算，不读回 window.scrollY:
  // Lenis 对原生滚动位置的写入未必是同步的，读回来可能还是跳转前的旧值，
  // 那一帧就会按错误的位置算可见状态。
  latestScrollY = top;
  handleScroll();
  // 时间轴平时靠自己的 rAF 更新，会晚一帧;这里同步切，
  // 保证遮罩淡开时它已经是目标状态，不会补播离场动画。
  CloudAtlasTimeline?.update(top);
  updateSceneNav(top);

  if (veiled) {
    endJump();
  }

  if (updateHash) {
    const dot = sceneNavDots.find((item) => item.dataset.sceneTarget === name);

    if (dot) {
      history.replaceState(null, '', dot.getAttribute('href'));
    }
  }

  return true;
}

// 进站时 URL 上带 #timeline 之类则直达
function jumpToHash(hash) {
  if (!hash || hash.length < 2) {
    return false;
  }

  const dot = sceneNavDots.find((item) => item.getAttribute('href') === hash);

  return dot ? jumpToScene(dot.dataset.sceneTarget, false) : false;
}

function updateSceneNav(scrollY) {
  if (!sceneNavDots.length) {
    return;
  }

  // 找到当前滚动位置之前最后一个导航目标
  let activeIndex = 0;

  sceneNavDots.forEach((dot, index) => {
    if (scrollY >= CloudAtlasScenes.top(dot.dataset.sceneTarget) - 2) {
      activeIndex = index;
    }
  });

  sceneNavDots.forEach((dot, index) => {
    dot.classList.toggle('active', index === activeIndex);
    if (index === activeIndex) {
      dot.setAttribute('aria-current', 'location');
    } else {
      dot.removeAttribute('aria-current');
    }
  });
}

sceneNavDots.forEach((dot) => {
  dot.addEventListener('click', (event) => {
    event.preventDefault();
    jumpToScene(dot.dataset.sceneTarget, true);
  });
});

window.addEventListener('hashchange', () => {
  jumpToHash(window.location.hash);
});

function handleScroll() {
  if (!scrollEffectsEnabled) {
    return;
  }

  updateOpacity(latestScrollY);
  updatePart2(latestScrollY);
  updateSceneNav(latestScrollY);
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

const image1 = document.querySelector('.senzatesto');
const image2 = document.querySelector('.contesto');

if (btnNuvola && image1 && image2) {
  btnNuvola.addEventListener('click', () => {
    const showContext = !image2.classList.contains('visible');
    image1.classList.toggle('visible', !showContext);
    image2.classList.toggle('visible', showContext);
    btnNuvola.setAttribute('aria-pressed', String(showContext));
  });
}











