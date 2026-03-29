/**
 * Shared utilities for CLI commands.
 */

import type { OutputFormat, Reporter } from '../../types/index.js';
import { terminalReporter } from '../../reporters/terminal.reporter.js';
import { jsonReporter } from '../../reporters/json.reporter.js';
import { markdownReporter } from '../../reporters/markdown.reporter.js';

const REPORTERS: Record<OutputFormat, Reporter> = {
  terminal: terminalReporter,
  json: jsonReporter,
  markdown: markdownReporter,
};

export function getReporter(format: OutputFormat): Reporter {
  const reporter = REPORTERS[format];

  if (!reporter) {
    throw new Error(
      `Unknown output format: "${format}". Valid options: ${Object.keys(REPORTERS).join(', ')}`,
    );
  }

  return reporter;
}
