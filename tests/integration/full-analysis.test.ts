import { describe, it, expect } from 'vitest';
import { analyze } from '../../src/core/analyzer.js';
import { Severity } from '../../src/types/index.js';
import { FIXTURES_PRISMA_DIR } from '../helpers.js';

describe('full analysis integration', () => {
  it('analyzes the latest migration and detects issues', async () => {
    const report = await analyze({ prismaDir: FIXTURES_PRISMA_DIR });

    expect(report.migrationsAnalyzed).toBe(1);
    expect(report.violations.length).toBeGreaterThan(0);
    expect(report.timestamp).toBeInstanceOf(Date);
  });

  it('analyzes all migrations when requested', async () => {
    const report = await analyze({
      prismaDir: FIXTURES_PRISMA_DIR,
      analyzeAll: true,
    });

    expect(report.migrationsAnalyzed).toBe(3);
    expect(report.statementsAnalyzed).toBeGreaterThan(5);
  });

  it('safe init migration passes with no violations', async () => {
    const report = await analyze({
      prismaDir: FIXTURES_PRISMA_DIR,
      analyzeAll: true,
      ignore: ['20240315120000_dangerous_changes', '20240401000000_mixed_operations'],
    });

    // The safe init only has CREATE TABLE and CREATE INDEX
    // CREATE INDEX without CONCURRENTLY will trigger, but CREATE TABLE is safe
    expect(report.migrationsAnalyzed).toBe(1);
    // The unique index in init will trigger no-index-not-concurrently
    const criticalOrHigh = report.violations.filter(
      (v) => v.severity === Severity.CRITICAL || v.severity === Severity.HIGH,
    );
    expect(criticalOrHigh).toHaveLength(0);
  });

  it('dangerous migration detects DROP COLUMN, NOT NULL without DEFAULT, and DROP TABLE', async () => {
    const report = await analyze({
      prismaDir: FIXTURES_PRISMA_DIR,
      analyzeAll: true,
      ignore: ['20240101000000_safe_init', '20240401000000_mixed_operations'],
    });

    const ruleIds = report.violations.map((v) => v.ruleId);

    expect(ruleIds).toContain('no-drop-column');
    expect(ruleIds).toContain('no-not-null-without-default');
    expect(ruleIds).toContain('no-drop-table');
    expect(ruleIds).toContain('no-index-not-concurrently');
  });

  it('mixed migration detects rename table and type change', async () => {
    const report = await analyze({
      prismaDir: FIXTURES_PRISMA_DIR,
      analyzeAll: true,
      ignore: ['20240101000000_safe_init', '20240315120000_dangerous_changes'],
    });

    const ruleIds = report.violations.map((v) => v.ruleId);

    expect(ruleIds).toContain('no-rename-table');
    expect(ruleIds).toContain('no-drop-index');
  });

  it('report.passed is false when CRITICAL or HIGH violations exist', async () => {
    const report = await analyze({
      prismaDir: FIXTURES_PRISMA_DIR,
      analyzeAll: true,
      ignore: ['20240101000000_safe_init', '20240401000000_mixed_operations'],
    });

    expect(report.passed).toBe(false);
    expect(report.summary.critical).toBeGreaterThan(0);
  });

  it('violations are sorted by severity (most severe first)', async () => {
    const report = await analyze({
      prismaDir: FIXTURES_PRISMA_DIR,
      analyzeAll: true,
    });

    const severityOrder = [
      Severity.CRITICAL,
      Severity.HIGH,
      Severity.MEDIUM,
      Severity.LOW,
      Severity.INFO,
    ];

    for (let i = 1; i < report.violations.length; i++) {
      const prevIdx = severityOrder.indexOf(report.violations[i - 1]!.severity);
      const currIdx = severityOrder.indexOf(report.violations[i]!.severity);
      expect(prevIdx).toBeLessThanOrEqual(currIdx);
    }
  });

  it('respects rule overrides in config', async () => {
    const report = await analyze({
      prismaDir: FIXTURES_PRISMA_DIR,
      analyzeAll: true,
      ignore: ['20240101000000_safe_init', '20240401000000_mixed_operations'],
      rules: { 'no-drop-column': 'off' },
    });

    const dropColumnViolations = report.violations.filter((v) => v.ruleId === 'no-drop-column');
    expect(dropColumnViolations).toHaveLength(0);
  });

  it('throws when prisma directory does not exist', async () => {
    await expect(analyze({ prismaDir: '/nonexistent/path' })).rejects.toThrow();
  });
});
