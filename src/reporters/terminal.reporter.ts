/**
 * Terminal Reporter — renders the analysis report with colors and formatting.
 *
 * Output style inspired by ESLint: clean, scannable, professional.
 */

import chalk from 'chalk';
import boxen from 'boxen';
import type { AnalysisReport, Reporter, RuleViolation } from '../types/index.js';
import { Severity } from '../types/index.js';

const SEVERITY_ICONS: Record<Severity, string> = {
  [Severity.CRITICAL]: chalk.red.bold('CRITICAL'),
  [Severity.HIGH]: chalk.red('HIGH'),
  [Severity.MEDIUM]: chalk.yellow('MEDIUM'),
  [Severity.LOW]: chalk.blue('LOW'),
  [Severity.INFO]: chalk.gray('INFO'),
};

const SEVERITY_COLORS: Record<Severity, (text: string) => string> = {
  [Severity.CRITICAL]: chalk.red.bold,
  [Severity.HIGH]: chalk.red,
  [Severity.MEDIUM]: chalk.yellow,
  [Severity.LOW]: chalk.blue,
  [Severity.INFO]: chalk.gray,
};

export const terminalReporter: Reporter = {
  render(report: AnalysisReport): string {
    const lines: string[] = [];

    // Header
    lines.push('');
    lines.push(chalk.bold.white(' Schema Pilot — Migration Safety Report'));
    lines.push(chalk.gray(` ${report.migrationsAnalyzed} migration(s), ${report.statementsAnalyzed} statement(s) analyzed`));
    lines.push('');

    if (report.violations.length === 0) {
      lines.push(
        boxen(chalk.green.bold(' All clear! No issues detected.'), {
          padding: { top: 0, bottom: 0, left: 1, right: 1 },
          borderColor: 'green',
          borderStyle: 'round',
        }),
      );
      lines.push('');
      return lines.join('\n');
    }

    // Group violations by migration
    const grouped = groupByMigration(report.violations);

    for (const [migrationName, violations] of Object.entries(grouped)) {
      lines.push(chalk.underline.white(` ${migrationName}`));
      lines.push('');

      for (const violation of violations) {
        lines.push(formatViolation(violation));
        lines.push('');
      }
    }

    // Summary
    lines.push(formatSummary(report));
    lines.push('');

    return lines.join('\n');
  },
};

function formatViolation(violation: RuleViolation): string {
  const lines: string[] = [];
  const color = SEVERITY_COLORS[violation.severity];
  const icon = SEVERITY_ICONS[violation.severity];

  lines.push(`  ${icon}  ${color(violation.message)}`);
  lines.push(chalk.gray(`         Rule: ${violation.ruleId}`));
  lines.push('');
  lines.push(chalk.cyan('         Suggestion:'));

  const suggestionLines = violation.suggestion.split('\n');
  for (const line of suggestionLines) {
    lines.push(chalk.gray(`         ${line}`));
  }

  // Show the SQL snippet
  const sqlPreview = violation.statement.sql.trim().substring(0, 120);
  lines.push('');
  lines.push(chalk.gray(`         SQL: ${sqlPreview}${violation.statement.sql.length > 120 ? '...' : ''}`));

  return lines.join('\n');
}

function formatSummary(report: AnalysisReport): string {
  const { summary, passed } = report;

  const parts: string[] = [];
  if (summary.critical > 0) parts.push(chalk.red.bold(`${summary.critical} critical`));
  if (summary.high > 0) parts.push(chalk.red(`${summary.high} high`));
  if (summary.medium > 0) parts.push(chalk.yellow(`${summary.medium} medium`));
  if (summary.low > 0) parts.push(chalk.blue(`${summary.low} low`));
  if (summary.info > 0) parts.push(chalk.gray(`${summary.info} info`));

  const countsLine = parts.join(', ');
  const statusLine = passed
    ? chalk.green.bold('PASSED')
    : chalk.red.bold('FAILED');

  const content = ` ${statusLine}  ${countsLine} (${summary.total} total)`;

  return boxen(content, {
    padding: { top: 0, bottom: 0, left: 1, right: 1 },
    borderColor: passed ? 'green' : 'red',
    borderStyle: 'round',
  });
}

function groupByMigration(violations: RuleViolation[]): Record<string, RuleViolation[]> {
  const grouped: Record<string, RuleViolation[]> = {};

  for (const violation of violations) {
    const key = violation.migrationName;
    if (!grouped[key]) {
      grouped[key] = [];
    }
    grouped[key].push(violation);
  }

  return grouped;
}
