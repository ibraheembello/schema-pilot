import { describe, it, expect } from 'vitest';
import { noNotNullWithoutDefault } from '../../../src/rules/no-not-null-without-default.rule.js';
import { statements, makeContext } from '../../helpers.js';
import { Severity } from '../../../src/types/index.js';

describe('no-not-null-without-default', () => {
  const context = makeContext();

  it('detects ADD COLUMN NOT NULL without DEFAULT as HIGH', () => {
    const stmt = statements.addColumnNotNullNoDefault('users', 'age');
    const violation = noNotNullWithoutDefault.check(stmt, context);

    expect(violation).not.toBeNull();
    expect(violation!.ruleId).toBe('no-not-null-without-default');
    expect(violation!.severity).toBe(Severity.HIGH);
    expect(violation!.message).toContain('users.age');
    expect(violation!.message).toContain('NOT NULL');
    expect(violation!.message).toContain('no DEFAULT');
  });

  it('includes data type in message when available', () => {
    const stmt = statements.addColumnNotNullNoDefault('users', 'count', 'int8');
    const violation = noNotNullWithoutDefault.check(stmt, context);

    expect(violation!.message).toContain('int8');
  });

  it('passes when NOT NULL column HAS a DEFAULT', () => {
    const stmt = statements.addColumnNotNullWithDefault('users', 'status');
    const violation = noNotNullWithoutDefault.check(stmt, context);

    expect(violation).toBeNull();
  });

  it('passes for nullable columns (no NOT NULL)', () => {
    const stmt = statements.addColumnNullable('users', 'bio');
    const violation = noNotNullWithoutDefault.check(stmt, context);

    expect(violation).toBeNull();
  });

  it('ignores DROP COLUMN', () => {
    const stmt = statements.dropColumn('users', 'email');
    const violation = noNotNullWithoutDefault.check(stmt, context);

    expect(violation).toBeNull();
  });

  it('ignores CREATE TABLE', () => {
    const stmt = statements.createTable('users');
    const violation = noNotNullWithoutDefault.check(stmt, context);

    expect(violation).toBeNull();
  });

  it('ignores non-ADD_COLUMN alter operations', () => {
    const stmt = statements.renameTable('users');
    const violation = noNotNullWithoutDefault.check(stmt, context);

    expect(violation).toBeNull();
  });
});
