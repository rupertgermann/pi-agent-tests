import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, lstatSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync, gunzipSync } from 'node:zlib';
import { chromium } from 'playwright-core';
import { refreshInputs } from './inputs.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const requireFromGame = createRequire(new URL('../breakout/package.json', import.meta.url));
const git = (...args) => execFileSync('git', args, {cwd: root, encoding: 'utf8'});
const read = file => readFileSync(join(root, file), 'utf8');
const readJSON = (html, id) => JSON.parse(block(html, id));
const marker = id => new RegExp(`(<script id="${id}" type="[^"]+">)([\\s\\S]*?)(</script>)`);
const block = (html, id) => html.match(marker(id))[2];
const replace = (html, id, value) => html.replace(marker(id), (_, start, old, end) => start + value + end);
const json = value => JSON.stringify(value, null, 1).replaceAll('<', '\\u003c');

async function buildBreakout() {
  const { build } = requireFromGame('vite');
  const { output } = await build({
    configFile: join(root, 'breakout/vite.config.js'),
    build: { write: false },
    logLevel: 'error',
  });
  const html = output.find(asset => asset.fileName.endsWith('.html')).source;
  const js = output.find(asset => asset.type === 'chunk' && asset.isEntry);
  const model = output.find(asset => asset.fileName.endsWith('.glb'));
  const modelURL = 'data:model/gltf-binary;base64,' + Buffer.from(model.source).toString('base64');
  const bundle = js.code.replace(basename(model.fileName), modelURL).replaceAll('</script', '<\\/script');
  const page = html.replace(/<script type="module"[^>]+src="[^"]+"><\/script>/,
    () => `<script type="module">${bundle}</script>`);
  if (!page.includes(modelURL)) throw new Error('Failed to inline the AFTERGLOW bundle and GLB');
  return page;
}

function describe(file, html, metadata) {
  const id = 'demo-' + createHash('sha256').update(file).digest('hex').slice(0, 16);
  const stem = basename(file, extname(file));
  const nameFromPath = stem === 'index' && file.includes('/') ? basename(dirname(file)) : stem;
  const [project, agent, model, ...variants] = nameFromPath.split('--');
  const name = html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1]?.trim();
  return {
    id, file, project, title: name || project.replace(/[-_]/g, ' '),
    agent, model, variant: variants.join(' · ').replace(/-/g, ' '), ...metadata,
  };
}

// Only bundle pinned CDN files that the new gardens use. Reuse the report's r128 build.
const gardenScripts = new Map([
  ['https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js', 'three128/examples/js/controls/OrbitControls.js'],
  ['https://cdn.jsdelivr.net/npm/three@0.158.0/build/three.min.js', 'three158/build/three.min.js'],
]);

// Keep the load order and attributes of plain script and stylesheet tags in folder demos.
function bundlePage(file, files, readSource) {
  const localAsset = /(<(?:script\b[^>]*?\ssrc|link\b[^>]*?\shref)\s*=\s*)(["'])([^"'?#:]+?\.(js|css))(?:[?#][^"']*)?\2/gi;
  let html = readSource(file).replace(localAsset, (tag, start, quote, src, ext) => {
    if (src.startsWith('/')) return tag;
    const path = join(dirname(file), src);
    if (!files.includes(path)) return tag;
    const mime = ext.toLowerCase() === 'css' ? 'text/css' : 'text/javascript';
    const encoded = Buffer.from(readSource(path)).toString('base64');
    return start + quote + 'data:' + mime + ';charset=utf-8;base64,' + encoded + quote;
  });
  for (const [url, path] of gardenScripts) {
    if (!html.includes(url)) continue;
    const bytes = readFileSync(new URL('./node_modules/' + path, import.meta.url));
    html = html.replaceAll(url, 'data:text/javascript;base64,' + bytes.toString('base64'));
  }
  // Match the exact URLs and import map key used by the offline template.
  return html
    .replaceAll('https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js',
      'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js')
    .replaceAll('https://unpkg.com/three@0.160.0/', 'https://cdn.jsdelivr.net/npm/three@0.160.0/')
    .replace('"three/addons/":"https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/"',
      '"three/addons/": "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/"');
}

// Bundles the r160 addons a demo imports besides OrbitControls, following their relative imports.
// Relative imports become bare 'three/addons/' paths so each demo's import map resolves them offline.
const jsm = 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/';
function bundleAddons(html, addons) {
  const queue = [...html.matchAll(/from\s+['"]three\/addons\/([^'"]+)['"]/g)].map(match => match[1]);
  for (const path of queue) {
    if (path === 'controls/OrbitControls.js' || addons[path]) continue;
    const source = readFileSync(new URL('./node_modules/three160/examples/jsm/' + path, import.meta.url), 'utf8')
      .replace(/(from\s+['"])(\.{1,2}\/[^'"]+)/g, (_, start, relative) => {
        const target = join(dirname(path), relative);
        queue.push(target);
        return start + 'three/addons/' + target;
      });
    addons[path] = 'data:text/javascript;base64,' + Buffer.from(source).toString('base64');
  }
}

function imageURL(file) {
  const format = extname(file).slice(1).toLowerCase().replace(/^jpg$/, 'jpeg');
  return `data:image/${format};base64,${readFileSync(join(root,file)).toString('base64')}`;
}

function imageDemo(file) {
  const url = imageURL(file);
  return `<!doctype html><style>body{margin:0;background:#101522}img{width:100%;height:100vh;object-fit:contain;display:block}</style><img alt="Result" src="${url}">`;
}

// Only the supplied document is reachable. No file:// access, outbound requests or shared browser state.
async function preview(browser, html, id, archive, file) {
  const context = await browser.newContext({viewport:{width:1280,height:840}, serviceWorkers:'block'});
  try {
    const origin = 'https://preview.invalid/';
    const assets = new Map([
      ['https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', archive.three128],
      ['https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js', archive.three160],
      ['https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/OrbitControls.js', archive.controls],
    ]);
    await context.routeWebSocket('**/*', socket => socket.close());
    await context.route('**/*', route => {
      const url = route.request().url();
      if (url === origin) return route.fulfill({contentType:'text/html; charset=utf-8',body:html});
      const asset = assets.get(url) ?? (url.startsWith(jsm) ? archive.addons[url.slice(jsm.length)] : undefined);
      if (!asset) return route.abort();
      return route.fulfill({contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'},
        body:Buffer.from(asset.split(',')[1],'base64')});
    });
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    page.on('pageerror', err => console.warn(`Preview ${id}: ${err.message.slice(0, 150)}`));
    await page.goto(origin + ({city:'#s=12345',sakura:'#night'}[id] || ''));
    if (id === 'blender') await page.locator('#action').click();
    if (file.startsWith('city-explorer/city-explorer--pi--mistral-')) {
      if (await page.locator('#startBtn').count()) await page.locator('#startBtn').click();
      else await page.mouse.click(640, 420);
    }
    // Enter flight mode and turn toward the skyline in the two outward-facing runs.
    if (file.startsWith('city-explorer/city-explorer--pi--qwen4-')) {
      if (file.endsWith('--harbor-off.html')) {
        await page.locator('#start-btn').click();
        await page.mouse.move(110, 420);
        await page.mouse.down();
        await page.mouse.move(1157, 420, {steps: 6});
        await page.mouse.up();
      } else {
        await page.mouse.click(640, 420);
        if (file.endsWith('--original-high.html')) {
          await page.waitForFunction(() => document.pointerLockElement);
          await page.mouse.move(2068, 530, {steps: 6});
        } else if (file.endsWith('--original-off.html')) {
          // This demo starts between towers and climbs half a unit per frame.
          await page.keyboard.down('Space');
          await page.evaluate(async () => {
            for (let i = 0; i < 100; i++) await new Promise(requestAnimationFrame);
          });
          await page.keyboard.up('Space');
          await page.mouse.move(650, 437, {steps: 3});
        }
      }
    }
    if (html.includes('id="btnDay"') && html.includes('id="loader"')) {
      await page.locator('#loader').waitFor({state:'hidden'});
    }
    if (html.includes('id="loading"') && html.includes('id="dusk"')) {
      await page.locator('#loading').waitFor({state:'hidden',timeout:60000});
    }
    // Let Flash's opening camera move bring the island into view.
    const opening = html.includes('id="btnPetals"') && html.includes('camStart');
    // Qwen4's 10x garden glides in for 5.5 seconds.
    await page.waitForTimeout(html.includes('introT + dt / 5.5') ? 6500 : opening ? 4200 : id === 'sakura' ? 1600 : 750);
    // Software WebGL can spend over 15 seconds on a bloom frame.
    const bytes = await page.screenshot({type:'jpeg',quality:90,timeout:90000});
    return 'data:image/jpeg;base64,' + bytes.toString('base64');
  } finally {
    await context.close();
  }
}

const unpack = html => JSON.parse(gunzipSync(Buffer.from(block(html, 'archive'), 'base64')));

async function generate({files, readSource, date, template, browser, previous}) {
  const data = readJSON(template, 'report-data');
  const media = readJSON(template, 'previews');
  const archive = unpack(template);
  const cached = previous && {sources: unpack(previous).sources, media: readJSON(previous, 'previews')};
  const { sources } = archive;
  archive.addons = {};
  refreshInputs(data, files, readSource);
  data.date = date;
  data.demos = [];
  const existing = new Map(Object.entries(data.entries).map(([id,path]) => [path,id]));
  for (const file of files) {
    const image = /^(?:results?|benchmarks?)\/.+\.(?:png|webp|jpe?g|gif)$/i.test(file);
    if (!image && !/\.html?$/i.test(file)) continue;
    if (file === 'report.html') continue;
    let id = existing.get(file);
    const source = image ? imageDemo(file) : id === 'blender' ? await buildBreakout() : bundlePage(file, files, readSource);
    if (!id) {
      const demo = describe(file, source, data.metadata[file]);
      data.demos.push(demo);
      id = demo.id;
    }
    if (!image) bundleAddons(source, archive.addons);
    // Keep the exact frame reviewed for each Splash run, including the two visual failures.
    const screenshot = file.replace(/\.html?$/i, '.png');
    if (file.startsWith('voxel-pagoda-garden/glimmer-splash-m2-max/') && files.includes(screenshot)) {
      media[id] = imageURL(screenshot);
      sources[id] = source;
      continue;
    }
    if (sources[id] === source && media[id]) continue;
    if (cached?.sources[id] === source && cached.media[id]) {
      media[id] = cached.media[id];
    } else {
      console.log(`Capturing ${file}`);
      media[id] = await preview(browser, source, id, archive, file);
    }
    sources[id] = source;
  }
  delete data.metadata;
  data.manifest = [...Object.values(data.entries), ...data.demos.map(d => d.file), 'space-shooter.test.mjs'];
  let html = replace(template, 'report-data', json(data));
  html = replace(html, 'previews', json(media));
  html = replace(html, 'archive', gzipSync(JSON.stringify(archive),{level:9}).toString('base64'));
  console.log(`${Object.keys(media).length} previews, ${data.series.length} additional tables, ${data.briefs.length} additional prompts`);
  return html;
}

function inputs() {
  const files = git('ls-files', '-z').split('\0').filter(file =>
    file && !/^(?:report|docs\/agents)\//.test(file) &&
    !/(?:^|\/)(?:\.[^/]+|node_modules|dist|artifacts)\//.test(file) && lstatSync(join(root,file)).isFile());
  return {files, readSource:read, template:read('report.html'), date:process.env.REPORT_DATE || git('log','-1','--format=%cs').trim()};
}

async function main() {
  const browser = await chromium.launch({channel:'chrome', args:['--enable-unsafe-swiftshader']});
  try {
    const previous = process.env.REPORT_REUSE_PREVIEWS === '1' ? read('report/published/index.html') : undefined;
    const html = await generate({...inputs(), browser, previous});
    const dir = join(root, 'report/_site');
    mkdirSync(dir, {recursive:true});
    writeFileSync(join(dir,'index.html'), html);
    copyFileSync(join(root, 'report/og.jpg'), join(dir, 'og.jpg'));
  } finally {
    await browser.close();
  }
}

export { generate, inputs };
if (import.meta.main) await main();
