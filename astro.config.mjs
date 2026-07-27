import { defineConfig } from 'astro/config';

export default defineConfig({
  output: 'static',

  // GitHub Pages 项目页部署在子路径下:
  //   https://yuwei-pacific.github.io/Cloud-Atlas-Webcode-gruppo9/
  // 不配 base 的话 Astro 生成的 /_astro/… 会指向域名根目录，全部 404。
  //
  // 注意:base 只管 Astro 自己生成的 URL 和 import.meta.env.BASE_URL，
  // public/ 下资源的字面路径(模板、CSS、JS 里手写的 /img/… )一律不改写，
  // 那些要自己拼 —— 见 src/lib/asset.js。
  site: 'https://yuwei-pacific.github.io',
  base: '/Cloud-Atlas-Webcode-gruppo9',
});
