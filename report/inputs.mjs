import { createHash } from 'node:crypto';
import { prompts } from '../docs/benchmarks/qwen4-context.mjs';
import { parse } from 'csv-parse/sync';
import { lexer } from 'marked';
import { basename, extname } from 'node:path';

// Each custom chart has a named source. Unrecognized tables need no chart definition.
const charts = [
  ['sampling', 'Thinking Off and High', 'Pi mode|Temperature|Top P|Top K|Min P|Presence penalty|Repeat penalty'],
  ['speed', 'Generation speed over 128 tokens', 'Task|Thinking|No MTP|MTP 2|MTP 3'],
  ['times', 'Time to a complete answer', 'Task|Thinking|No MTP|MTP 2|MTP 3'],
  ['audit', 'TypeScript audit and the output limit', 'Configuration|Off, complete (tokens)|High, cutoff at 8,192|Visible answer at cutoff'],
  ['higher', 'TypeScript audit and the output limit', 'Configuration|Elapsed|Generated tokens|Tokens/s|Result'],
  ['early', 'Earlier measurements with Thinking Off', 'Task|Input tokens|No MTP|MTP 2|MTP 3'],
  ['gardens', 'From prompt to finished HTML', 'Version|Elapsed|New input|Output|Total excluding cache|Cache reads|Output tokens/s|HTML bytes'],
  ['finalReply', "From prompt through Pi's final reply", 'Version|Elapsed|New input|Output|Total excluding cache|Cache reads'],
  ['builds', 'Qwen3.8 build and cache comparison', 'Mean tokens/s|Runs|Homebrew b10964|b13171'],
];

const projects = new Map([
  ['Solar System', ['solar']], ['Solar System 2', ['orbit']], ['AFTERGLOW', ['arcade', 'blender']],
  ['City Explorer Harbor', ['harbor']], ['City Explorer setup', ['citySetup']],
  ['Sakura Sanctuary', ['garden']], ['Voxel Pagoda Garden Ultra', ['ultra']],
  ['Voxel Pagoda Garden 10x', ['garden10x']],
  ['Space Shooter', ['shooter']],
]);

const plain = cell => cell.text.replace(/\*\*|`/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
const number = text => Number(text.replaceAll(',', '').replace(/ s$/, ''));

function value(text, sample) {
  if (typeof sample === 'string') return text;
  if (Array.isArray(sample)) {
    const match = text.match(/^([\d.]+) s \(([\d,]+)\)$/);
    if (match) return match.slice(1).map(number);
  } else if (text && Number.isFinite(number(text))) return number(text);
  throw new Error(`Unexpected measurement "${text}"`);
}

// Keep the original chart order even when someone sorts a table or adds a new column.
function updateChart(data, chart, table) {
  const [key, title, schema] = chart;
  const columns = schema.split('|').map(name => table.headers.indexOf(name));
  const rows = table.rows.map(row => columns.map(i => row[i]));
  const labels = ['speed', 'times'].includes(key) ? 2 : 1;
  const keyOf = row => row.slice(0, labels).join('|').replace(/(?<=\d),(?=\d)/g, '');
  const index = new Map(rows.map(row => [keyOf(row), row]));
  data[key] = data[key].map(sample => {
    const row = index.get(keyOf(sample));
    if (!row) throw new Error(`${title}: missing ${keyOf(sample)}`);
    return row.map((text, i) => value(text, sample[i]));
  });
  // Expose the entire extended table alongside the focused chart.
  return rows.length !== data[key].length || columns.length !== table.headers.length;
}

function readMarkdown(file, text, data, remaining) {
  let heading = basename(file, extname(file));
  const prompts = new Map();
  if (file === 'llama.cpp.md') {
    // The later audit is a single check in the budget notes, outside the MTP tables.
    const note = text.split(/\n\s*\n/).find(p => p.includes('160-row TypeScript audit') && p.includes('max_tokens')) ?? '';
    const limit = note.match(/max_tokens:\s*([\d,]+)/)?.[1];
    const context = note.match(/With (\d+k) and High/)?.[1];
    const output = note.match(/([\d,]+) output tokens/)?.[1];
    data.auditFollowUp = limit && context && output ? {context, limit:number(limit), output:number(output)} : null;
    const tasks = [...text.matchAll(/^\d+\. \*\*(.+?)\*\* — (.+)$/gm)];
    if (tasks.length) {
      data.taskNames = tasks.map(([, title]) => title);
      data.taskPrompts = tasks.map(([, title, prompt]) =>
        title === 'Git in German' ? data.taskPrompts[1] : prompt);
    }
    data.localRates = [...text.matchAll(/^--> ([\d.]+) tokens\/s/gm)].map(m => Number(m[1]));
  }
  for (const token of lexer(text)) {
    if (token.type === 'heading') heading = plain(token);
    if (file === 'PROMPTS.md' && token.type === 'code' && ['text', 'plaintext', ''].includes(token.lang ?? '')) {
      if (!prompts.has(heading)) prompts.set(heading, []);
      prompts.get(heading).push(token.text);
    }
    if (token.type !== 'table') continue;
    const headers = token.header.map(plain);
    const rows = token.rows.map(row => row.map(plain));
    const table = {file, title: heading, headers, rows};
    if (file === 'llama.cpp.md') {
      const chart = [...remaining].find(([, title, schema]) =>
        title === heading && schema.split('|').every(name => headers.includes(name)));
      if (chart) {
        remaining.delete(chart);
        if (!updateChart(data, chart, table)) continue;
      } else if (headers.includes('Why this setting') || ['Component', 'Launcher option'].includes(headers[0])) continue;
    }
    if (file === 'README.md') {
      if (heading === 'Qwen4 with 64k and 120k input tokens' && headers[0] === 'Engine') continue;
      if (headers[0] === 'Garden run' && headers.includes('Static voxels')) {
        token.rows.forEach(([demo], i) => {
          const file = demo.tokens.find(t => t.type === 'link')?.href;
          if (!data.metadata[file]) return;
          const cell = name => rows[i][headers.indexOf(name)];
          data.metadata[file].comparison = {
            elapsed: cell('Elapsed to last file change'), output: cell('Output tokens'), voxels: cell('Static voxels'),
          };
        });
      }
      if (heading === 'Mistral 5 Nano on OXIL' && headers[0] === 'Test') {
        data.oxil = token.rows.map(([demo, prompt], i) => {
          const file = demo.tokens.find(t => t.type === 'link').href;
          const anchor = prompt.tokens.find(t => t.type === 'link').href.split('#')[1];
          const key = [...projects].find(([title]) => title.toLowerCase().replaceAll(' ', '-') === anchor)?.[1][0];
          if (!key) throw new Error(`Unknown OXIL prompt: ${anchor}`);
          const [name, task, result, elapsed, output, final] = rows[i];
          return {file, key, name, task, result, elapsed, output, final};
        });
        continue;
      }
      if (heading === 'Local Qwen4 and Mistral 5 Nano' && headers[0] === 'Brief') {
        data.cityRuns = token.rows.map(([demo], i) => {
          const file = demo.tokens.find(t => t.type === 'link')?.href;
          const [variant, model, thinking, limit, result, elapsed, output, final] = rows[i];
          const key = {Original:'city', Harbor:'harbor'}[variant];
          if (!key) throw new Error(`Unknown City Explorer brief: ${variant}`);
          if (!['Qwen4','Mistral 5 Nano'].includes(model)) throw new Error(`Unknown City Explorer model: ${model}`);
          return {file, key, model, variant, thinking, limit, result, elapsed, output, final};
        });
        continue;
      }
      if (heading === 'Hetzner and local Qwen4' && headers[0] === 'Model and run') {
        const demos = token.rows.map(([model]) => model.tokens.find(t => t.type === 'link')?.href ?? null);
        data.hetzner = { ...table, demos };
        continue;
      }
      if (headers.slice(0, 3).join('|') === 'Demo|Agent or app|Model') {
        for (const [i, [link, agent, model, provider, date]] of token.rows.entries()) {
          const path = link.tokens.find(t => t.type === 'link')?.href;
          if (!path || !agent || !model) continue;
          const metadata = {
            title: plain(link), agent: plain(agent), model: plain(model),
            provider: provider && plain(provider), date: date && plain(date),
          };
          const timings = ['Pi time', 'Output tokens', 'Elapsed'];
          if (timings.every(name => headers.includes(name))) {
            metadata.timings = timings.map(name => [name, rows[i][headers.indexOf(name)]]);
          }
          data.metadata[path.replace(/^\.\//, '')] = metadata;
        }
        continue;
      }
      if (heading === 'Voxel Pagoda Garden Ultra' && headers.includes('Scene detail') &&
          headers.includes('Thinking High') && headers.includes('Ultra')) {
        const label = headers.indexOf('Scene detail');
        const high = headers.indexOf('Thinking High');
        const ultra = headers.indexOf('Ultra');
        data.scene = Object.fromEntries(rows.map(row => [row[label], [row[high], row[ultra]]]));
        if (rows.length === 5 && headers.length === 3) continue;
      }
      if (heading === 'Controls' || (!headers[0] && ['Comparing the solar demos','Voxel Pagoda Garden'].includes(heading))) continue;
      if (heading === 'Garden generation time and token usage' && headers[0].startsWith('From prompt ')) continue;
    }
    if (file === 'PROMPTS.md' && ['Project', 'Session start (UTC)'].includes(headers[0])) continue;
    data.series.push(table);
  }
  for (const [title, blocks] of prompts) {
    if (title === 'City Explorer') {
      data.prompts.city = blocks;
      continue;
    }
    const ids = projects.get(title) ?? [];
    for (const [i, body] of blocks.entries()) {
      if (ids[i]) data.prompts[ids[i]] = body;
      else data.briefs.push({title, body});
    }
  }
}

function readRecords(file, text) {
  const title = basename(file, extname(file)).replace(/[-_]/g, ' ');
  if (/\.csv$/i.test(file)) {
    const [headers, ...rows] = parse(text, {bom: true, skip_empty_lines: true});
    if (!headers?.length) throw new Error(`Empty CSV: ${file}`);
    return {file, title, headers, rows};
  }
  const json = JSON.parse(text);
  const records = Array.isArray(json) ? json : json.results ?? json.benchmarks ?? [json];
  if (!Array.isArray(records) || records.some(r => !r || Array.isArray(r) || typeof r !== 'object')) {
    throw new Error(`Expected an array of benchmark records in ${file}`);
  }
  const headers = [...new Set(records.flatMap(Object.keys))];
  const rows = records.map(record => headers.map(key => {
    const v = Object.hasOwn(record, key) ? record[key] : null;
    return v == null ? '–' : typeof v === 'string' ? v : JSON.stringify(v);
  }));
  return {file, title, headers, rows};
}

function readContextSpeed(read) {
  const load = path => parse(read('docs/benchmarks/' + path), {columns:true, skip_empty_lines:true});
  const rows = load('qwen4-context.csv');
  const warmups = load('qwen4-metal/reference-warmups.csv');
  // The separate short test with a 64k window is outside the comparison.
  for (const sample of load('qwen4-metal/samples.csv')) {
    if (sample.context_window === '65536' && sample.prompt === 'short') continue;
    if (sample.engine !== 'qwen4-metal' || sample.context_window !== '131072' || sample.thinking !== 'high') {
      throw new Error('Unexpected qwen4-metal configuration');
    }
    (sample.run === '0' ? warmups : rows).push(sample);
  }
  const hashes = Object.fromEntries(Object.entries(prompts).map(([key, messages]) =>
    [key, createHash('sha256').update(JSON.stringify(messages)).digest('hex').slice(0, 16)]));
  const engines = ['Splash', 'MLX-Serve', 'llama.cpp', 'qwen4-metal', 'Permalloy'];
  if (rows.length !== 45 || warmups.length !== 15) throw new Error('Expected 45 Qwen4 runs and 15 warm-ups');
  const positive = n => Number.isFinite(Number(n)) && Number(n) > 0;
  const groups = engines.map(engine => {
    const inputTokens = {short:engine === 'qwen4-metal' ? '97' : '', long:'65536', '120k':'122880'};
    const group = {engine, prefillMs:{}};
    for (const [prompt, tokens] of Object.entries(inputTokens)) {
      const matches = r => r.engine === engine && r.prompt === prompt &&
        r.prompt_hash === hashes[prompt] && r.input_tokens === tokens;
      const warmup = warmups.find(matches);
      if (!warmup || warmup.output_tokens !== '96' || warmup.cached_tokens !== (tokens ? '0' : '') ||
          !positive(warmup.prefill_ms)) {
        throw new Error(`Invalid Qwen4 warm-up for ${engine}, ${prompt}`);
      }
      group.prefillMs[prompt] = Number(warmup.prefill_ms);
      group[prompt] = [1, 2, 3].map(run => {
        const row = rows.find(r => matches(r) && Number(r.run) === run);
        if (!row || row.context_window !== '131072' || row.thinking !== 'high' ||
            row.output_tokens !== '512' || !positive(row.tokens_per_second)) {
          throw new Error(`Invalid Qwen4 measurement for ${engine}, ${prompt}, run ${run}`);
        }
        return Number(row.tokens_per_second);
      });
    }
    return group;
  });
  const median = group => [...group['120k']].sort((a,b) => a-b)[1];
  groups.sort((a,b) => median(b) - median(a));
  // Export only the common numeric fields, engine names, prompt keys and hashes.
  function csv(records, columns) {
    return [columns.join(','), ...records.map(r => columns.map(key => r[key]).join(','))].join('\n') + '\n';
  }
  return {groups, prompts, csv:csv(rows, Object.keys(rows[0])),
    prefillCsv:csv(warmups, ['engine','prompt','input_tokens','cached_tokens','output_tokens','prefill_ms','prompt_hash'])};
}

export function refreshInputs(data, files, read) {
  data.series = [];
  data.contextSpeed = readContextSpeed(read);
  // Keep the five raw CSVs available in the offline report without rendering hundreds of rows.
  data.glimmerFiles = files.filter(file =>
    /^docs\/benchmarks\/muse-glimmer-(api|dflash|pi)\.csv$/.test(file) ||
    /^voxel-pagoda-garden\/glimmer-splash-m2-max\/(garden|turns)\.csv$/.test(file)
  ).map(file => ({name: basename(file), text: read(file)}));
  delete data.hetzner;
  delete data.oxil;
  delete data.cityRuns;
  data.briefs = [];
  data.metadata = Object.create(null);
  const remaining = new Set(charts);
  for (const file of files) {
    if (/^(?:[^/]+|(?:benchmarks?|results?)\/.+)\.md$/i.test(file) && file !== 'AGENTS.md') {
      readMarkdown(file, read(file), data, remaining);
    } else if (/^(?:(?:benchmarks?|results?)\/.+|[^/]*(?:benchmark|result)[^/]*)\.(csv|json)$/i.test(file)) {
      data.series.push(readRecords(file, read(file)));
    }
  }
  if (remaining.size) throw new Error(`Missing chart sources in llama.cpp.md: ${[...remaining].map(c => c[1]).join(', ')}`);
  for (const {file, key} of data.oxil ?? []) {
    if (!files.includes(file) || !data.prompts[key]) throw new Error(`Missing OXIL demo or prompt: ${file}`);
  }
  for (const {file, key} of data.cityRuns ?? []) {
    if (!files.includes(file) || !data.prompts[key] || !data.prompts.citySetup) {
      throw new Error(`Missing City Explorer demo or prompt: ${file}`);
    }
  }
  data.models = JSON.parse(read('breakout/assets/models.json')).assets;
  data.test = read('space-shooter.test.mjs');
}
