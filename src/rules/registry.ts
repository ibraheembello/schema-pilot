/**
 * Rule Registry — all built-in rules are registered here.
 *
 * This is the single source of truth for available rules.
 * Adding a new rule = create the file + add it to this array.
 */

import type { Rule, SchemaPilotConfig } from '../types/index.js';
import { noDropColumn } from './no-drop-column.rule.js';
import { noDropTable } from './no-drop-table.rule.js';
import { noNotNullWithoutDefault } from './no-not-null-without-default.rule.js';
import { noRenameTable } from './no-rename-table.rule.js';
import { noChangeColumnType } from './no-change-column-type.rule.js';
import { noIndexNotConcurrently } from './no-index-not-concurrently.rule.js';
import { noDropIndex } from './no-drop-index.rule.js';
import { noVarcharResizeDown } from './no-varchar-resize-down.rule.js';

/** All built-in rules, ordered by typical severity */
export const ALL_RULES: readonly Rule[] = [
  noDropColumn,
  noDropTable,
  noNotNullWithoutDefault,
  noChangeColumnType,
  noRenameTable,
  noIndexNotConcurrently,
  noDropIndex,
  noVarcharResizeDown,
] as const;

/** Returns only rules that are enabled in the current config */
export function getEnabledRules(config: SchemaPilotConfig): Rule[] {
  return ALL_RULES.filter((rule) => config.rules[rule.id] !== 'off');
}

/** Look up a rule by ID */
export function getRuleById(id: string): Rule | undefined {
  return ALL_RULES.find((rule) => rule.id === id);
}
