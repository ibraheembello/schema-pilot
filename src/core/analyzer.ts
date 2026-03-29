/**
 * Main analyzer — the single public entry point for SchemaPilot.
 *
 * This is the function that both the CLI and programmatic API use.
 * It orchestrates: config loading → migration parsing → pattern detection → scoring → report.
 */

import type { AnalysisReport, SchemaPilotConfig } from '../types/index.js';
import { DEFAULT_CONFIG } from '../types/index.js';
import { loadConfig } from './config/config-loader.js';
import { parseMigrations } from './parser/migration-parser.js';
import { detectPatterns } from './detector/pattern-detector.js';
import { scoreReport } from './scorer/risk-scorer.js';

export interface AnalyzeOptions extends Partial<SchemaPilotConfig> {
  /** Override: path to a specific migration to analyze */
  migrationPath?: string;
}

export async function analyze(options: AnalyzeOptions = {}): Promise<AnalysisReport> {
  // 1. Load and merge configuration
  const config = await resolveConfig(options);

  // 2. Parse migration files
  const migrations = await parseMigrations(config);

  // 3. Run all rules against all statements
  const violations = detectPatterns(migrations, config);

  // 4. Score and build the final report
  const report = scoreReport(migrations, violations, config);

  return report;
}

async function resolveConfig(options: AnalyzeOptions): Promise<SchemaPilotConfig> {
  const fileConfig = await loadConfig();

  return {
    ...DEFAULT_CONFIG,
    ...fileConfig,
    ...stripUndefined(options as unknown as Record<string, unknown>),
  };
}

/** Remove undefined values so they don't override defaults */
function stripUndefined(obj: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      result[key] = value;
    }
  }
  return result;
}
