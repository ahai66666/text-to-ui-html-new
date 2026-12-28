import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { deriveProjectEntryName } from "./project-preview-host.mjs";

const templates = fileURLToPath(new URL("../assets/project-scaffold/", import.meta.url));
const slugPattern = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

function reserveChild(parent, name) {
  for (let suffix = 1; ; suffix++) {
    const directory = path.join(parent, suffix === 1 ? name : name + "-" + suffix);
    try {
      fs.mkdirSync(directory);
      return directory;
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
    }
  }
}

export function prepareProjectSources(project, pageId) {
  if (!slugPattern.test(pageId ?? "")) throw new Error("Invalid project page id");
  const source = path.join(project, "src");
  for (const directory of ["pages/" + pageId + "/components", "api/mock", "assets/uploads"]) {
    fs.mkdirSync(path.join(source, directory), { recursive: true });
  }
  try {
    fs.copyFileSync(path.join(templates, "README.md"), path.join(source, "README.md"), fs.constants.COPYFILE_EXCL);
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
  }
  return source;
}

export function initPageProject({ artifactFolder, projectDir, name, inputFile, multilingual = false }) {
  if (artifactFolder && projectDir) throw new Error("Use --artifact-folder or --project-dir");
  const input = inputFile ? JSON.parse(fs.readFileSync(path.resolve(inputFile), "utf8")) : null;
  const pageId = input?.id ?? name;
  const slug = name ?? pageId;
  if (!slugPattern.test(slug ?? "") || !slugPattern.test(pageId ?? "")) {
    throw new Error("Provide a lowercase kebab-case --name and a valid page id in --input, if supplied");
  }

  const target = projectDir && path.resolve(projectDir);
  const parent = target ? path.dirname(target) : path.resolve(artifactFolder || process.env.ARTIFACT_FOLDER || ".");
  fs.mkdirSync(parent, { recursive: true });
  const realParent = fs.realpathSync(parent);
  const project = target ? path.join(realParent, path.basename(target)) : reserveChild(realParent, slug);
  if (target) {
    try { fs.mkdirSync(project); }
    catch (error) {
      if (error.code !== "EEXIST") throw error;
      throw new Error("Project directory already exists: " + project);
    }
  }

  const source = prepareProjectSources(project, pageId);
  if (multilingual) fs.cpSync(path.join(templates, "i18n"), path.join(source, "i18n"), { recursive: true, errorOnExist: true, force: false });
  const pageInput = path.join(project, "page-input.json");
  if (input) fs.writeFileSync(pageInput, JSON.stringify(input, null, 2) + "\n", { flag: "wx" });

  return {
    ok: true, project, pageId, source, pageInput,
    plannedEntry: path.join(project, deriveProjectEntryName(project)),
    pageDirectory: path.join(source, "pages", pageId),
    multilingual,
    status: "initialized"
  };
}
