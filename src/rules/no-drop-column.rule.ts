/**
 * Rule: no-drop-column
 *
 * Detects DROP COLUMN statements which permanently delete data.
 * This is almost always dangerous in production because:
 * - All data in that column is irreversibly lost
 * - Running applications may still reference the column
 * - Rollback requires restoring from backup
 *
 * Safer alternative: Rename the column first, deploy, verify nothing breaks,
 * then drop in a later migration.
 */

import type { ParsedStatement, RuleContext, RuleViolation } from '../types/index.js';
import { AlterTableAction, Severity, StatementType } from '../types/index.js';

export const noDropColumn = {
  id: 'no-drop-column',
  name: 'No Drop Column',
  description: 'Detects DROP COLUMN operations that permanently delete data',
  defaultSeverity: Severity.CRITICAL,

  check(statement: ParsedStatement, context: RuleContext): RuleViolation | null {
    if (statement.type !== StatementType.ALTER_TABLE) return null;
    if (statement.action !== AlterTableAction.DROP_COLUMN) return null;

    const columnRef = statement.columnName
      ? `"${statement.tableName}.${statement.columnName}"`
      : `a column on "${statement.tableName}"`;

    return {
      ruleId: this.id,
      severity: this.defaultSeverity,
      message: `DROP COLUMN on ${columnRef} will permanently delete all data in this column.`,
      suggestion:
        'Instead of dropping directly:\n' +
        '  1. Rename the column (e.g., _old_columnname) in one migration\n' +
        '  2. Deploy and verify no code references the old column\n' +
        '  3. Drop the renamed column in a separate, later migration\n' +
        '  This gives you a safe rollback window.',
      statement,
      migrationName: context.migration.name,
    };
  },
} satisfies import('../types/index.js').Rule;
