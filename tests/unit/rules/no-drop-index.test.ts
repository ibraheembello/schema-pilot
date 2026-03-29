import { describe, it, expect } from 'vitest';
import { noDropIndex } from '../../../src/rules/no-drop-index.rule.js';
import { statements, makeContext } from '../../helpers.js';
import { Severity } from '../../../src/types/index.js';

describe('no-drop-index', () => {
  const context = makeContext();

  it('detects DROP INDEX as MEDIUM', () => {
    const stmt = statements.dropIndex('users_email_key');
    const violation = noDropIndex.check(stmt, context);

    expect(violation).not.toBeNull();
    expect(violation!.ruleId).toBe('no-drop-index');
    expect(violation!.severity).toBe(Severity.MEDIUM);
    expect(violation!.message).toContain('users_email_key');
    expect(violation!.message).toContain('performance regression');
  });

  it('handles missing index name gracefully', () => {
    const stmt = statements.dropIndex('');
    stmt.indexName = undefined;
    const violation = noDropIndex.check(stmt, context);

    expect(violation).not.toBeNull();
    expect(violation!.message).toContain('an index');
  });

  it('ignores CREATE INDEX', () => {
    const stmt = statements.createIndex('users', 'idx_email');
    expect(noDropIndex.check(stmt, context)).toBeNull();
  });

  it('ignores DROP TABLE', () => {
    const stmt = statements.dropTable('users');
    expect(noDropIndex.check(stmt, context)).toBeNull();
  });

  it('ignores ALTER TABLE', () => {
    const stmt = statements.dropColumn('users', 'email');
    expect(noDropIndex.check(stmt, context)).toBeNull();
  });
});
