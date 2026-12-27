// Recreate the three Pi message arrays before Qwen4 applies its chat template.
// Run with Node.js 24 to export all three prompts as JSON.
const system = 'You are Qwen4-35B-A3B, a coding assistant.';
const task = 'Write a complete single-file HTML5 Canvas game in vanilla JavaScript. Build a playable asteroid dodging game with keyboard controls, particle explosions, scoring, increasing difficulty, pause and restart. Include all CSS and JS inline. Return only the full HTML code, no markdown.';

function flightLog(rows, padding) {
  let log = 'Background only. This synthetic flight log does not specify the game. Follow the task below the log.\nframe,x,y,vx,vy,radius\n';
  for (let i = 0; i < rows; i++) {
    log += [i, (37*i+17)%1280, (53*i+29)%720, i%13-6, i%17-8, 9+11*i%37].join(',') + '\n';
  }
  // Pad the templated input to exactly 65,536 or 122,880 tokens.
  return log + 'End of log.' + ' .'.repeat(padding) + '\n\n';
}

const messages = prefix => [{role:'system', content:system}, {role:'user', content:prefix + task}];
export const prompts = {
  short: messages(''),
  long: messages(flightLog(3332, 33)),
  '120k': messages(flightLog(6207, 14)),
};
if (import.meta.main) console.log(JSON.stringify(prompts, null, 2));
