// Runs once when the server starts: bring the database schema up to date before taking requests.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.DATABASE_URL) {
    const { migrate } = await import("./lib/db");
    await migrate();
  }
}
