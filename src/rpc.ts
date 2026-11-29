/** Loopback-only Connection RPC for durable eye-care preferences. */

import type { Context } from '@deepseek-ai/cordis'
import type { ConnectionRpcHandler } from '@deepseek-ai/dsh-client-connection'
import { SettingsConflictError, type SettingsDescriptor } from '@deepseek-ai/dsh-settings'
import type {} from '@deepseek-ai/dsh-client-connection'
import {
  decodeEyeCareSettings,
  EYE_CARE_RPC_CHANNEL,
  EYE_CARE_RPC_READ,
  EYE_CARE_RPC_SAVE,
  type EyeCareSettings,
  type EyeCareSettingsSnapshot,
  type EyeCareSettingsWriteRequest,
} from './shared.ts'
import { EYE_CARE_SETTINGS_NS } from './settings.ts'
import { installLoopbackTransport } from './transport.ts'

function descriptorOf(ctx: Context): SettingsDescriptor {
  const descriptor = ctx.settings.describe().find(row => row.ns === EYE_CARE_SETTINGS_NS || String(row.ns) === 'dsh-eye-care')
  if (descriptor === undefined) throw new Error('eye-care settings namespace is not registered')
  return descriptor
}

function baseThemePreferenceOf(ctx: Context): 'light' | 'dark' | 'system' | undefined {
  const descriptor = ctx.settings.describe().find(row => String(row.ns) === 'ui-theme')
  if (typeof descriptor?.value !== 'object' || descriptor.value === null || Array.isArray(descriptor.value)) return undefined
  const preference = (descriptor.value as Record<string, unknown>)['preference']
  return preference === 'light' || preference === 'dark' || preference === 'system' ? preference : undefined
}

function parseWriteRequest(value: unknown): EyeCareSettingsWriteRequest {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new TypeError('request must be an object')
  }
  const record = value as Record<string, unknown>
  const settings = decodeEyeCareSettings(record['value'])
  const revision = record['expectedRevision']
  if (!Number.isSafeInteger(revision) || (revision as number) < 0 || settings === undefined) {
    throw new TypeError('save requires a non-negative expectedRevision and a valid eye-care value')
  }
  return { expectedRevision: revision as number, value: settings }
}

function publicMessage(error: unknown): string {
  return (error instanceof Error ? error.message : String(error)).slice(0, 1000)
}

/** Host backend used by the loopback-only Connection RPC registration. */
export class EyeCareRpcBackend {
  /** Create a backend over the active Settings service. */
  constructor(private readonly ctx: Context) {}

  /** Read the current browser-safe settings snapshot. */
  snapshot(): EyeCareSettingsSnapshot {
    const descriptor = descriptorOf(this.ctx)
    const baseThemePreference = baseThemePreferenceOf(this.ctx)
    return {
      schemaVersion: 1,
      writable: this.ctx.settings.writable,
      settings: {
        value: descriptor.value as EyeCareSettings,
        revision: descriptor.revision,
        applies: 'live',
      },
      ...(baseThemePreference === undefined ? {} : { baseThemePreference }),
    }
  }

  /** Handle one Connection RPC endpoint. */
  readonly handle: ConnectionRpcHandler = async (endpoint, payload) => {
    if (endpoint === EYE_CARE_RPC_READ) {
      return { ok: true, value: this.snapshot() }
    }
    if (endpoint !== EYE_CARE_RPC_SAVE) {
      return {
        ok: false,
        error: {
          code: 'bad-request',
          message: `unknown eye-care endpoint: ${endpoint}`,
          details: { issues: [] },
        },
      }
    }
    let request: EyeCareSettingsWriteRequest
    try {
      request = parseWriteRequest(payload)
    } catch (error) {
      return {
        ok: false,
        error: {
          code: 'bad-request',
          message: publicMessage(error),
          details: { issues: [] },
        },
      }
    }
    try {
      if (!this.ctx.settings.writable) throw new Error('settings provider is read-only')
      await this.ctx.settings.replace(descriptorOf(this.ctx).ns, request.value, request.expectedRevision)
      return { ok: true, value: this.snapshot() }
    } catch (error) {
      if (error instanceof SettingsConflictError) {
        return {
          ok: false,
          error: {
            code: 'settings-conflict',
            message: publicMessage(error),
            details: {
              ns: String(EYE_CARE_SETTINGS_NS),
              expected: error.expected,
              actual: error.actual,
            },
          },
        }
      }
      return {
        ok: false,
        error: {
          code: 'settings-rejected',
          message: publicMessage(error),
          details: { ns: String(EYE_CARE_SETTINGS_NS) },
        },
      }
    }
  }
}

/** Register the RPC channel when the Web Connection Host is composed. */
export function installEyeCareRpc(ctx: Context): void {
  const backend = new EyeCareRpcBackend(ctx)
  ctx.inject(['connection'], (connectionCtx) => {
    const connection = connectionCtx.connection as typeof connectionCtx.connection & { admit?: unknown }
    const requestFence = typeof connection.requestRejection === 'function'
    const routeAuth = !requestFence && typeof connection.admit === 'function'
    if (routeAuth || requestFence) {
      installLoopbackTransport(connectionCtx, backend.handle, routeAuth)
      return
    }
    const legacy = connectionCtx.connection as unknown as { rpc: { handle: (channel: string, handler: ConnectionRpcHandler, options: { authority: 'loopback' }) => unknown } }
    legacy.rpc.handle(
      EYE_CARE_RPC_CHANNEL,
      backend.handle,
      { authority: 'loopback' },
    )
  })
}
