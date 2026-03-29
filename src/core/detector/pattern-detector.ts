/**
 * Pattern Detector — orchestrates all rules against parsed migration statements.
 *
 * For each migration → for each statement → for each enabled rule:
 *   Run rule.check() → collect violations
 */

import type {
  MigrationFile,
  RuleContext,
  RuleViolation,
  SchemaPilotConfig,
} from '../../types/index.js';
import { getEnabledRules } from '../../rules/registry.js';

export function detectPatterns(
  migrations: MigrationFile[],
  config: SchemaPilotConfig,
): RuleViolation[] {
  const enabledRules = getEnabledRules(config);
  const violations: RuleViolation[] = [];

  for (const migration of migrations) {
    const context: RuleContext = {
      migration,
      config,
      allStatements: migration.statements,
    };

    for (const statement of migration.statements) {
      for (const rule of enabledRules) {
        const configSeverity = config.rules[rule.id];

        // Skip rules that are turned off via config
        if (configSeverity === 'off') continue;

        const violation = rule.check(statement, context);

        if (violation) {
          // Apply config-overridden severity if set, otherwise use the rule's default
          violations.push({
            ...violation,
            severity: configSeverity ?? violation.severity,
          });
        }
      }
    }
  }

  return violations;
}
