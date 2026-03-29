/**
 * `schema-pilot analyze` command.
 *
 * Runs analysis and displays the safety report. Always exits with code 0.
 * For CI (exit code 1 on failure), use `schema-pilot check` instead.
 */

import ora from 'ora';
import { analyze } from '../../core/analyzer.js';
import { getReporter } from './shared.js';
import type { OutputFormat } from '../../types/index.js';

interface AnalyzeFlags {
  dir: string;
  format: string;
  all: boolean;
  dbUrl?: string;
  config?: string;
}

export async function analyzeCommand(flags: AnalyzeFlags): Promise<void> {
  const spinner = ora('Analyzing migrations...').start();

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
  } catch (error) {
    spinner.fail('Analysis failed');
    const message = error instanceof Error ? error.message : String(error);
    console.error(`\n  Error: ${message}\n`);
    process.exit(2);
  }
}
