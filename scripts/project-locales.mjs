import fs from "node:fs";
import path from "node:path";
import { parse } from "../vendor/acorn.mjs";

const keyPattern = /^msg\.[a-z][\w-]*\.[a-z][\w-]*\.[a-z][\w.-]*$/i;

function localeKeys(file) {
  const { body } = parse(fs.readFileSync(file, "utf8"), { ecmaVersion: "latest", sourceType: "module" });
  if (body.length !== 1 || body[0].type !== "ExportDefaultDeclaration" || body[0].declaration.type !== "ObjectExpression") {
    throw new Error("LOCALE_DICTIONARY: use one export default object in " + file);
  }
  const result = new Set();
  for (const property of body[0].declaration.properties) {
    const key = property.key?.value ?? property.key?.name;
    if (property.type !== "Property" || property.computed || property.kind !== "init"
        || !keyPattern.test(key ?? "") || typeof property.value.value !== "string" || !property.value.value.trim() || result.has(key)) {
      throw new Error("LOCALE_DICTIONARY: expected a unique msg.page.category.name key and non-empty text in " + file + ": " + key);
    }
    result.add(key);
  }
  return result;
}

export function verifyProjectLocales(project) {
  const directory = path.join(project, "src/i18n");
  if (!fs.existsSync(directory)) return;
  const zh = localeKeys(path.join(directory, "locales/zh-cn.js"));
  const en = localeKeys(path.join(directory, "locales/en.js"));
  const missingEnglish = [...zh].filter(key => !en.has(key));
  const missingChinese = [...en].filter(key => !zh.has(key));
  if (missingEnglish.length || missingChinese.length) {
    throw new Error("LOCALE_KEYS_MISMATCH: English missing [" + missingEnglish.join(", ") + "]; Chinese missing [" + missingChinese.join(", ") + "]");
  }
}
