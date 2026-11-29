import type { Context } from '@deepseek-ai/cordis';
import type { ConnectionRpcHandler } from '@deepseek-ai/dsh-client-connection';
export declare function loopbackAuthority(authority: string | undefined): boolean;
/** Use the host's authenticated route or older request fence, with a local-only authority. */
export declare function installLoopbackTransport(ctx: Context, handle: ConnectionRpcHandler, routeAuth?: boolean): void;
//# sourceMappingURL=transport.d.ts.map