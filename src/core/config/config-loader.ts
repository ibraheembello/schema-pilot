/**
 * Configuration loader using cosmiconfig.
 *
 * Searches for config in (priority order):
 * 1. .schemapilotrc
 * 2. .schemapilotrc.json
 * 3. .schemapilotrc.yaml
 * 4. schema-pilot.config.js
 * 5. "schema-pilot" field in package.json
 */

import { cosmiconfig } from 'cosmiconfig';
import type { SchemaPilotConfig } from '../../types/index.js';

const MODULE_NAME = 'schema-pilot';

// Replace hyphens for package.json key lookup: "schemaPilot"
const explorer = cosmiconfig(MODULE_NAME.replace('-', ''), {
  searchPlaces: [
    `.${MODULE_NAME}rc`,
    `.${MODULE_NAME}rc.json`,
    `.${MODULE_NAME}rc.yaml`,
    `.${MODULE_NAME}rc.yml`,
    `${MODULE_NAME}.config.js`,
    `${MODULE_NAME}.config.cjs`,
    'package.json',
  ],
});

export async function loadConfig(): Promise<Partial<SchemaPilotConfig>> {
  try {
    const result = await explorer.search();

    if (!result || result.isEmpty) {
      return {};
    }

    return validateConfig(result.config as Record<string, unknown>);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Failed to load SchemaPilot config: ${message}`);
  }
}

export async function loadConfigFromPath(configPath: string): Promise<Partial<SchemaPilotConfig>> {
  try {
    const result = await explorer.load(configPath);

    if (!result || result.isEmpty) {
      return {};
    }

    return validateConfig(result.config as Record<string, unknown>);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Failed to load config from ${configPath}: ${message}`);
  }
}

function validateConfig(raw: Record<string, unknown>): Partial<SchemaPilotConfig> {
  const config: Partial<SchemaPilotConfig> = {};

  if (raw['prismaDir'] !== undefined) {
    if (typeof raw['prismaDir'] !== 'string') {
      throw new Error('Config error: "prismaDir" must be a string');
    }
    config.prismaDir = raw['prismaDir'];
  }

  if (raw['rules'] !== undefined) {
    if (typeof raw['rules'] !== 'object' || raw['rules'] === null) {
      throw new Error('Config error: "rules" must be an object');
    }
    config.rules = raw['rules'] as Record<string, never>;
  }

  if (raw['ignore'] !== undefined) {
    if (!Array.isArray(raw['ignore'])) {
      throw new Error('Config error: "ignore" must be an array of strings');
    }
    config.ignore = raw['ignore'] as string[];
  }

  if (raw['output'] !== undefined) {
    const validOutputs = ['terminal', 'json', 'markdown'];
    if (!validOutputs.includes(raw['output'] as string)) {
      throw new Error(`Config error: "output" must be one of: ${validOutputs.join(', ')}`);
    }
    config.output = raw['output'] as SchemaPilotConfig['output'];
  }

  return config;
}
