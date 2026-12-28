import { frameworkLabels, sourceFor } from "./catalog-helpers.js";

const list = (values) => Array.isArray(values) ? values.filter(Boolean) : [];

export const contractInspectorData = (component, framework) => ({
  id: component.id ?? "",
  framework,
  frameworkLabel: frameworkLabels[framework] ?? framework,
  logicalName: component.logicalName,
  source: sourceFor(component, framework),
  variants: list(component.variants),
  states: list(component.allowedStates?.length ? component.allowedStates : component.states),
  props: list(component.props),
  slots: list(component.slots),
  behaviors: list(component.behaviors),
  tokenRoles: list(component.tokenRoles),
  note: component.contractNotes ?? ""
});

export const contractInspectorGroups = (component, framework) => {
  const data = contractInspectorData(component, framework);
  const rows = [];
  if (data.id) rows.push(["组件 ID", data.id]);
  if (data.variants.length) rows.push(["支持变体", data.variants.join(" · ")]);
  if (data.states.length) rows.push(["支持状态", data.states.join(" · ")]);
  if (data.props.length) rows.push(["可传参数", data.props.join(" · ")]);
  return rows.length ? [{ label: "使用说明", rows }] : [];
};

export const renderContractInspectorBodyHtml = (component, framework, escapeHtml, meta = {}) => {
  const data = contractInspectorData(component, framework);
  const contexts = list(meta?.contexts);
  const rows = [];

  if (data.id) {
    rows.push(`<div class="tui-contract-inspector__row"><dt>组件 ID</dt><dd><code class="tui-contract-inspector__id">${escapeHtml(data.id)}</code></dd></div>`);
  }
  if (data.variants.length) {
    rows.push(`<div class="tui-contract-inspector__row"><dt>支持变体</dt><dd>${data.variants.map((item) => `<span class="tui-contract-inspector__chip">${escapeHtml(item)}</span>`).join("")}</dd></div>`);
  }
  if (data.states.length) {
    rows.push(`<div class="tui-contract-inspector__row"><dt>支持状态</dt><dd>${data.states.map((item) => `<span class="tui-contract-inspector__chip">${escapeHtml(item)}</span>`).join("")}</dd></div>`);
  }
  if (data.props.length) {
    rows.push(`<div class="tui-contract-inspector__row"><dt>可传参数</dt><dd>${data.props.map((item) => `<code class="tui-contract-inspector__chip">${escapeHtml(item)}</code>`).join("")}</dd></div>`);
  }
  if (contexts.length) {
    rows.push(`<div class="tui-contract-inspector__row"><dt>适用场景</dt><dd>${contexts.map((item) => `<span class="tui-contract-inspector__chip tui-contract-inspector__chip--context">${escapeHtml(item)}</span>`).join("")}</dd></div>`);
  }

  return `<div class="tui-contract-inspector__body">
    ${rows.length ? `<dl class="tui-contract-inspector__list">${rows.join("")}</dl>` : ""}
    ${data.note ? `<p class="tui-contract-inspector__note">${escapeHtml(data.note)}</p>` : ""}
  </div>`;
};
