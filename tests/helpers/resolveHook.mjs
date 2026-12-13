/**
 * Test-only ESM resolve hook.
 * Metro resolves extensionless relative imports; Node ESM does not.
 * This adapter appends `.js` for relative specifiers only. It does not rewrite
 * production source or change runtime behavior inside those modules.
 */
export async function resolve(specifier, context, nextResolve) {
  try {
    return await nextResolve(specifier, context);
  } catch (error) {
    const canRetry =
      error?.code === 'ERR_MODULE_NOT_FOUND' &&
      typeof specifier === 'string' &&
      specifier.startsWith('.') &&
      !specifier.endsWith('.js') &&
      !specifier.endsWith('.mjs') &&
      !specifier.endsWith('.cjs') &&
      !specifier.endsWith('.json');

    if (!canRetry) {
      throw error;
    }

    return nextResolve(`${specifier}.js`, context);
  }
}
