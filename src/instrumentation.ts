/**
 * Runs once when the server starts. Node tries each address of a host (IPv6, then IPv4) for only
 * 250 ms before giving up: on a network with broken IPv6 and a slowish IPv4 hop, reaching the
 * booking sheet then fails in under a second. instrumentation-node.ts waits longer per address.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") await import("./instrumentation-node");
}
