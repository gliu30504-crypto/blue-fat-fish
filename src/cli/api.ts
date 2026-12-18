/** The only network path in the project. This module is never bundled for the browser. */
import { header } from "../art/raster.ts";
import { decode, readArtwork } from "./imaging.ts";
import type { Plan } from "../art/plan.ts";

export const modelDefault = "gpt-image-2.5-sunburst";
export const endpoint = "https://api.openai.com/v1/images/edits";
const maxResponse = 42 * 1024 * 1024;
type ClientOpts = {
  plan: Plan;
  references: (string | Uint8Array)[];
  model: string;
  send: boolean;
  token?: string | undefined;
  transport?: typeof fetch;
};

/** Use a fresh PNG to discard original filenames and ancillary metadata. */
export function validateModel(model: string) {
  if (!/^gpt-image-[a-z0-9.-]{1,55}$/.test(model)) throw Error("模型名称应以 gpt-image- 开头");
}
export async function prepareRequest(plan: Plan, files: (string | Uint8Array)[], model: string) {
  if (files.length !== plan.references) throw Error("参考图数量与创作单不符");
  validateModel(model);
  const form = new FormData();
  const fields: Record<string, string> = {
    model,
    prompt: plan.prompt,
    size: "1024x1024",
    quality: "high",
    n: "1",
    output_format: "png",
  };
  // GPT Image 2 doesn't accept manual input_fidelity or transparent output.
  if (model !== "gpt-image-2" && !/^gpt-image-2-20/.test(model)) fields.background = "transparent";
  if (/^gpt-image-1(\.5)?$/.test(model)) fields.input_fidelity = "high";
  for (const [key, value] of Object.entries(fields)) form.append(key, value);
  for (const [i, file] of files.entries()) {
    const { sheet } = await decode(typeof file === "string" ? readArtwork(file) : file);
    const bytes = sheet.toBuffer("image/png");
    if (bytes.length > 20 * 1024 * 1024) throw Error("转为 PNG 后超过 20 MiB，请先缩小参考图");
    form.append(
      "image[]",
      new Blob([new Uint8Array(bytes)], { type: "image/png" }),
      "reference-" + (i + 1) + ".png",
    );
  }
  return form;
}

async function unpack(response: Response) {
  if (!response.ok) {
    const hint =
      response.status === 401
        ? "检查 API 密钥"
        : response.status === 403
          ? "检查访问权限"
          : response.status === 429
            ? "检查额度或频率"
            : response.status === 400
              ? "检查模型是否支持所选参数"
              : "请检查服务状态";
    throw Error("图像服务 HTTP " + response.status + "，" + hint + "。未自动重试。");
  }
  if (!response.body || Number(response.headers.get("content-length") ?? 0) > maxResponse)
    throw Error("返回数据为空或过大");
  const reader = response.body.getReader();
  let size = 0;
  const pieces: Uint8Array[] = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxResponse) {
      await reader.cancel();
      throw Error("图像服务响应过大");
    }
    pieces.push(value);
  }
  try {
    const obj = JSON.parse(Buffer.concat(pieces).toString("utf8"));
    const encoded = obj?.data?.[0]?.b64_json;
    if (typeof encoded !== "string" || !encoded.length || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded))
      throw Error();
    const png = Buffer.from(encoded, "base64");
    if (header(png).format !== "png") throw Error();
    await decode(png);
    return png;
  } catch {
    throw Error("图像服务没有返回可读取的 PNG，未保存无效结果");
  }
}

export async function requestArt({
  plan,
  references,
  model,
  send,
  token,
  transport = fetch,
}: ClientOpts) {
  if (!send) throw Error("尚未授权发送");
  if (!token?.trim()) throw Error("缺少 OPENAI_API_KEY，只需在本机环境中设置");
  const body = await prepareRequest(plan, references, model);
  let response: Response;
  try {
    response = await transport(endpoint, {
      method: "POST",
      headers: { Authorization: "Bearer " + token.trim() },
      body,
      redirect: "error",
      signal: AbortSignal.timeout(240000),
    });
  } catch {
    throw Error("连接失败或超时。服务可能已经处理本次请求，请核实用量后再试。");
  }
  return unpack(response);
}
export async function sendOnce(options: Omit<ClientOpts, "token" | "transport">) {
  return requestArt({ ...options, token: process.env.OPENAI_API_KEY });
}
