/**
 * Rule: no-drop-table
 *
 * Detects DROP TABLE statements which destroy entire tables.
 * This is the most destructive migration operation:
 * - All rows, indexes, constraints, and metadata are gone
 * - Running applications will crash with "relation does not exist"
 * - Recovery requires full backup restore
 */

import type { ParsedStatement, RuleContext, RuleViolation } from '../types/index.js';
import { Severity, StatementType } from '../types/index.js';

export const noDropTable = {
  id: 'no-drop-table',
  name: 'No Drop Table',
  description: 'Detects DROP TABLE operations that destroy entire tables and all their data',
  defaultSeverity: Severity.CRITICAL,

  check(statement: ParsedStatement, context: RuleContext): RuleViolation | null {
    if (statement.type !== StatementType.DROP_TABLE) return null;

    return {
      ruleId: this.id,
      severity: this.defaultSeverity,
      message: `DROP TABLE "${statement.tableName}" will permanently destroy the table and all its data.`,
      suggestion:
        'Instead of dropping directly:\n' +
        '  1. Rename the table (e.g., _deprecated_tablename) in one migration\n' +
        '  2. Deploy and verify no code references the old table\n' +
        '  3. Back up the data if needed\n' +
        '  4. Drop the renamed table in a separate, later migration',
      statement,
      migrationName: context.migration.name,
    };
  },
} satisfies import('../types/index.js').Rule;
