let counter = 0;

/**
 * Stable key for rows the user adds in the editor. Not persisted: the API
 * identifies owners/systems/integrations by their kebab-case `id`, which
 * the user can rename, so React needs something that survives the rename.
 */
export function createUid(): string {
  counter += 1;
  return `u${Date.now().toString(36)}${counter.toString(36)}`;
}
