import { getPlatformProxy } from "wrangler";
import { stripTypeScriptTypes } from "node:module";
import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
const { env, dispose } = await getPlatformProxy({
  configPath: "dist/server/wrangler.json",
  persist: false,
});
try {
  const db = env.DB;
  for (let f of readdirSync("drizzle")
    .filter((s) => s.endsWith(".sql"))
    .sort())
    for (let stmt of readFileSync("drizzle/" + f, "utf8").split(
      "--> statement-breakpoint",
    ))
      if (stmt.trim()) await db.prepare(stmt.trim()).run();
  function api(name) {
    let code = ["lib/session.ts", "app/api/" + name + "/route.ts"]
      .map((p) => readFileSync(p, "utf8").replace(/^import .*$/gm, ""))
      .join("\n");
    return Function(
      "env",
      stripTypeScriptTypes(code).replaceAll("export ", "") +
        ";return {POST,GET}",
    )(env);
  }
  const hub = api("hub"),
    media = api("media");
  const origin = "https://example.test",
    username = "trialuser",
    password = crypto.randomUUID();
  let signup = await hub.POST(
    new Request(origin, {
      method: "POST",
      headers: { origin, "Content-Type": "application/json" },
      body: JSON.stringify({ username, password, op: "register" }),
    }),
  );
  assert.equal(signup.status, 200);
  const cookie = signup.headers.get("set-cookie").split(";")[0];
  const get = async () =>
    await (await hub.GET(new Request(origin, { headers: { cookie } }))).json();
  assert.equal((await get()).canto, 10);
  for (let [name, type] of [
    ["clip.mp4", "video/mp4"],
    ["music.wav", "audio/wav"],["moment.mp4","video/mp4"],
  ]) {
    let content = readFileSync("/tmp/" + name);
    let response = await media.POST(
      new Request(origin + "?kind="+(name==="moment.mp4"?"moment":"video")+"&title=" + name, {
        method: "POST",
        body: content,
        headers: {
          cookie,
          origin,
          "Content-Type": type,
          "Content-Length": content.length,
        },
      }),
    );
    if(type==="audio/wav"){assert.equal(response.status,400);continue}
    if (name === "clip.mp4") {
      assert.equal(response.status, 410);
      assert(!(await get()).feed.some(f => f.kind === "video"));
      continue;
    }
    assert.equal(response.status, 200);
    assert.equal((await get()).feed.find(f=>f.body===name).kind,"moment");
    let id = (await get()).feed.find((f) => f.body === name).id;
    let read = await media.GET(
      new Request(origin + "?id=" + id, {
        headers: { cookie, range: "bytes=0-39" },
      }),
    );
    assert.equal(read.status, 206);
    assert.deepEqual(
      Buffer.from(await read.arrayBuffer()),
      content.subarray(0, 40),
    );
    console.log(name, "OK");
  }
} finally {
  await dispose();
}
