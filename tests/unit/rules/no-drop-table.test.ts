import { describe, it, expect } from 'vitest';
import { noDropTable } from '../../../src/rules/no-drop-table.rule.js';
import { statements, makeContext } from '../../helpers.js';
import { Severity } from '../../../src/types/index.js';

describe('no-drop-table', () => {
  const context = makeContext();

  it('detects DROP TABLE as CRITICAL', () => {
    const stmt = statements.dropTable('users');
    const violation = noDropTable.check(stmt, context);

    expect(violation).not.toBeNull();
    expect(violation!.ruleId).toBe('no-drop-table');
    expect(violation!.severity).toBe(Severity.CRITICAL);
    expect(violation!.message).toContain('users');
    expect(violation!.message).toContain('permanently destroy');
  });

  it('includes table name in message', () => {
    const stmt = statements.dropTable('payment_records');
    const violation = noDropTable.check(stmt, context);

    expect(violation!.message).toContain('payment_records');
  });

  it('ignores ALTER TABLE statements', () => {
    const stmt = statements.dropColumn('users', 'email');
    const violation = noDropTable.check(stmt, context);

    expect(violation).toBeNull();
  });

  it('ignores CREATE TABLE statements', () => {
    const stmt = statements.createTable('users');
    const violation = noDropTable.check(stmt, context);

    expect(violation).toBeNull();
  });

  it('ignores DROP INDEX statements', () => {
    const stmt = statements.dropIndex('some_index');
    const violation = noDropTable.check(stmt, context);

    expect(violation).toBeNull();
  });
});
