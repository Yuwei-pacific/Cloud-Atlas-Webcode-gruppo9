import * as d3 from 'd3';
import { asset } from '../lib/asset.js';

export function initTimeline(scenes) {
const svg = d3.select('#mainsvg')
// svg.attr() 返回字符串，先转成数字，后面所有算式都按数值走
const myHeight = Number(svg.attr('height'));
const myWidth = Number(svg.attr('width'));

const pie = d3
  .pie()
  .sort(null)
  .value((d) => d.second);

// 声明圆环函数
const arcPath = d3.arc().innerRadius(75).outerRadius(100);

// 外部圆环函数
const outPath = d3.arc().innerRadius(75).outerRadius(115);

// 六个篇章的全部差异集中在这一张表里。
// slot  : 圆圈在 9 等分横轴上的位置
// side  : 时间轴展开时向左还是向右分离
// chapter: 对应 CSV 里的 chapter 值，也就是饼图扇形的 .chapter-N 类名
// titleFont / highlightFont: 原代码里这两处写法本就不同
//   （标题带 ', serif' 回退，高亮不带），这里如实保留，不改观感。
const CHAPTERS = [
  {
    key: 'primo', slot: 1, side: 'left', chapter: '1',
    year: '1849', name: 'Adam Ewing',
    titleFont: 'IM Fell DW Pica', highlightFont: 'IM Fell DW Pica',
    title: ['THE PACIFIC DIARY', 'OF ADAM EWING'],
  },
  {
    key: 'secondo', slot: 2, side: 'left', chapter: '2',
    year: '1936', name: 'Robert Frobisher',
    titleFont: "'Lancelot', serif", highlightFont: 'Lancelot',
    title: ['THE LETTERS', 'FROM ZEDELGHEM'],
  },
  {
    key: 'terzo', slot: 3, side: 'left', chapter: '3',
    year: '1973', name: 'Luisa Rey',
    titleFont: "'Patua One', serif", highlightFont: 'Patua One',
    title: ['HALF LIVES: THE FIRST', 'LUISA REY MYSTERY'],
  },
  {
    key: 'quarto', slot: 6, side: 'right', chapter: '4',
    year: '2012', name: 'Timothy Cavendish',
    titleFont: 'Libre Franklin', highlightFont: 'Libre Franklin',
    title: ['GHASTLY ORDEAL OF', 'TIMOTHY CAVENDISH'],
  },
  {
    key: 'quinto', slot: 7, side: 'right', chapter: '5',
    year: '2144', name: 'SONMI-451',
    titleFont: 'Orbitron', highlightFont: 'Orbitron',
    title: ['THE REVELATION', 'OF SONMI-451'],
  },
  {
    key: 'sesto', slot: 8, side: 'right', chapter: '6',
    year: '2321', name: 'Zachry',
    titleFont: 'Nova Mono', highlightFont: 'Nova Mono',
    title: ['SLOOSHA’S CROSSING', 'AND EVERYTHING AFTER'],
  },
];

// 1. 绘制饼图
// 走 asset():这是 public/ 下的文件，写死 '/data/…' 在子路径部署时会 404，
// 而失败只表现为控制台一行错 + 整个 Film Timeline 章节空白，很难查。
return d3.csv(asset('data/timelineCloudAtlus.csv')).then((data) => {
  // 声明颜色组
  const colorSet = [
    "#cddbb7",
    "#779cc1",
    "#dbbcc8",
    "#e7cf8e",
    "#dfe8ee",
    "#c1c2d7"
  ];

  // 为数据调用d3.pie()生成器
  const arcData = pie(data);

  // 声明颜色比例尺
  const color = d3
    .scaleOrdinal()
    .domain(data.map((d) => d.chapter))
    .range(colorSet);


  // ---------------------------- 六个篇章的圆圈与文字 ----------------------------
  // 原来是 primo / secondo / … 六段复制粘贴的 append，共约 200 行。

  CHAPTERS.forEach((ch) => {
    const cx = (myWidth / 9) * ch.slot;
    const cy = myHeight / 2;

    svg
      .append("circle")
      .attr("class", `${ch.key}C ${ch.side}`)
      .attr("cx", cx)
      .attr("cy", cy)
      .attr("r", 60)
      .attr("fill", "none")
      .attr("stroke", "#F2E8CF")
      .attr("stroke-width", 0.5);

    svg
      .append("text")
      .attr("class", `${ch.key}C ${ch.side} years`)
      .attr("text-anchor", "middle")
      .attr("x", cx)
      .attr("y", cy - 10)
      .attr("dy", "0.35em") // 垂直偏移，使文本垂直居中
      .attr("font-size", 30)
      .text(ch.year)
      .attr("fill", "#F2E8CF");

    svg
      .append("text")
      .attr("class", `${ch.key}C ${ch.side} name`)
      .attr("text-anchor", "middle")
      .attr("x", cx)
      .attr("y", cy + 15)
      .attr("dy", "0.35em") // 垂直偏移，使文本垂直居中
      .attr("font-size", 10)
      .text(ch.name)
      .attr("fill", "#F2E8CF");
  });


  // ----------------------------------- 中心 -----------------------------------

  svg
    .append("circle")
    .attr("cx", myWidth / 2)
    .attr("cy", myHeight / 2)
    .attr("r", 105)
    .attr("fill", "none")
    .attr("stroke", "#F2E8CF")

  // 绘制扇形
  svg
    .append("g")
    .selectAll("path")
    .data(arcData)
    .join("path")
    .attr("class", (d) => `chapter-${d.data.chapter}`)
    .attr("transform", `translate(${myWidth / 2},${myHeight / 2})`)
    .attr("d", arcPath)
    .attr("fill", (d) => color(d.data.chapter))
    .attr('opacity', 0.5)


  // --------------------------------- start 标记 --------------------------------

  svg.append('path')
    .attr('d', `M${myWidth / 2} 105 V 60 H ${myWidth / 2 + 60}`)
    .attr('fill', 'none')
    .attr('stroke', '#F2E8CF')

  svg.append('text')
    .attr('text-anchor', 'middle')  // 居中对齐
    .attr('dominant-baseline', 'middle')
    .attr('x', myWidth / 2 + 79)
    .attr('y', 60)
    .text('>>>> start')
    .style('font-family', 'Brand')
    .style('font-size', '12px ')
    .attr('fill', '#F2E8CF');


  // ------------------------------ 中心的篇章标题 -------------------------------
  // 每章两行，原来同样是六段复制粘贴。
  // 注意:原 primo 的两行额外带了内联 transition: opacity 1s，其余五章没有，
  // 现在统一交给 CSS 的 .svgContainer svg text 管，六章淡入速度一致。

  CHAPTERS.forEach((ch) => {
    ch.title.forEach((line, lineIndex) => {
      svg.append('text')
        .attr('class', `${ch.key}-Title`)
        .attr('text-anchor', 'middle')  // 居中对齐
        .attr('dominant-baseline', 'middle')
        .attr('x', myWidth / 2)
        .attr('y', myHeight / 2 + (lineIndex === 0 ? -10 : 10))
        .style('font-size', '12px ')
        .style('opacity', 0)
        .attr('fill', '#F2E8CF')
        .style('font-family', ch.titleFont)
        .text(line);
    });
  });


  // ================================ 滚动联动 ==================================
  // 原实现:6 + 1 共七个各自独立的 window scroll 监听器，全部未节流，
  // 且每次回调都直接读 page[n].offsetTop（强制同步重排）再写样式，
  // 一个 scroll 事件要触发 14 次重排，实测单次约 1.15ms。
  //
  // 现在:一个 rAF 节流的处理函数 + 缓存的段落位置 + 状态变化才写 DOM。

  // 篇章对应的 DOM / d3 选集只取一次，避免每帧重新查询
  const chapterNodes = CHAPTERS.map((ch) => ({
    circle: svg.select(`circle.${ch.key}C`).node(),
    texts: svg.selectAll(`text.${ch.key}C`).nodes(),
    arcs: svg.selectAll(`.chapter-${ch.chapter}`),
    titles: svg.selectAll(`.${ch.key}-Title`),
  }));

  let timelineTicking = false;
  let activeChapter = null;   // null = 尚未初始化，保证首帧一定会写一次
  let isSpread = null;

  function refreshTimelineTops() {
    scenes.refresh();
  }

  function getTop(name) {
    return scenes.top(name);
  }

  function setSpread(spread) {
    if (spread === isSpread) {
      return;
    }

    isSpread = spread;
    const offset = spread ? 30 : 0;
    svg.selectAll('.left').attr('transform', `translate(${-offset}, 0)`);
    svg.selectAll('.right').attr('transform', `translate(${offset}, 0)`);
  }

  function setActiveChapter(next) {
    if (next === activeChapter) {
      return;
    }

    activeChapter = next;

    CHAPTERS.forEach((ch, index) => {
      const node = chapterNodes[index];
      const on = index === next;

      if (node.circle) {
        node.circle.style.fill = on ? '#F2E8CF' : '#15181E';
      }

      node.texts.forEach((text) => {
        // cssText 会清空其它内联样式，所以 fill 必须写在它后面
        text.style.cssText = on
          ? `font-family: ${ch.highlightFont};`
          : 'font-family: helvetica; font-style: normal;';
        text.style.fill = on ? '#15181E' : '#F2E8CF';
      });

      node.arcs.attr('d', on ? outPath : arcPath).attr('opacity', on ? 1 : 0.5);
      node.titles.style('opacity', on ? 1 : 0);
    });
  }

  // 六章各自的区间边界:第 i 章跨 CHAPTER_SCENES[i] ~ [i+1]
  const CHAPTER_SCENES = [
    'timeline-ch1', 'timeline-ch2', 'timeline-ch3',
    'timeline-ch4', 'timeline-ch5', 'timeline-ch6',
    'timeline-end',
  ];

  // scrollYOverride:导航跳转时由调用方传入目标位置。
  // Lenis 写入原生滚动未必同步，那一刻读 window.scrollY 可能拿到旧值。
  function updateTimeline(scrollYOverride) {
    const scrollY = Number.isFinite(scrollYOverride) ? scrollYOverride : window.scrollY;
    // Smooth scrolling can settle on a fractional pixel near a scene boundary.
    // A one-pixel tolerance keeps that position inside its intended interval.
    const position = scrollY + 1;

    setSpread(position >= getTop('timeline-ch1') && position <= getTop('timeline-end') + 1);

    let next = -1;
    for (let index = 0; index < CHAPTERS.length; index += 1) {
      // 左闭右开。两端都闭的话，正好落在边界上时前一章会先命中并 break，
      // 平时滚动一闪而过看不出来，但锚点跳转是精确落点，会稳定错位一章。
      if (position >= getTop(CHAPTER_SCENES[index]) && position < getTop(CHAPTER_SCENES[index + 1])) {
        next = index;
        break;
      }
    }

    setActiveChapter(next);
  }

  function onTimelineScroll() {
    if (timelineTicking) {
      return;
    }

    timelineTicking = true;
    requestAnimationFrame(() => {
      timelineTicking = false;
      updateTimeline();
    });
  }

  function onTimelineResize() {
    refreshTimelineTops();
    updateTimeline();
  }

  // 监听器在这里注册（而不是文件末尾）：CSV 是异步的，
  // 原来在外层注册意味着数据到达前滚动会拿到 null 圆圈并抛错。
  window.addEventListener('scroll', onTimelineScroll, { passive: true });
  window.addEventListener('resize', onTimelineResize, { passive: true });
  window.addEventListener('load', onTimelineResize);

  refreshTimelineTops();
  updateTimeline();

  return {
    update: updateTimeline,
    destroy() {
      window.removeEventListener('scroll', onTimelineScroll);
      window.removeEventListener('resize', onTimelineResize);
      window.removeEventListener('load', onTimelineResize);
    },
  };

}).catch((error) => {
  console.error(`时间轴数据 ${asset('data/timelineCloudAtlus.csv')} 加载失败，图表未绘制:`, error);
  return {
    update() {},
    destroy() {},
  };
});
}
