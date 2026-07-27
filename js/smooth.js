// Lenis 平滑滚动的适配层。
//
// 全站只有四处需要主动操作滚动(开场锁、开场解锁、导航跳转、进站回顶)，
// 都收在这里。将来要调参、换库或退回原生，只动这一个文件。
//
// 关键前提:Lenis 是"包着原生滚动"跑的，不是 transform 位移那一派，
// 所以 window.scrollY 始终是真值 —— updateOpacity / updatePart2 /
// updateTimeline 里那些 scrollY 阈值判断一行都不用改。
//
// Lenis 和 Snap 由 index.html 的模块入口导入后挂到 window 上。
//
// ⚠️ 不要改回 lenis.min.js / lenis-snap.min.js 那套浏览器全局版。
// 两者都不是 IIFE 包裹的，压缩后的顶层辅助函数(t / e / i / s / n / o / r / a)
// 会直接落到全局互相覆盖:snap 的 t(处理 sticky、递归走 offsetParent)
// 会顶掉 lenis 的 t(clamp)，之后 new Lenis() 立刻抛
// "Cannot read properties of undefined (reading 'offsetParent')"，整站滚动全废。
// .mjs 版没有这个问题 —— 它们用 export，完全不碰全局。

const CloudAtlasSmooth = (() => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // CDN 没加载出来，或用户要求减少动效:退回原生滚动，对外接口保持一致
  if (typeof Lenis === 'undefined' || prefersReducedMotion) {
    if (typeof Lenis === 'undefined') {
      console.warn('[smooth] Lenis 未加载，回退到原生滚动');
    }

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

  // ------------------------------ 吸附 ------------------------------
  // 自由滚动，停下来之后吸附到最近的一屏。吸附点直接用 data-scene 的位置 ——
  // 每个 scene 本来就是一屏内容(六个时间轴章节、十张插画)，语义正好对上。

  const snap = typeof Snap === 'undefined' ? null : new Snap(lenis, {
    type: 'mandatory',
    // 停止滚动多久后开始吸附(ms)。太小会在减速途中打断，太大会显得迟钝。
    debounce: 260,
    duration: 0.8,
    easing: (t) => 1 - Math.pow(1 - t, 3),
  });

  // Snap.add() 返回的是取消函数，不是 id。重建时逐个调用即可。
  // Snap 没有对外的 resize()，所以视口变化时只能全部清掉重建。
  let snapRemovers = [];

  function buildSnapPoints() {
    if (!snap) {
      return;
    }

    snapRemovers.forEach((remove) => remove());
    snapRemovers = [];

    const viewportH = window.innerHeight;
    const points = new Set(
      Array.from(document.querySelectorAll('[data-scene]')).map((element) => element.offsetTop)
    );

    // scene 之间大多正好隔一屏，但 connections → evolution 中间夹着
    // 1600 多 px 的 nuvola 图。mandatory 模式下这段没有中间吸附点，
    // 停在图中央会被强行拽到两端之一 —— 那张图就没法看了。
    // 凡是间隔超过 1.4 屏的，按屏高补齐中间点。
    const sorted = [...points].sort((a, b) => a - b);

    for (let i = 0; i < sorted.length - 1; i += 1) {
      const gap = sorted[i + 1] - sorted[i];

      if (gap > viewportH * 1.4) {
        const steps = Math.max(2, Math.round(gap / viewportH));

        for (let s = 1; s < steps; s += 1) {
          points.add(Math.round(sorted[i] + (gap * s) / steps));
        }
      }
    }

    [...points]
      .sort((a, b) => a - b)
      .forEach((value) => snapRemovers.push(snap.add(value)));
  }

  buildSnapPoints();
  window.addEventListener('resize', buildSnapPoints, { passive: true });
  window.addEventListener('load', buildSnapPoints);

  return {
    lenis,
    snap,

    // 吸附点数量，调试用
    get snapCount() {
      return snapRemovers.length;
    },

    stop() {
      lenis.stop();
      snap?.stop();
    },

    start() {
      lenis.start();
      snap?.start();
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
      buildSnapPoints();
    },
  };
})();
