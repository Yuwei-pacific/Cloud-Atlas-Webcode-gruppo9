// public/ 目录下的资源不会被 Astro 的 base 配置自动改写 —— 不管路径写在
// .astro 模板、CSS 还是 JS 字符串里，Astro 都原样输出。部署到子路径
// (GitHub Pages 项目页)时这些绝对路径会全部 404。
//
// 所有指向 public/ 的引用都走这个函数。
// BASE_URL 在根部署时是 '/'，配了 base 时是 '/Cloud-Atlas-Webcode-gruppo9/'，
// 所以两种部署方式下都正确，不需要因为换平台再改一遍。

export function asset(path) {
  const base = import.meta.env.BASE_URL;
  const clean = String(path).replace(/^\/+/, '');

  return base.endsWith('/') ? `${base}${clean}` : `${base}/${clean}`;
}
