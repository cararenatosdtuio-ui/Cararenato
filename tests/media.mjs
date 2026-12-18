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
  const content=Buffer.from("old moment")
  const id=crypto.randomUUID(),user=await get()
  await db.prepare("INSERT INTO entries VALUES(?,?,?,?,?,?)").bind(id,user.id,"moment","","old",Date.now()).run()
  await env.BUCKET.put(id,content,{httpMetadata:{contentType:"video/mp4"}})
  assert.equal((await media.POST(new Request(origin,{method:"POST",body:content,headers:{cookie,origin}}))).status,410)
  assert(!(await get()).feed.some(f=>f.kind==="moment"))
  const read=await media.GET(new Request(origin+"?id="+id,{headers:{cookie,range:"bytes=0-2"}}))
  assert.equal(read.status,206);assert.equal(await read.text(),"old")
  console.log("PASS retired moments and owner-only archive")

} finally {
  await dispose();
}
