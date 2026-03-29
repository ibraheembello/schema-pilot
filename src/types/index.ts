/**
 * Core type definitions for SchemaPilot.
 *
 * These types define the data contracts between all components:
 * Parser → Detector → Scorer → Reporter
 */

// ============================================
// SEVERITY
// ============================================

export enum Severity {
  /** Will cause data loss or extended downtime */
  CRITICAL = 'critical',
  /** Likely to cause issues in production */
  HIGH = 'high',
  /** Could cause issues under certain conditions */
  MEDIUM = 'medium',
  /** Minor concern, best practice suggestion */
  LOW = 'low',
  /** Informational, no action needed */
  INFO = 'info',
}

/** Ordered from most to least severe — used for comparisons */
export const SEVERITY_ORDER: readonly Severity[] = [
  Severity.CRITICAL,
  Severity.HIGH,
  Severity.MEDIUM,
  Severity.LOW,
  Severity.INFO,
] as const;

// ============================================
// SQL STATEMENT TYPES
// ============================================

export enum StatementType {
  CREATE_TABLE = 'CREATE_TABLE',
  ALTER_TABLE = 'ALTER_TABLE',
  DROP_TABLE = 'DROP_TABLE',
  CREATE_INDEX = 'CREATE_INDEX',
  DROP_INDEX = 'DROP_INDEX',
  CREATE_ENUM = 'CREATE_ENUM',
  ALTER_ENUM = 'ALTER_ENUM',
  RAW = 'RAW',
}

export enum AlterTableAction {
  ADD_COLUMN = 'ADD_COLUMN',
  DROP_COLUMN = 'DROP_COLUMN',
  ALTER_COLUMN = 'ALTER_COLUMN',
  RENAME_COLUMN = 'RENAME_COLUMN',
  RENAME_TABLE = 'RENAME_TABLE',
  ADD_CONSTRAINT = 'ADD_CONSTRAINT',
  DROP_CONSTRAINT = 'DROP_CONSTRAINT',
}

// ============================================
// PARSED MIGRATION
// ============================================

export interface MigrationFile {
  /** Directory name, e.g., "20240315120000_add_users_table" */
  name: string;
  /** Full filesystem path to the migration directory */
  dirPath: string;
  /** Full filesystem path to the migration.sql file */
  filePath: string;
  /** Raw SQL content */
  sql: string;
  /** Timestamp extracted from directory name */
  timestamp: string;
  /** Parsed SQL statements */
  statements: ParsedStatement[];
}

export interface ParsedStatement {
  /** What kind of SQL operation this is */
  type: StatementType;
  /** The original SQL text for this statement */
  sql: string;
  /** The primary table affected */
  tableName: string;
  /** For ALTER TABLE: what specific action (ADD_COLUMN, DROP_COLUMN, etc.) */
  action?: AlterTableAction;
  /** The column affected (if applicable) */
  columnName?: string;
  /** Column data type (if applicable) */
  dataType?: string;
  /** Whether the column has a NOT NULL constraint */
  isNotNull?: boolean;
  /** Whether the column has a DEFAULT value */
  hasDefault?: boolean;
  /** The default value expression (if present) */
  defaultValue?: string;
  /** For indexes: whether CONCURRENTLY was specified */
  isConcurrent?: boolean;
  /** For indexes: the index name */
  indexName?: string;
  /** Raw AST node from pg-query-parser for advanced analysis */
  rawNode: unknown;
}

// ============================================
// RULES
// ============================================

export interface Rule {
  /** Unique rule ID, e.g., "no-drop-column" */
  id: string;
  /** Human-readable name, e.g., "No Drop Column" */
  name: string;
  /** What this rule checks and why */
  description: string;
  /** Default severity if not overridden by config */
  defaultSeverity: Severity;
  /** Run the rule check against a parsed statement */
  check(statement: ParsedStatement, context: RuleContext): RuleViolation | null;
}

export interface RuleContext {
  /** The migration this statement belongs to */
  migration: MigrationFile;
  /** Resolved configuration */
  config: SchemaPilotConfig;
  /** All statements in the current migration (for cross-statement analysis) */
  allStatements: ParsedStatement[];
}

// ============================================
// VIOLATIONS
// ============================================

export interface RuleViolation {
  /** Which rule was violated */
  ruleId: string;
  /** Resolved severity (config can override rule default) */
  severity: Severity;
  /** Human-readable description of the issue */
  message: string;
  /** Actionable suggestion for how to fix */
  suggestion: string;
  /** The SQL statement that triggered the violation */
  statement: ParsedStatement;
  /** Which migration file this violation is in */
  migrationName: string;
  /** Additional context (estimated lock time, row count, etc.) */
  metadata?: Record<string, unknown>;
}

// ============================================
// ANALYSIS REPORT
// ============================================

export interface AnalysisReport {
  /** When the analysis was run */
  timestamp: Date;
  /** How many migration files were analyzed */
  migrationsAnalyzed: number;
  /** How many SQL statements were analyzed */
  statementsAnalyzed: number;
  /** All detected violations */
  violations: RuleViolation[];
  /** Aggregated counts by severity */
  summary: ReportSummary;
  /** false if any violation meets or exceeds the failure threshold */
  passed: boolean;
}

export interface ReportSummary {
  critical: number;
  high: number;
  medium: number;
  low: number;
  info: number;
  total: number;
}

// ============================================
// CONFIGURATION
// ============================================

export interface SchemaPilotConfig {
  /** Path to Prisma migrations directory. Default: "./prisma" */
  prismaDir: string;
  /** Override severity per rule. Set to 'off' to disable a rule. */
  rules: Record<string, Severity | 'off'>;
  /** Thresholds for analysis */
  thresholds: {
    /** Fail analysis if any violation meets or exceeds this severity */
    failSeverity: Severity;
  };
  /** Migration names to skip during analysis */
  ignore: string[];
  /** Output format */
  output: OutputFormat;
  /** Database URL for accurate pending migration detection (optional) */
  databaseUrl?: string;
  /** Analyze all migrations, not just pending */
  analyzeAll: boolean;
}

export type OutputFormat = 'terminal' | 'json' | 'markdown';

/** Default configuration values */
export const DEFAULT_CONFIG: SchemaPilotConfig = {
  prismaDir: './prisma',
  rules: {},
  thresholds: {
    failSeverity: Severity.HIGH,
  },
  ignore: [],
  output: 'terminal',
  analyzeAll: false,
};

// ============================================
// REPORTER
// ============================================

export interface Reporter {
  /** Render the analysis report to the target format */
  render(report: AnalysisReport): string;
}
