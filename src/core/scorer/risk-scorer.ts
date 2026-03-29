/**
 * Risk Scorer — aggregates violations into a final AnalysisReport.
 *
 * Determines pass/fail based on configured severity threshold.
 */

import type {
  AnalysisReport,
  MigrationFile,
  ReportSummary,
  RuleViolation,
  SchemaPilotConfig,
} from '../../types/index.js';
import { Severity, SEVERITY_ORDER } from '../../types/index.js';

export function scoreReport(
  migrations: MigrationFile[],
  violations: RuleViolation[],
  config: SchemaPilotConfig,
): AnalysisReport {
  const summary = buildSummary(violations);
  const passed = checkPassed(violations, config.thresholds.failSeverity);

  const totalStatements = migrations.reduce(
    (sum, migration) => sum + migration.statements.length,
    0,
  );

  return {
    timestamp: new Date(),
    migrationsAnalyzed: migrations.length,
    statementsAnalyzed: totalStatements,
    violations: sortViolationsBySeverity(violations),
    summary,
    passed,
  };
}

function buildSummary(violations: RuleViolation[]): ReportSummary {
  const summary: ReportSummary = {
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
    info: 0,
    total: violations.length,
  };

  for (const violation of violations) {
    switch (violation.severity) {
      case Severity.CRITICAL:
        summary.critical++;
        break;
      case Severity.HIGH:
        summary.high++;
        break;
      case Severity.MEDIUM:
        summary.medium++;
        break;
      case Severity.LOW:
        summary.low++;
        break;
      case Severity.INFO:
        summary.info++;
        break;
    }
  }

  return summary;
}

function checkPassed(violations: RuleViolation[], failSeverity: Severity): boolean {
  const failIndex = SEVERITY_ORDER.indexOf(failSeverity);

  return !violations.some((v) => {
    const violationIndex = SEVERITY_ORDER.indexOf(v.severity);
    // Violation fails if its severity is at or above the threshold
    // (lower index = more severe)
    return violationIndex <= failIndex;
  });
}

function sortViolationsBySeverity(violations: RuleViolation[]): RuleViolation[] {
  return [...violations].sort((a, b) => {
    const aIndex = SEVERITY_ORDER.indexOf(a.severity);
    const bIndex = SEVERITY_ORDER.indexOf(b.severity);
    return aIndex - bIndex;
  });
}
