/**
 * `schema-pilot check` command.
 *
 * CI-friendly: exits with code 1 if analysis fails (issues exceed threshold).
 * Exit codes:
 *   0 = passed (no issues above threshold)
 *   1 = failed (issues found above threshold)
 *   2 = error (analysis could not run)
 */

import ora from 'ora';
import { analyze } from '../../core/analyzer.js';
import { getReporter } from './shared.js';
import type { OutputFormat } from '../../types/index.js';

interface CheckFlags {
  dir: string;
  format: string;
  all: boolean;
  dbUrl?: string;
  config?: string;
}

export async function checkCommand(flags: CheckFlags): Promise<void> {
  const spinner = ora('Running migration safety check...').start();

  try {
    const report = await analyze({
      prismaDir: flags.dir,
      output: flags.format as OutputFormat,
      analyzeAll: flags.all,
      databaseUrl: flags.dbUrl,
    });

    spinner.stop();

    const reporter = getReporter(flags.format as OutputFormat);
    const output = reporter.render(report);
    console.log(output);

    if (!report.passed) {
      process.exit(1);
    }
  } catch (error) {
    spinner.fail('Check failed');
    const message = error instanceof Error ? error.message : String(error);
    console.error(`\n  Error: ${message}\n`);
    process.exit(2);
  }
}
