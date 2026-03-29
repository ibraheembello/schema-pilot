import { describe, it, expect } from 'vitest';
import { jsonReporter } from '../../../src/reporters/json.reporter.js';
import { Severity } from '../../../src/types/index.js';
import type { AnalysisReport } from '../../../src/types/index.js';
import { statements } from '../../helpers.js';

function makeReport(overrides: Partial<AnalysisReport> = {}): AnalysisReport {
  return {
    timestamp: new Date('2024-03-15T12:00:00Z'),
    migrationsAnalyzed: 1,
    statementsAnalyzed: 5,
    violations: [],
    summary: { critical: 0, high: 0, medium: 0, low: 0, info: 0, total: 0 },
    passed: true,
    ...overrides,
  };
}

describe('json-reporter', () => {
  it('outputs valid JSON', () => {
    const report = makeReport();
    const output = jsonReporter.render(report);

    expect(() => JSON.parse(output)).not.toThrow();
  });

  it('includes passed status', () => {
    const output = JSON.parse(jsonReporter.render(makeReport({ passed: false })));

    expect(output.passed).toBe(false);
  });

  it('includes summary counts', () => {
    const report = makeReport({
      summary: { critical: 1, high: 2, medium: 0, low: 0, info: 0, total: 3 },
    });
    const output = JSON.parse(jsonReporter.render(report));

    expect(output.summary.critical).toBe(1);
    expect(output.summary.high).toBe(2);
    expect(output.summary.total).toBe(3);
  });

  it('includes violation details', () => {
    const report = makeReport({
      violations: [
        {
          ruleId: 'no-drop-column',
          severity: Severity.CRITICAL,
          message: 'DROP COLUMN on "users.email"',
          suggestion: 'Rename first',
          statement: statements.dropColumn('users', 'email'),
          migrationName: '20240315_test',
        },
      ],
    });
    const output = JSON.parse(jsonReporter.render(report));

    expect(output.violations).toHaveLength(1);
    expect(output.violations[0].ruleId).toBe('no-drop-column');
    expect(output.violations[0].severity).toBe('critical');
    expect(output.violations[0].tableName).toBe('users');
    expect(output.violations[0].columnName).toBe('email');
  });

  it('renders empty violations array when no issues', () => {
    const output = JSON.parse(jsonReporter.render(makeReport()));

    expect(output.violations).toEqual([]);
  });
});
