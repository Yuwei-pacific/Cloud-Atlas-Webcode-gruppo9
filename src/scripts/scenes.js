// 滚动位置的唯一真相来源。
//
// 改造前:各处直接写 getSectionTop(4 + index) 这样的位置序号——
// 段落唯一的身份就是"在 HTML 里排第几"，往中间插一个 div，
// 时间轴的六章高亮、十张插画、nuvola 按钮会同时错位且不报错。
//
// 现在:每个 .scrollSection 带 data-scene 名字，全部按名字引用。

export function createSceneRegistry() {
  let tops = {};
  let names = [];

  function refresh() {
    tops = {};
    names = [];

    document.querySelectorAll('[data-scene]').forEach((element) => {
      const name = element.dataset.scene;
      tops[name] = element.offsetTop;
      names.push(name);
    });
  }

  // 返回 Infinity 而不是 0:名字写错时区间判断会整体失败，
  // 而不是从 scrollY 0 起就意外成立，问题更容易被发现。
  function top(name) {
    const value = tops[name];

    if (value === undefined) {
      console.warn(`[scenes] 未知的 scene 名: "${name}"`);
      return Infinity;
    }

    return value;
  }

  function has(name) {
    return tops[name] !== undefined;
  }

  // 给定滚动位置，返回它落在哪一个 scene 上（用于导航高亮）
  function currentAt(scrollY) {
    let current = names[0];

    for (const name of names) {
      if (scrollY >= tops[name] - 1) {
        current = name;
      } else {
        break;
      }
    }

    return current;
  }

  return {
    refresh,
    top,
    has,
    currentAt,
    get names() {
      return names;
    },
  };
}
