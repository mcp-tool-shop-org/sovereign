/**
 * Sovereign · pure CLI argument parser & validator
 *
 * Separated from bin/sovereign.js so callers and fuzz/property tests can
 * exercise argument parsing without spawning a browser process.
 */

export const KNOWN_FLAGS = new Set([
  '--print', '--start', '--path',
  '--quiet', '-q', '--debug',
  '--version', '-v', '--help', '-h',
]);

/**
 * Parse CLI arguments into a structured command descriptor.
 * Preserves Sovereign exit-code semantics:
 *   0  valid command (--help, --version, or target launch / --path)
 *   1  user error (E_UNKNOWN_FLAG)
 *
 * @param {string[]} argv
 * @returns {{
 *   ok: boolean,
 *   quiet: boolean,
 *   debug: boolean,
 *   action?: 'help' | 'version' | 'path' | 'open',
 *   targetKey?: 'game' | 'print' | 'start',
 *   error?: { code: string, message: string, hint: string, retryable: boolean },
 *   exitCode?: number,
 * }}
 */
export function parseCliArgs(argv = []) {
  const raw = Array.isArray(argv) ? argv : [];
  const args = raw.filter((a) => typeof a === 'string');

  const quiet = args.includes('--quiet') || args.includes('-q');
  const debug = args.includes('--debug');

  if (args.includes('--help') || args.includes('-h')) {
    return { ok: true, quiet, debug, action: 'help' };
  }
  if (args.includes('--version') || args.includes('-v')) {
    return { ok: true, quiet, debug, action: 'version' };
  }

  for (const a of args) {
    if (a.startsWith('-') && !KNOWN_FLAGS.has(a)) {
      return {
        ok: false,
        quiet,
        debug,
        exitCode: 1,
        error: {
          code: 'E_UNKNOWN_FLAG',
          message: `Unknown flag: ${a}`,
          hint: 'Run `sovereign --help` for the flag list.',
          retryable: false,
        },
      };
    }
  }

  let targetKey = 'game';
  if (args.includes('--print')) targetKey = 'print';
  else if (args.includes('--start')) targetKey = 'start';

  if (args.includes('--path')) {
    return { ok: true, quiet, debug, action: 'path', targetKey };
  }

  return { ok: true, quiet, debug, action: 'open', targetKey };
}
