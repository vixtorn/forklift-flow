import { stat } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

export async function resolve(specifier, context, defaultResolve) {
  if (specifier.startsWith('.') && !specifier.endsWith('/')) {
    const candidate = new URL(`${specifier}.ts`, context.parentURL)
    try {
      await stat(fileURLToPath(candidate))
      return { shortCircuit: true, url: candidate.href }
    } catch {
      // Let Node handle non-TypeScript imports normally.
    }
  }

  return defaultResolve(specifier, context, defaultResolve)
}
