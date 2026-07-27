import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

// Lenis 平滑滚动的适配层。
//
// 全站只有四处需要主动操作滚动(开场锁、开场解锁、导航跳转、进站回顶)，
// 都收在这里。将来要调参、换库或退回原生，只动这一个文件。
//
// 关键前提:Lenis 是"包着原生滚动"跑的，不是 transform 位移那一派，
// 所以 window.scrollY 始终是真值 —— updateOpacity / updatePart2 /
// updateTimeline 里那些 scrollY 阈值判断一行都不用改。
//
// Astro/Vite 将 Lenis 从 npm 依赖打包，不再依赖运行时 CDN 或全局变量。

export function createSmoothScroll() {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 用户要求减少动效时退回原生滚动，对外接口保持一致。
  if (prefersReducedMotion) {
    return {
      lenis: null,
      stop() {
        document.body.style.overflow = 'hidden';
      },
      start() {
        document.body.style.overflow = '';
      },
      jumpTo(top) {
        window.scrollTo({ top, behavior: 'instant' });
      },
      resize() { },
    };
  }

  const lenis = new Lenis({
    // 手感的主旋钮。越小越绵，越大越跟手。Lenis 默认 0.1。
    lerp: 0.085,
    smoothWheel: true,
    // 触摸端保持原生。这个站 1024px 以下本来就是"请用电脑访问"，
    // 而 syncTouch 在移动端容易和系统滚动打架。
    syncTouch: false,
    autoRaf: true,
    // 锚点由 CloudAtlus.js 自己拦截(要配遮罩和瞬移)，
    // 交给 Lenis 会变成双重处理。
    anchors: false,
  });

  return {
    lenis,

    stop() {
      lenis.stop();
    },

    start() {
      lenis.start();
    },

    // immediate:跳过缓动，直接到位(这个站的跳转是瞬移 + 遮罩过场)。
    // force:即使在 stop() 状态下也执行 —— 进站带 #timeline 时开场还锁着。
    // 必须走 lenis.scrollTo 而不是 window.scrollTo:后者只改原生位置，
    // Lenis 的内部 targetScroll 不变，下一帧会把页面拉回去。
    jumpTo(top) {
      lenis.scrollTo(top, { immediate: true, force: true });
    },

    resize() {
      lenis.resize();
    },
  };
}
