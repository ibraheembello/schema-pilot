import { describe, it, expect } from 'vitest';
import { noDropColumn } from '../../../src/rules/no-drop-column.rule.js';
import { statements, makeContext } from '../../helpers.js';
import { Severity, StatementType } from '../../../src/types/index.js';

describe('no-drop-column', () => {
  const context = makeContext();

  it('detects DROP COLUMN as CRITICAL', () => {
    const stmt = statements.dropColumn('users', 'email');
    const violation = noDropColumn.check(stmt, context);

    expect(violation).not.toBeNull();
    expect(violation!.ruleId).toBe('no-drop-column');
    expect(violation!.severity).toBe(Severity.CRITICAL);
    expect(violation!.message).toContain('users.email');
    expect(violation!.message).toContain('permanently delete');
    expect(violation!.suggestion).toBeTruthy();
  });

  it('includes table and column name in message', () => {
    const stmt = statements.dropColumn('orders', 'shipping_address');
    const violation = noDropColumn.check(stmt, context);

    expect(violation!.message).toContain('orders.shipping_address');
  });

  it('ignores ADD COLUMN statements', () => {
    const stmt = statements.addColumnNullable('users', 'bio');
    const violation = noDropColumn.check(stmt, context);

    expect(violation).toBeNull();
  });

  it('ignores CREATE TABLE statements', () => {
    const stmt = statements.createTable('users');
    const violation = noDropColumn.check(stmt, context);

    expect(violation).toBeNull();
  });

  it('ignores DROP TABLE statements', () => {
    const stmt = statements.dropTable('users');
    const violation = noDropColumn.check(stmt, context);

    expect(violation).toBeNull();
  });

  it('ignores CREATE INDEX statements', () => {
    const stmt = statements.createIndex('users', 'idx_email');
    const violation = noDropColumn.check(stmt, context);

    expect(violation).toBeNull();
  });

  it('handles missing column name gracefully', () => {
    const stmt = statements.dropColumn('users', '');
    stmt.columnName = undefined;
    const violation = noDropColumn.check(stmt, context);

    expect(violation).not.toBeNull();
    expect(violation!.message).toContain('users');
  });
});
