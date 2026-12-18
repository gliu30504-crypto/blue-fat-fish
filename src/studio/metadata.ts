import { kinds, sourceNames, type Card, parseCatalog } from "../art/catalog.ts";
import { recipes, moods } from "../art/recipes.ts";
import { dialog, esc, get, icon, modal, notify } from "./ui.ts";
import { isLocal } from "./state.ts";
import { resetOrigin } from "./editor.ts";

function options(values: Record<string, string>, current: string) {
  return Object.entries(values)
    .map(
      ([value, label]) =>
        '<option value="' +
        value +
        '"' +
        (current === value ? " selected" : "") +
        ">" +
        esc(label) +
        "</option>",
    )
    .join("");
}

export function editInfo(c: Card, onChange: () => void) {
  if (!isLocal(c)) return;
  const categories = {
    unsorted: "未分类",
    ...Object.fromEntries(moods.map((k) => [k, recipes[k].name])),
  };
  dialog(
    `<form id="metadata" class="modal-main">
    <h2 id="dialog-title">整理素材</h2>
    <p>名称、分类和描述会随工程一起保存。请避免填写私人信息。</p>
    <label>显示名称<input type="text" name="title" value="${esc(c.title)}" required maxlength="80"></label>
    <div class="meta-selects">
      <label>类型<select name="kind">${options(kinds, c.kind)}</select></label>
      <label>情绪<select name="mood">${options(categories, c.mood)}</select></label>
      <label>来源<select name="source">${options(sourceNames, c.source)}</select></label>
    </div>
    <label>画面描述<textarea name="alt" rows="2" required maxlength="220">${esc(c.alt)}</textarea></label>
    <label>标签，用逗号分隔<input name="tags" type="text" value="${esc(c.tags.join("，"))}" placeholder="上班，困，早八"></label>
    <div class="fine">「可改字」适合无字底图。有字的原表情、示例和参考图将保留原样。许可仍需核实。</div>
    <p class="bad" id="meta-error" role="alert"></p>
    <div class="actions"><button class="primary" type="submit">${icon("check", 17)}保存信息</button>
      <button data-do="close" class="textlink" type="button">取消</button></div>
    </form>`,
    "metadata-dialog",
  );
  get<HTMLFormElement>("#metadata").addEventListener("submit", (e) => {
    e.preventDefault();
    try {
      const fields = Object.fromEntries(new FormData(e.currentTarget as HTMLFormElement));
      if (c.design.caption && fields.kind !== "editable")
        throw Error("这张图还有排字。请先清空台词，再更改类型。");
      const item = parseCatalog({
        version: 1,
        items: [
          {
            ...fields,
            id: "work",
            file: "work.png",
            rights: { state: "review" },
            design: c.design,
            tags: String(fields.tags)
              .split(/[,，]/)
              .map((x) => x.trim())
              .filter(Boolean),
          },
        ],
      })[0];
      const { title, alt, kind, source, mood, tags } = item;
      Object.assign(c, { title, alt, kind, source, mood, tags });
      resetOrigin(c);
      modal.close();
      onChange();
      notify("已更新素材信息，离开前记得保存工程");
    } catch (err) {
      get("#meta-error").textContent = err instanceof Error ? err.message : "请检查表单";
    }
  });
}
