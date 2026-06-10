const path = require('path');
const { execFile } = require('child_process');

const runScript = (scriptName, input, fallback) =>
  new Promise((resolve) => {
    const pythonBin = process.env.PYTHON_BIN || 'python';
    const scriptsPath = process.env.ML_SCRIPTS_PATH || './ml';
    const scriptPath = path.resolve(process.cwd(), scriptsPath, scriptName);

    execFile(pythonBin, [scriptPath, String(input || '').slice(0, 5000)], { timeout: 15000 }, (error, stdout) => {
      if (error) return resolve(fallback);
      resolve(stdout.trim() || fallback);
    });
  });

exports.detectCategory = (content) => runScript('categorize.py', content, 'Uncategorized');
exports.moderateComment = (text) => runScript('moderate.py', text, 'safe');
