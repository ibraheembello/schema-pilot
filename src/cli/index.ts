#!/usr/bin/env node

/**
 * SchemaPilot CLI — entry point.
 *
 * Commands:
 *   analyze  — Analyze pending migrations and show safety report
 *   check    — CI-friendly: exits with code 1 if issues found
 *   init     — Generate a .schemapilotrc.json config file
 */

import { Command } from 'commander';
import { analyzeCommand } from './commands/analyze.command.js';
import { checkCommand } from './commands/check.command.js';
import { initCommand } from './commands/init.command.js';

const program = new Command();

program
  .name('schema-pilot')
  .description('AI-powered migration safety analysis for Prisma + PostgreSQL')
  .version('0.1.0');

program
  .command('analyze')
  .description('Analyze pending migrations and display a safety report')
  .option('-d, --dir <path>', 'Path to Prisma directory', './prisma')
  .option('-f, --format <type>', 'Output format: terminal, json, markdown', 'terminal')
  .option('--all', 'Analyze all migrations, not just pending', false)
  .option('--db-url <url>', 'Database URL for accurate pending detection')
  .option('-c, --config <path>', 'Path to config file')
  .action(analyzeCommand);

program
  .command('check')
  .description('CI-friendly analysis — exits with code 1 if issues exceed threshold')
  .option('-d, --dir <path>', 'Path to Prisma directory', './prisma')
  .option('-f, --format <type>', 'Output format: terminal, json, markdown', 'terminal')
  .option('--all', 'Analyze all migrations, not just pending', false)
  .option('--db-url <url>', 'Database URL for accurate pending detection')
  .option('-c, --config <path>', 'Path to config file')
  .action(checkCommand);

program
  .command('init')
  .description('Generate a .schemapilotrc.json config file in the current directory')
  .option('--force', 'Overwrite existing config file', false)
  .action(initCommand);

program.parse();
