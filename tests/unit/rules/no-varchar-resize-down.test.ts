import { describe, it, expect } from 'vitest';
import { noVarcharResizeDown } from '../../../src/rules/no-varchar-resize-down.rule.js';
import { statements, makeContext } from '../../helpers.js';
import { Severity } from '../../../src/types/index.js';

describe('no-varchar-resize-down', () => {
  const context = makeContext();

  it('detects VARCHAR type change as HIGH', () => {
    const stmt = statements.varcharResize('users', 'name');
    const violation = noVarcharResizeDown.check(stmt, context);

    expect(violation).not.toBeNull();
    expect(violation!.ruleId).toBe('no-varchar-resize-down');
    expect(violation!.severity).toBe(Severity.HIGH);
    expect(violation!.message).toContain('users.name');
    expect(violation!.message).toContain('VARCHAR');
  });

  it('ignores ALTER COLUMN without VARCHAR', () => {
    const stmt = statements.changeColumnType('users', 'age');
    // SQL has TYPE varchar(50) — let's change to integer
    stmt.sql = 'ALTER TABLE "users" ALTER COLUMN "age" TYPE INTEGER';
    const violation = noVarcharResizeDown.check(stmt, context);

    expect(violation).toBeNull();
  });

  it('ignores ALTER COLUMN without TYPE keyword', () => {
    const stmt = statements.varcharResize('users', 'name');
    stmt.sql = 'ALTER TABLE "users" ALTER COLUMN "name" SET NOT NULL';
    const violation = noVarcharResizeDown.check(stmt, context);

    expect(violation).toBeNull();
  });

  it('ignores ADD COLUMN', () => {
    const stmt = statements.addColumnNullable('users', 'bio');
    expect(noVarcharResizeDown.check(stmt, context)).toBeNull();
  });

  it('ignores DROP COLUMN', () => {
    const stmt = statements.dropColumn('users', 'name');
    expect(noVarcharResizeDown.check(stmt, context)).toBeNull();
  });

  it('ignores CREATE TABLE', () => {
    const stmt = statements.createTable('users');
    expect(noVarcharResizeDown.check(stmt, context)).toBeNull();
  });
});
