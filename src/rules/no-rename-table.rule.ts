/**
 * Rule: no-rename-table
 *
 * Detects ALTER TABLE ... RENAME TO operations.
 * Renaming a table breaks all code referencing the old name:
 * - Application queries fail with "relation does not exist"
 * - Foreign keys from other tables may break
 * - Views referencing the table break
 * - ORM model mappings break
 */

import type { ParsedStatement, RuleContext, RuleViolation } from '../types/index.js';
import { AlterTableAction, Severity, StatementType } from '../types/index.js';

export const noRenameTable = {
  id: 'no-rename-table',
  name: 'No Rename Table',
  description: 'Detects table rename operations that can break application queries',
  defaultSeverity: Severity.HIGH,

  check(statement: ParsedStatement, context: RuleContext): RuleViolation | null {
    if (statement.type !== StatementType.ALTER_TABLE) return null;
    if (statement.action !== AlterTableAction.RENAME_TABLE) return null;

    return {
      ruleId: this.id,
      severity: this.defaultSeverity,
      message:
        `RENAME TABLE "${statement.tableName}" will break all existing queries, ` +
        'foreign keys, views, and ORM mappings referencing the old name.',
      suggestion:
        'Instead of renaming directly:\n' +
        '  1. Create a new table with the desired name\n' +
        '  2. Copy data from old table to new table\n' +
        '  3. Update application code to use the new name\n' +
        '  4. Deploy and verify\n' +
        '  5. Drop the old table in a later migration\n' +
        '  Or use a VIEW as an alias during the transition period.',
      statement,
      migrationName: context.migration.name,
    };
  },
} satisfies import('../types/index.js').Rule;
