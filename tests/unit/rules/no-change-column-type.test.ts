import { describe, it, expect } from 'vitest';
import { noChangeColumnType } from '../../../src/rules/no-change-column-type.rule.js';
import { statements, makeContext } from '../../helpers.js';
import { Severity } from '../../../src/types/index.js';

describe('no-change-column-type', () => {
  const context = makeContext();

  it('detects ALTER COLUMN TYPE as HIGH', () => {
    const stmt = statements.changeColumnType('users', 'name');
    const violation = noChangeColumnType.check(stmt, context);

    expect(violation).not.toBeNull();
    expect(violation!.ruleId).toBe('no-change-column-type');
    expect(violation!.severity).toBe(Severity.HIGH);
    expect(violation!.message).toContain('users.name');
    expect(violation!.message).toContain('table rewrite');
  });

  it('ignores ALTER COLUMN without TYPE keyword', () => {
    const stmt = statements.changeColumnType('users', 'name');
    stmt.sql = 'ALTER TABLE "users" ALTER COLUMN "name" SET NOT NULL';
    const violation = noChangeColumnType.check(stmt, context);

    expect(violation).toBeNull();
  });

  it('ignores ADD COLUMN', () => {
    const stmt = statements.addColumnNullable('users', 'bio');
    expect(noChangeColumnType.check(stmt, context)).toBeNull();
  });

  it('ignores DROP COLUMN', () => {
    const stmt = statements.dropColumn('users', 'email');
    expect(noChangeColumnType.check(stmt, context)).toBeNull();
  });

  it('ignores CREATE TABLE', () => {
    const stmt = statements.createTable('users');
    expect(noChangeColumnType.check(stmt, context)).toBeNull();
  });
});
