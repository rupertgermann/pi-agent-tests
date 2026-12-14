import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseEnv } from 'node:util';

const config = join(import.meta.dirname, 'models.json');
const profile = JSON.parse(readFileSync(config, 'utf8'));
const models = profile.providers.hetzner.models.map(m => m.id);
const selected = process.argv.slice(2);
const launchPi = selected[0] === '--pi';
const requested = launchPi ? [selected[1]] : selected;
if (requested.some(id => !models.includes(id))) {
  console.log('Usage: node hetzner/run.mjs [model ...]\n       node hetzner/run.mjs --pi model [pi options ...]\nAvailable models:', models.join(', '));
  process.exit(selected[0] === '--help' ? 0 : 1);
}

function readToken() {
  const path = join(import.meta.dirname, '../.env');
  if (!existsSync(path)) return;
  const file = readFileSync(path, 'utf8').trim();
  // Also accept the original single-line "# <token>" file.
  return parseEnv(file).HETZNER_INFERENCE_TOKEN || file.match(/^#\s*(\S+)$/)?.[1];
}

const token = process.env.HETZNER_INFERENCE_TOKEN || readToken();
if (!token) throw new Error('Set HETZNER_INFERENCE_TOKEN in .env or the environment.');

const flags = ['--offline', '--no-session', '--no-approve', '--no-extensions',
  '--no-skills', '--no-context-files', '--no-prompt-templates', '--provider', 'hetzner'];

// Use the garden response budget for free-form prompts. Keep the smoke test small.
if (launchPi) {
  const dir = mkdtempSync(join(tmpdir(), 'pi-hetzner-'));
  try {
    const provider = profile.providers.hetzner;
    provider.compat.supportsReasoningEffort = true;
    for (const model of provider.models) {
      model.reasoning = true;
      model.maxTokens = 65536;
    }
    // Both GLMs exhausted the original 32,768-token budget at Max.
    const defaultThinkingLevel = selected[1].startsWith('zai-org/') ? 'low' : 'high';
    writeFileSync(join(dir, 'settings.json'), JSON.stringify({ defaultThinkingLevel }));
    writeFileSync(join(dir, 'models.json'), JSON.stringify(profile));
    const result = spawnSync('pi', [...flags, '--model', ...selected.slice(1)], {
      stdio: 'inherit',
      env: { ...process.env, PI_CODING_AGENT_DIR: dir, HETZNER_INFERENCE_TOKEN: token },
    });
    if (result.error) throw result.error;
    process.exitCode = result.status ?? 1;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  process.exit();
}

const source = 'export const sum = (a, b) => a - b;\n';
const prompt = 'Use read on sum.js, then use edit to fix the arithmetic bug. Change only the operator. Reply with just FIXED.';

function run(id, cwd) {
  copyFileSync(config, join(cwd, 'models.json'));
  writeFileSync(join(cwd, 'settings.json'), JSON.stringify({ retry: { enabled: false } }));
  const file = join(cwd, 'sum.js');
  writeFileSync(file, source);

  const result = spawnSync('pi', [
    ...flags, '--tools', 'read,edit',
    '-e', join(import.meta.dirname, 'guard.mjs'),
    '--mode', 'json', '--model', id, '-p', prompt,
  ], {
    cwd, encoding: 'utf8', timeout: 60_000, maxBuffer: 8_000_000,
    env: { PATH: process.env.PATH, HOME: cwd, PI_CODING_AGENT_DIR: cwd, HETZNER_INFERENCE_TOKEN: token },
  });
  if (result.error) throw result.error;
  const events = result.stdout.split('\n').filter(Boolean).map(line => JSON.parse(line));
  const turns = events.filter(e => e.type === 'turn_end').map(e => e.message);
  const last = turns.at(-1);
  if (result.status !== 0 || last?.stopReason !== 'stop') {
    throw new Error(last?.errorMessage || result.stderr || last?.stopReason || 'Pi did not finish');
  }
  if (turns.some(m => m.model !== id || m.provider !== 'hetzner')) throw new Error('Unexpected model');
  const tools = events.filter(e => e.type === 'tool_execution_end' && !e.isError).map(e => e.toolName);
  if (tools[0] !== 'read' || !tools.includes('edit')) throw new Error('Expected read followed by edit');
  if (readFileSync(file, 'utf8') !== source.replace('-', '+')) throw new Error('Incorrect edit');
  const reply = last.content.filter(c => c.type === 'text').map(c => c.text).join('').trim();
  if (reply !== 'FIXED') throw new Error(`Edit passed, expected FIXED but received ${JSON.stringify(reply)}`);
  return turns.reduce((sum, m) => sum + m.usage.totalTokens, 0);
}

for (const id of selected.length ? selected : models) {
  const cwd = mkdtempSync(join(tmpdir(), 'pi-hetzner-'));
  const start = performance.now();
  try {
    const tokens = run(id, cwd);
    console.log(`PASS ${id}  ${((performance.now() - start) / 1000).toFixed(2)} s  ${tokens} tokens`);
  } catch (error) {
    console.error(`FAIL ${id}  ${error.message.replaceAll(token, '[redacted]').slice(0, 300)}`);
    process.exitCode = 1;
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}
