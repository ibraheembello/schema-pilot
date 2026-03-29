import { describe, it, expect } from 'vitest';
import { noRenameTable } from '../../../src/rules/no-rename-table.rule.js';
import { statements, makeContext } from '../../helpers.js';
import { Severity } from '../../../src/types/index.js';

describe('no-rename-table', () => {
  const context = makeContext();

  it('detects RENAME TABLE as HIGH', () => {
    const stmt = statements.renameTable('users');
    const violation = noRenameTable.check(stmt, context);

    expect(violation).not.toBeNull();
    expect(violation!.ruleId).toBe('no-rename-table');
    expect(violation!.severity).toBe(Severity.HIGH);
    expect(violation!.message).toContain('users');
    expect(violation!.message).toContain('RENAME');
  });

  it('ignores DROP COLUMN', () => {
    const stmt = statements.dropColumn('users', 'email');
    expect(noRenameTable.check(stmt, context)).toBeNull();
  });

  it('ignores ADD COLUMN', () => {
    const stmt = statements.addColumnNullable('users', 'bio');
    expect(noRenameTable.check(stmt, context)).toBeNull();
  });

  it('ignores CREATE TABLE', () => {
    const stmt = statements.createTable('users');
    expect(noRenameTable.check(stmt, context)).toBeNull();
  });
});
