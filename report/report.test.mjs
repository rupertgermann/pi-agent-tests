import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { lexer } from 'marked';
import { parse } from 'csv-parse/sync';
import { chromium } from 'playwright-core';
import { generate, inputs } from './build.mjs';

function changeElapsedTime(markdown) {
  let heading;
  const table = lexer(markdown).find(token => {
    if (token.type === 'heading') heading = token.text;
    return heading === 'From prompt to finished HTML' && token.type === 'table' &&
      token.header.some(cell => cell.text === 'HTML bytes');
  });
  const column = name => table.header.findIndex(cell => cell.text === name);
  const off = table.rows.find(row => row[column('Version')].text === 'Off');
  const elapsed = off[column('Elapsed')].text;
  return markdown.replace(table.raw, () => table.raw.replace(elapsed, '99.123 s'));
}

test('the published page and a rebuild with new results work offline', async t => {
  const browser = await chromium.launch({channel:'chrome', args:['--enable-unsafe-swiftshader']});
  t.after(() => browser.close());
  const page = await browser.newPage({offline:true});
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const built = new URL('_site/index.html',import.meta.url);
  await page.goto(built.href);
  await page.waitForSelector('.card [data-open][href]');
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
  await page.getByRole('button',{name:'Dark mode'}).click();
  await page.reload();
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'light');
  assert.equal(await page.locator('#theme').getAttribute('aria-pressed'),'false');
  const {files, readSource, ...base} = inputs();
  const ids = await page.locator('.card [data-open]').evaluateAll(links => links.map(link => link.dataset.open));
  const reportData = await page.locator('#report-data').evaluate(e => JSON.parse(e.textContent));
  const expected = [...Object.keys(reportData.entries), ...reportData.demos.map(d => d.id)];
  assert.deepEqual([...ids].sort(), expected.sort());
  assert.equal(await page.locator('#demo-count').textContent(), String(ids.length));
  assert.equal(await page.locator('.card img').evaluateAll(imgs => imgs.filter(i => i.naturalWidth > 0).length), ids.length);
  assert.deepEqual(errors, []);

  const cards = page.locator('.card');
  assert.equal(await cards.locator('.model').count(), ids.length);
  const splash = page.locator('[data-group="splash"] .card img');
  assert.equal(await splash.count(), 14);
  assert(await splash.evaluateAll(images => images.every(img =>
    img.naturalWidth === 1280 && img.naturalHeight === 800 && img.src.startsWith('data:image/png;base64,'))));
  assert.equal(await page.locator('#splash-charts [data-compare]').count(), 6);
  assert.equal(await page.locator('#glimmer .downloads a[download]').count(), 5);
  await page.getByRole('link', {name:'Qwen4 at 64k and 120k on five engines →'}).click();
  await page.waitForURL('**#qwen4-context');
  const panel = page.locator('#qwen4-context');
  const measurement = panel.getByRole('combobox', {name:'Qwen4 measurement'});
  const {groups, prompts} = reportData.contextSpeed;
  assert.deepEqual(groups.map(g => g.engine), ['Splash','MLX-Serve','llama.cpp','qwen4-metal','Permalloy']);
  const downloadCsv = async name => {
    const link = panel.locator(`[download="${name}"]`);
    return parse(await link.evaluate(async a => (await fetch(a.href)).text()), {columns:true});
  };
  const decode = await downloadCsv('qwen4-context.csv');
  const prefill = await downloadCsv('qwen4-prefill.csv');
  assert.equal(decode.length, 45);
  assert.equal(prefill.length, 15);
  assert.deepEqual(decode.slice(0,36), parse(readSource('docs/benchmarks/qwen4-context.csv'), {columns:true}));
  assert(decode.every(r => r.context_window === '131072' && r.output_tokens === '512'));
  assert(prefill.every(r => r.output_tokens === '96' && (r.prompt === 'short' || r.cached_tokens === '0')));
  const prefillTable = panel.getByRole('table', {name:'Qwen4 prefill time on the first request'});
  const displayedPrefill = await prefillTable.locator('tbody tr').evaluateAll(rows =>
    rows.map(row => [...row.cells].map(cell => cell.textContent)));
  const expectedPrefill = groups.map(({engine}) => [engine, ...['short','long','120k'].map(key => {
    const row = prefill.find(r => r.engine === engine && r.prompt === key);
    return (Number(row.prefill_ms) / (key === 'short' ? 1 : 1000)).toFixed(1);
  })]);
  assert.deepEqual(displayedPrefill, expectedPrefill);
  const readme = lexer(readSource('README.md'));
  const readmeRows = heading => readme.find(t => t.type === 'table' && t.header[1]?.text === heading)
    .rows.map(row => row.map(c => c.text));
  assert.deepEqual(readmeRows('Short (ms)'), expectedPrefill);
  assert(prompts.long[1].content.endsWith(prompts.short[1].content));
  assert(prompts['120k'][1].content.endsWith(prompts.short[1].content));
  assert.deepEqual(await panel.locator('.legend .key').allTextContents(), ['Short prompt', '64k input', '120k input']);
  assert.equal(await panel.locator('[download]').count(), 3);
  const median = rates => [...rates].sort((a,b) => a-b)[1];
  assert.deepEqual(readmeRows('Short (tok/s)').map(row => row.slice(0,4)),
    groups.map(g => [g.engine, ...[g.short,g.long,g['120k']].map(rates => median(rates).toFixed(1))]));
  for (const run of ['median','1','2','3']) {
    await measurement.selectOption(run);
    const expectedRates = groups.flatMap(group => [group.short, group.long, group['120k']]).map(rates =>
      (run === 'median' ? median(rates) : rates[Number(run)-1]).toFixed(1));
    const visibleRates = await panel.locator('.paired-bars strong').evaluateAll(nodes =>
      nodes.map(node => node.lastChild.textContent));
    assert.deepEqual(visibleRates, expectedRates);
  }
  await panel.getByText('All runs and test conditions', {exact:true}).click();
  assert.equal(await panel.locator('details tbody tr').count(), 15);
  const changes = groups.map(g => {
    const delta = 100*(median(g['120k'])/median(g.long)-1);
    return (delta>0?'+':'')+delta.toFixed(1)+'%';
  });
  const displayedChanges = await panel.locator('details tbody tr:nth-child(3n) td:last-child').allTextContents();
  assert.deepEqual(displayedChanges, changes);
  await page.getByRole('link', {name:'Gallery', exact:true}).click();

  const gardenCards = page.locator('[data-group="gardens"] .card');
  assert.deepEqual(new Set(await gardenCards.locator('h3').allTextContents()), new Set(['Voxel Pagoda Garden']));
  assert.deepEqual(new Set(await gardenCards.locator('.thinking').allTextContents()),
    new Set(['Thinking Off', 'Thinking High', 'Thinking Low', 'Thinking Max']));
  const followUp = gardenCards.filter({hasText:'10x · 128k'});
  await followUp.getByRole('button', {name:'Prompt', exact:true}).click();
  assert.equal(await page.locator('dialog pre').textContent(), reportData.prompts.garden10x);
  await page.getByRole('button', {name:'Close', exact:true}).click();

  const cities = page.locator('[data-group="cities"]');
  await cities.getByRole('link', {name:/City results/}).click();
  await page.waitForURL('**#city-runs');
  const cityRows = page.locator('#city-runs tbody tr');
  assert.equal(await cityRows.count(), reportData.cityRuns.length);
  const timing = page.getByRole('combobox', {name:'City Explorer timing'});
  const shared = reportData.cityRuns.filter(r => ['Low','High'].includes(r.thinking));
  const bars = page.locator('#city-charts .paired-bars strong');
  assert.equal(await bars.count(), shared.length);
  for (const field of ['final','elapsed']) {
    await timing.selectOption(field);
    for (const [i, run] of shared.entries()) {
      assert((await bars.nth(i).textContent()).startsWith(run.model+' '+run[field]));
    }
  }
  for (const [i, run] of reportData.cityRuns.entries()) {
    const row = cityRows.nth(i);
    assert.equal(await row.locator('th').textContent(), [run.variant,run.thinking,run.model].join(' · '));
    assert.deepEqual((await row.locator('td').allTextContents()).slice(0,4),
      [run.result, run.elapsed, run.output, run.final]);
    await row.getByRole('button', {name:'Prompt'}).click();
    assert.equal(await page.locator('dialog pre').textContent(),
      run.variant === 'Original' ? reportData.prompts.city[2] : reportData.prompts.harbor);
    await page.getByRole('button', {name:'Close', exact:true}).click();
    if (run.file.endsWith('.txt')) {
      assert.equal(await row.locator('[data-still]').count(), 0);
      continue;
    }
    const id = reportData.demos.find(d => d.file === run.file).id;
    assert.equal(await row.locator('[data-still]').getAttribute('data-still'), id);
    const card = cities.locator(`[data-id="${id}"]`);
    assert.equal(await card.locator('.thinking').textContent(), 'Thinking '+run.thinking);
    assert((await card.locator('.model').textContent()).startsWith(run.model));
    const mate = reportData.cityRuns.find(other => other.variant === run.variant &&
      other.thinking === run.thinking && other.model !== run.model);
    const counterpart = mate && reportData.demos.find(d => d.file === mate.file);
    if (counterpart) {
      assert.equal(await card.locator('[data-compare]').getAttribute('data-compare'), [id,counterpart.id].join(','));
    }
  }
  for (const button of await page.locator('#city-runs [data-compare]').all()) {
    await button.click();
    const ids = await page.locator('dialog [data-pane]').evaluateAll(panes => panes.map(p => p.value));
    const [a,b] = ids.map(id => reportData.cityRuns.find(r => r.file === reportData.demos.find(d => d.id === id).file));
    assert.equal(a.variant, b.variant);
    assert.equal(a.thinking, b.thinking);
    assert.notEqual(a.model, b.model);
    await page.getByRole('button', {name:'Close', exact:true}).click();
  }
  await page.getByRole('link', {name:'Gallery', exact:true}).click();

  const mistral = page.locator('[data-group="mistral"]');
  const demos = reportData.demos.filter(d => d.project !== 'city-explorer' && d.model?.startsWith('Mistral 5 Nano'));
  assert.deepEqual(reportData.oxil.map(run => run.file).sort(), demos.map(d => d.file).sort());
  await mistral.getByRole('link', {name:/Test results/}).click();
  await page.waitForURL('**#oxil');
  const rows = page.locator('#oxil > .scroll tbody tr');
  assert.equal(await rows.count(), demos.length);
  for (const [i, run] of reportData.oxil.entries()) {
    const id = demos.find(d => d.file === run.file).id;
    const row = rows.nth(i);
    assert.equal(await row.locator('[data-still]').getAttribute('data-still'), id);
    assert.deepEqual((await row.locator('td').allTextContents()).slice(0,4),
      [run.result, run.elapsed, run.output, run.final]);
    await row.getByRole('button', {name:'Prompt'}).click();
    assert.equal(await page.locator('dialog pre').textContent(), reportData.prompts[run.key]);
    await page.getByRole('button', {name:'Close', exact:true}).click();
  }
  await page.getByRole('button', {name:'Compare gardens'}).click();
  assert.deepEqual(await page.locator('dialog [data-pane]').evaluateAll(panes => panes.map(p => p.value)),
    demos.filter(d => d.project.startsWith('voxel-pagoda-garden')).map(d => d.id));
  await page.getByRole('button', {name:'Close', exact:true}).click();
  await page.getByRole('link', {name:'Gallery', exact:true}).click();
  await page.getByRole('link', {name:'Hetzner results'}).click();
  await page.waitForURL('**#hetzner');
  const garden = page.locator('#hetzner');
  const runs = reportData.hetzner.rows;
  assert.equal(await garden.locator('tbody tr').count(), runs.length);
  for (const model of ['GLM 5.3 Max', 'GLM 5.3 Flash Max']) {
    const graph = garden.locator('.graph').filter({has: page.getByRole('heading', {name:model, exact:true})});
    for (const limit of ['32,768', '65,536']) {
      const row = runs.find(r => r[0] === model && r[1] === limit);
      assert(row, `Missing ${model} at ${limit}`);
      const bar = graph.locator('.run').filter({hasText:limit + ' limit'});
      assert.equal(await bar.locator('.pill').textContent(), row[2]);
      assert((await bar.innerText()).includes(row[3]));
    }
  }
  await garden.getByRole('link', {name:'View shared prompt'}).click();
  assert.equal(await page.locator('#prompt-garden pre').first().textContent(), reportData.prompts.garden);

  // Additions exist only in the test build, never in the published directory.
  const project = 'orbit-study--pi--test-model';
  const fixture = project + '/index.html';
  const docs = {
    [fixture]: '<title>Orbit study</title><link rel="stylesheet" href="style.css"><h1></h1><script src="./app.js"></script>',
    [project + '/style.css']: 'h1{color:teal}',
    [project + '/app.js']: 'document.querySelector("h1").textContent="Live fixture";',
    'benchmarks/throughput.csv': 'Provider,Tokens/s\n"One, Inc.",123.5',
    'results/timings.json': '[{"runtime":"Fast","ms":42}]',
    'README.md': readSource('README.md') + '\n\n## Animation speed\n\n| Demo | FPS | Duration |\n| --- | --- | --- |\n| Orbit | 60 | 2 s |\n',
    'PROMPTS.md': readSource('PROMPTS.md') + '\n\n## Orbit study\n\n```text\nDraw the orbit.\n```\n',
    'llama.cpp.md': '## New series\n\n| Test | Score |\n| --- | ---: |\n| </script> | 654 |\n\n' +
      changeElapsedTime(readSource('llama.cpp.md')),
  };
  // Reuse the published previews so the fixture rebuild only renders the new demo.
  const html = await generate({...base, template:readFileSync(built,'utf8'), browser, files:[...new Set([...files,...Object.keys(docs)])],
    readSource: file => docs[file] ?? readSource(file)});
  await page.route('https://report.invalid/', route => route.fulfill({contentType:'text/html; charset=utf-8',body:html}));
  await page.goto('https://report.invalid/');
  await page.waitForSelector('.card [data-open][href]');
  assert.equal(await page.locator('.card [data-open]').count(), ids.length+1);
  const card = page.locator('.card').filter({hasText:fixture});
  assert.equal(await card.locator('img').evaluate(i => i.naturalWidth),1280);
  assert.match(await card.textContent(), /Orbit study/);
  await card.getByRole('button',{name:/Compare/}).click();
  await page.getByRole('button',{name:'Live',exact:true}).click();
  const title = page.frameLocator('iframe').first().getByRole('heading', {name:'Live fixture'});
  assert.equal(await title.evaluate(el => getComputedStyle(el).color),'rgb(0, 128, 128)');
  await page.getByRole('button',{name:'Close',exact:true}).click();
  await page.getByRole('link',{name:'Metrics',exact:true}).click();
  await page.waitForSelector('#qwen4');
  assert.equal(await page.locator('#metrics details[open]').count(),0);
  const task = page.getByRole('combobox',{name:'Generation speed by task'});
  await task.selectOption('Python');
  const python = reportData.speed.find(([name,mode])=>name==='Python'&&mode==='High');
  assert.equal(await page.locator('#generation-speed .paired-bars strong').last().textContent(), 'Thinking High '+python[4].toFixed(1));
  assert.equal(await page.locator('#response-times select').inputValue(),'Median');
  await page.getByRole('button',{name:'Expand all details'}).click();
  assert.equal(await page.locator('#metrics details:not([open])').count(),0);
  const more = await page.locator('#additional').innerText();
  for (const text of ['New series','</script>','654','One, Inc.','123.5','Fast','42','Animation speed','FPS']) assert(more.includes(text), text);
  assert.match(await page.locator('#garden-times table').first().innerText(),/99\.123 s/);
  await page.getByRole('button',{name:'Collapse all details'}).click();
  await page.setViewportSize({width:390,height:844});
  await page.getByRole('combobox',{name:'Jump to benchmark'}).selectOption('#garden-times');
  await page.waitForURL('**/#garden-times');
  await page.getByText('Run times, tokens and cache use',{exact:true}).click();
  await page.locator('#garden-times table').first().waitFor({state:'visible'});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.getByRole('link',{name:'Prompts',exact:true}).click();
  const search = page.getByRole('searchbox',{name:'Search all prompts'});
  await search.fill('draw the ORBIT');
  assert.equal(await page.locator('#briefs .brief:visible pre').textContent(),'Draw the orbit.');
  await page.getByRole('button',{name:'Clear search'}).click();
  const browse = page.getByRole('combobox',{name:'Browse prompts'});
  await browse.selectOption('prompt-city');
  await page.locator('#prompt-city').waitFor();
  assert.deepEqual(await page.locator('#prompt-city pre').allTextContents(),
    [...reportData.prompts.city, reportData.prompts.harbor]);
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{
    writeText:async text=>{window.copied=text}
  }}));
  await browse.selectOption('tasks');
  await page.getByRole('button',{name:'Copy with data'}).click();
  const lines = await page.evaluate(()=>window.copied.split('\n'));
  assert.equal(lines.length,161);
  assert.equal(lines[0],reportData.taskPrompts[reportData.taskNames.indexOf('TypeScript')]);
  assert.equal(lines.at(-1),'ID 159: index 318');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);
  assert.equal(readFileSync(built,'utf8').includes('Live fixture'),false);
});
