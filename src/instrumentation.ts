/** Reports a missing database in the server log at start-up, not only on the first request. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { getStore } = await import("@/server/store");
  try {
    getStore();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
  }
}
