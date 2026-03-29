/**
 * JSON Reporter — outputs the analysis report as structured JSON.
 *
 * Used for: CI/CD pipelines, programmatic consumption, integrations.
 */

import type { AnalysisReport, Reporter } from '../types/index.js';

export const jsonReporter: Reporter = {
  render(report: AnalysisReport): string {
    const output = {
      passed: report.passed,
      timestamp: report.timestamp.toISOString(),
      migrationsAnalyzed: report.migrationsAnalyzed,
      statementsAnalyzed: report.statementsAnalyzed,
      summary: report.summary,
      violations: report.violations.map((v) => ({
        ruleId: v.ruleId,
        severity: v.severity,
        message: v.message,
        suggestion: v.suggestion,
        migrationName: v.migrationName,
        sql: v.statement.sql,
        tableName: v.statement.tableName,
        columnName: v.statement.columnName ?? null,
      })),
    };

    return JSON.stringify(output, null, 2);
  },
};
