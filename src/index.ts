/**
 * SchemaPilot — AI-powered migration safety analysis for Prisma + PostgreSQL.
 *
 * Public API: import { analyze } from 'schema-pilot';
 */

export { analyze } from './core/analyzer.js';
export type {
  AnalysisReport,
  MigrationFile,
  ParsedStatement,
  Reporter,
  ReportSummary,
  Rule,
  RuleContext,
  RuleViolation,
  SchemaPilotConfig,
} from './types/index.js';
export { Severity, StatementType, AlterTableAction } from './types/index.js';
