/** @type {import('@cloudflare/workers-types').ExportedHandler<{EDITOR_URL:string,CRON_SECRET:string}>} */
const worker = {
  async scheduled(_event, env) {
    const url = new URL(env.EDITOR_URL);
    if (
      url.protocol !== "https:" ||
      url.pathname !== "/api/editor" ||
      !env.CRON_SECRET ||
      env.CRON_SECRET.length < 32
    )
      throw Error("Worker configuration incomplete");
    const response = await fetch(url, {
      method: "POST",
      redirect: "error",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + env.CRON_SECRET,
      },
      body: JSON.stringify({ action: "tick" }),
    });
    await response.body?.cancel();
    if (!response.ok) throw Error("Editor HTTP " + response.status);
  },
};

export default worker;
