import { describe, it, expect } from 'vitest';
import { scoreReport } from '../../../src/core/scorer/risk-scorer.js';
import { Severity, DEFAULT_CONFIG } from '../../../src/types/index.js';
import { makeMigration, statements } from '../../helpers.js';
import type { RuleViolation } from '../../../src/types/index.js';

function makeViolation(severity: Severity, ruleId = 'test-rule'): RuleViolation {
  return {
    ruleId,
    severity,
    message: 'Test violation',
    suggestion: 'Fix it',
    statement: statements.dropColumn('users', 'email'),
    migrationName: '20240101000000_test',
  };
}

describe('risk-scorer', () => {
  const migrations = [
    makeMigration({
      statements: [statements.dropColumn('users', 'email'), statements.createTable('posts')],
    }),
  ];

  it('builds correct summary counts', () => {
    const violations = [
      makeViolation(Severity.CRITICAL),
      makeViolation(Severity.HIGH),
      makeViolation(Severity.HIGH),
      makeViolation(Severity.MEDIUM),
      makeViolation(Severity.LOW),
      makeViolation(Severity.INFO),
    ];

    const report = scoreReport(migrations, violations, DEFAULT_CONFIG);

    expect(report.summary.critical).toBe(1);
    expect(report.summary.high).toBe(2);
    expect(report.summary.medium).toBe(1);
    expect(report.summary.low).toBe(1);
    expect(report.summary.info).toBe(1);
    expect(report.summary.total).toBe(6);
  });

  it('reports FAILED when violations meet fail threshold (default: HIGH)', () => {
    const violations = [makeViolation(Severity.HIGH)];
    const report = scoreReport(migrations, violations, DEFAULT_CONFIG);

    expect(report.passed).toBe(false);
  });

  it('reports FAILED for CRITICAL violations', () => {
    const violations = [makeViolation(Severity.CRITICAL)];
    const report = scoreReport(migrations, violations, DEFAULT_CONFIG);

    expect(report.passed).toBe(false);
  });

  it('reports PASSED when only MEDIUM violations exist (below default HIGH threshold)', () => {
    const violations = [makeViolation(Severity.MEDIUM)];
    const report = scoreReport(migrations, violations, DEFAULT_CONFIG);

    expect(report.passed).toBe(true);
  });

  it('reports PASSED when no violations exist', () => {
    const report = scoreReport(migrations, [], DEFAULT_CONFIG);

    expect(report.passed).toBe(true);
    expect(report.summary.total).toBe(0);
  });

  it('sorts violations by severity (most severe first)', () => {
    const violations = [
      makeViolation(Severity.LOW),
      makeViolation(Severity.CRITICAL),
      makeViolation(Severity.MEDIUM),
    ];

    const report = scoreReport(migrations, violations, DEFAULT_CONFIG);

    expect(report.violations[0]!.severity).toBe(Severity.CRITICAL);
    expect(report.violations[1]!.severity).toBe(Severity.MEDIUM);
    expect(report.violations[2]!.severity).toBe(Severity.LOW);
  });

  it('counts migrations and statements correctly', () => {
    const report = scoreReport(migrations, [], DEFAULT_CONFIG);

    expect(report.migrationsAnalyzed).toBe(1);
    expect(report.statementsAnalyzed).toBe(2);
  });

  it('respects custom fail severity threshold', () => {
    const config = {
      ...DEFAULT_CONFIG,
      thresholds: { failSeverity: Severity.MEDIUM },
    };
    const violations = [makeViolation(Severity.MEDIUM)];
    const report = scoreReport(migrations, violations, config);

    expect(report.passed).toBe(false);
  });
});
