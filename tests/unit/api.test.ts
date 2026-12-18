import { test } from "node:test";
import assert from "node:assert/strict";
import { artPlan } from "../../src/art/plan.ts";
import { requestArt, endpoint, prepareRequest, modelDefault } from "../../src/cli/api.ts";
import { fixture, withChunk } from "../support.ts";
import { header } from "../../src/art/raster.ts";

const bytes = withChunk(fixture().toBuffer("image/png"));
const plan = artPlan({ mood: "hug", caption: "不要发到服务端" });
const args = { plan, model: modelDefault, send: true, token: "test-only", references: [bytes] };
const answer = () => new Response(JSON.stringify({ data: [{ b64_json: bytes.toString("base64") }] }));

test("network is opt-in and requires a key before any request", async () => {
  let calls = 0;
  const transport = async () => {
    calls++;
    return answer();
  };
  await assert.rejects(() => requestArt({ ...args, send: false, transport }), /授权/);
  await assert.rejects(() => requestArt({ ...args, token: undefined, transport }), /OPENAI_API_KEY/);
  await assert.rejects(() => requestArt({ ...args, model: "https://invalid", transport }), /模型/);
  await assert.rejects(() => requestArt({ ...args, references: [], transport }), /数量/);
  assert.equal(calls, 0);
});

test("mocked edit request uses ordered anonymous, metadata-free PNGs and excludes caption", async () => {
  const second = fixture(740).toBuffer("image/jpeg", 95);
  const body = await prepareRequest({ ...plan, references: 2 }, [bytes, second], modelDefault);
  assert.equal(body.get("model"), modelDefault);
  assert.equal(body.get("quality"), "high");
  assert.equal(body.get("background"), "transparent");
  assert.equal(body.get("output_format"), "png");
  assert.equal(body.get("n"), "1");
  assert.ok(!String(body.get("prompt")).includes(plan.caption));
  assert.deepEqual(
    body.getAll("image[]").map((f) => (f as File).name),
    ["reference-1.png", "reference-2.png"],
  );
  for (const [i, part] of body.getAll("image[]").entries()) {
    const b = Buffer.from(await (part as File).arrayBuffer());
    assert.ok(!b.includes("discard-me-on-export"));
    assert.equal(header(b).width, [640, 740][i]);
    assert.equal(header(b).format, "png");
  }
  const legacy = await prepareRequest(plan, [bytes], "gpt-image-1.5");
  assert.equal(legacy.get("input_fidelity"), "high");
  const older = await prepareRequest(plan, [bytes], "gpt-image-2");
  assert.equal(older.has("background"), false);
  assert.equal(older.has("input_fidelity"), false);
});

test("mock transport gets one fixed endpoint, no redirects and no retries", async () => {
  let calls = 0,
    correct = false;
  const output = await requestArt({
    ...args,
    transport: async (url, opts) => {
      calls++;
      correct =
        url === endpoint &&
        opts?.method === "POST" &&
        opts?.redirect === "error" &&
        opts?.body instanceof FormData &&
        new Headers(opts.headers).get("Authorization") === "Bearer test-only";
      return answer();
    },
  });
  assert.deepEqual(output, bytes);
  assert.equal(correct, true);
  assert.equal(calls, 1);
});

test("HTTP failures, malformed results and huge payloads do not leak provider details", async () => {
  const cases: [() => Response, RegExp][] = [
    [() => new Response("private echoed token", { status: 401 }), /401/],
    [() => new Response("internal", { status: 429 }), /429/],
    [() => new Response("private", { headers: { "content-length": "999999999" } }), /过大/],
    [() => new Response("{}"), /PNG/],
    [() => new Response('{"data":[{"b64_json":"aGVsbG8="}]}'), /PNG/],
    [
      () => {
        throw Error("private");
      },
      /超时/,
    ],
  ];
  for (const [mock, msg] of cases) {
    let attempts = 0;
    await assert.rejects(
      () =>
        requestArt({
          ...args,
          transport: async () => {
            attempts++;
            return mock();
          },
        }),
      (err: Error) => {
        assert.match(err.message, msg);
        assert.doesNotMatch(err.message, /private|test-only|internal/);
        return true;
      },
    );
    assert.equal(attempts, 1);
  }
});
