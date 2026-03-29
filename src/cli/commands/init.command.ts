/**
 * `schema-pilot init` command.
 *
 * Generates a .schemapilotrc.json config file in the current directory
 * with sensible defaults.
 */

import { writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import chalk from 'chalk';

interface InitFlags {
  force: boolean;
}

const DEFAULT_CONFIG = {
  prismaDir: './prisma',
  rules: {
    'no-drop-column': 'critical',
    'no-drop-table': 'critical',
    'no-not-null-without-default': 'high',
    'no-change-column-type': 'high',
    'no-rename-table': 'high',
    'no-varchar-resize-down': 'high',
    'no-index-not-concurrently': 'medium',
    'no-drop-index': 'medium',
  },
  thresholds: {
    failSeverity: 'high',
  },
  ignore: [],
  output: 'terminal',
};

export async function initCommand(flags: InitFlags): Promise<void> {
  const configPath = resolve('.schemapilotrc.json');

  if (existsSync(configPath) && !flags.force) {
    console.log(
      chalk.yellow(`\n  Config file already exists: ${configPath}`),
    );
    console.log(chalk.gray('  Use --force to overwrite.\n'));
    return;
  }

  const content = JSON.stringify(DEFAULT_CONFIG, null, 2) + '\n';

  await writeFile(configPath, content, 'utf-8');

  console.log(chalk.green(`\n  Created: ${configPath}`));
  console.log(chalk.gray('  Edit this file to customize rule severities and settings.\n'));
}
