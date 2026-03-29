import { describe, it, expect } from 'vitest';
import { noIndexNotConcurrently } from '../../../src/rules/no-index-not-concurrently.rule.js';
import { statements, makeContext } from '../../helpers.js';
import { Severity } from '../../../src/types/index.js';

describe('no-index-not-concurrently', () => {
  const context = makeContext();

  it('detects CREATE INDEX without CONCURRENTLY as MEDIUM', () => {
    const stmt = statements.createIndex('users', 'idx_email', false);
    const violation = noIndexNotConcurrently.check(stmt, context);

    expect(violation).not.toBeNull();
    expect(violation!.ruleId).toBe('no-index-not-concurrently');
    expect(violation!.severity).toBe(Severity.MEDIUM);
    expect(violation!.message).toContain('idx_email');
    expect(violation!.message).toContain('CONCURRENTLY');
  });

  it('passes when CONCURRENTLY is used', () => {
    const stmt = statements.createIndex('users', 'idx_email', true);
    const violation = noIndexNotConcurrently.check(stmt, context);

    expect(violation).toBeNull();
  });

  it('ignores DROP INDEX', () => {
    const stmt = statements.dropIndex('idx_email');
    expect(noIndexNotConcurrently.check(stmt, context)).toBeNull();
  });

  it('ignores ALTER TABLE', () => {
    const stmt = statements.dropColumn('users', 'email');
    expect(noIndexNotConcurrently.check(stmt, context)).toBeNull();
  });

  it('ignores CREATE TABLE', () => {
    const stmt = statements.createTable('users');
    expect(noIndexNotConcurrently.check(stmt, context)).toBeNull();
  });
});
