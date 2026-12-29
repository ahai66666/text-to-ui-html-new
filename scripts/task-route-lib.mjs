function normalize(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/([a-z0-9])([\p{Script=Han}])/gu, '$1 $2')
    .replace(/([\p{Script=Han}])([a-z0-9])/gu, '$1 $2')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function words(value) {
  return normalize(value).split(' ').filter(Boolean);
}

function hasHan(value) {
  return /\p{Script=Han}/u.test(value);
}

function routeTerms(route) {
  return [...new Set([route.id, ...(route.aliases ?? []), ...(route.domains ?? [])]
    .map(normalize)
    .filter(Boolean))];
}

function phraseOccurrences(queryWords, termWords) {
  const positions = [];
  if (!termWords.length || termWords.length > queryWords.length) return positions;
  for (let start = 0; start <= queryWords.length - termWords.length; start += 1) {
    if (termWords.every((word, offset) => queryWords[start + offset] === word)) {
      positions.push(Array.from({ length: termWords.length }, (_, offset) => start + offset));
    }
  }
  return positions;
}

export function findTaskRouteCandidates(query, routes) {
  const normalizedQuery = normalize(query);
  if (!normalizedQuery) return { kind: 'unmatched', candidates: [] };

  const termsByRoute = routes.map((route) => ({ route, terms: routeTerms(route) }));
  const exact = termsByRoute
    .filter(({ terms }) => terms.includes(normalizedQuery))
    .map(({ route }) => route);
  if (exact.length) return { kind: 'exact', candidates: exact, evidence: exact.map(route=>({id:route.id,matchedTerms:[normalizedQuery],match:'exact'})) };

  const queryWords = words(normalizedQuery);
  const completeMatches = new Map();
  const consumedPositions = new Set();

  for (const { route, terms } of termsByRoute) {
    for (const term of terms) {
      if (hasHan(term)) {
        const compactQuery = normalizedQuery.replaceAll(' ', '');
        const compactTerm = term.replaceAll(' ', '');
        if (compactQuery.includes(compactTerm)) {
          completeMatches.set(route.id, route);
          for (let index = 0; index < queryWords.length; index += 1) {
            if (queryWords[index].includes(compactTerm)) consumedPositions.add(index);
          }
        }
        continue;
      }
      const occurrences = phraseOccurrences(queryWords, words(term));
      if (!occurrences.length) continue;
      completeMatches.set(route.id, route);
      for (const occurrence of occurrences) for (const position of occurrence) consumedPositions.add(position);
    }
  }

  const partialMatches = new Map();
  for (let index = 0; index < queryWords.length; index += 1) {
    if (consumedPositions.has(index)) continue;
    const token = queryWords[index];
    if (hasHan(token) || token.length < 4) continue;
    for (const { route, terms } of termsByRoute) {
      if (terms.some((term) => !hasHan(term) && words(term).includes(token))) {
        partialMatches.set(route.id, route);
      }
    }
  }

  const candidates = new Map([...completeMatches, ...partialMatches]);
  if (!candidates.size) return { kind: 'unmatched', candidates: [] };
  return {
    kind: completeMatches.size ? 'phrase' : 'partial',
    candidates: routes.filter((route) => candidates.has(route.id)),
    evidence: routes.filter(route=>candidates.has(route.id)).map(route=>({id:route.id,match:completeMatches.has(route.id)?'phrase':'partial',matchedTerms:routeTerms(route).filter(term=>hasHan(term)?normalizedQuery.replaceAll(' ','').includes(term.replaceAll(' ','')):phraseOccurrences(queryWords,words(term)).length>0)}))
  };
}

export function selectTaskRoute(query, routes, explicitRouteId) {
  const match = findTaskRouteCandidates(query, routes);
  if (explicitRouteId) {
    const normalizedId = normalize(explicitRouteId);
    const route = routes.find((candidate) => normalize(candidate.id) === normalizedId);
    if (!route) {
      throw new Error(`Unknown task route '${explicitRouteId}'. Use a canonical task route ID: ${routes.map((item) => item.id).join(', ')}.`);
    }
    if (match.candidates.length && !match.candidates.some((candidate) => candidate.id === route.id)) {
      throw new Error(`Task route '${route.id}' conflicts with task '${query}'. Matching candidates: ${match.candidates.map((item) => item.id).join(', ')}.`);
    }
    return { route, source: 'explicit-task-route', candidates: match.candidates, evidence:match.evidence || [] };
  }

  if (match.candidates.length > 1) {
    // Disambiguate compound Chinese/English tasks by longest matched term and latest (head-noun) position.
    const compact = normalize(query).replaceAll(' ', '');
    // An embedded calendar shares the mail workbench. A separate settings
    // or contacts request still goes through the standard disambiguation.
    if (match.candidates.length === 2 && match.candidates.some(r => r.id === 'dashboard-or-settings')
        && /(?:coremail|邮件|邮箱|收件箱)/.test(compact) && /(?:日历|日程|calendar|schedule)$/.test(compact.replace(/(?:模块|场景|页面|月视图|周视图|安排|管理)$/, ''))) {
      const mail = match.candidates.find(r => r.id === 'communication-workbench');
      if (mail) return { route:mail, source:'embedded-calendar', candidates:match.candidates, evidence:match.evidence };
    }
    const scored = (match.evidence || []).map(ev => {
      let bestLen = 0, bestEnd = -1;
      for (const t of ev.matchedTerms || []) {
        const ct = t.replaceAll(' ', '');
        const end = compact.lastIndexOf(ct) + ct.length;
        if (end > bestEnd || (end === bestEnd && ct.length > bestLen)) {
          bestEnd = end;
          bestLen = ct.length;
        }
      }
      return { id: ev.id, score: bestEnd * 10 + bestLen, matchedTerms: ev.matchedTerms };
    }).sort((a, b) => b.score - a.score);
    if (scored.length >= 2 && scored[0].score > scored[1].score + 10) {
      const winner = match.candidates.find(item => item.id === scored[0].id);
      return { route: winner, source: 'disambiguated-head-noun', candidates: match.candidates, evidence: match.evidence || [] };
    }
    throw new Error(`Ambiguous task route for '${query}'. Candidates: ${match.candidates.map((item) => item.id).join(', ')}. Rerun with --task-route <route-id>.`);
  }
  return { route: match.candidates[0] ?? null, source: match.kind, candidates: match.candidates, evidence:match.evidence || [] };
}

export function selectTaskPattern(route, requested, reason, inspectorBase) {
  const selected = requested || route.layout;
  const allowed = route.allowedPatterns || [route.layout];
  if (!allowed.includes(selected)) throw new Error(`Task route ${route.id} does not allow Pattern ${selected}; allowed: ${allowed.join(", ")}`);
  if (selected !== route.layout && !String(reason || "").trim()) throw new Error("An alternative Pattern requires --pattern-reason; preserve the approved Demo information relationship");
  const base = selected === "pattern-d-inspector" ? inspectorBase || route.patternSelection?.inspectorBase : null;
  if (selected === "pattern-d-inspector" && (!["pattern-b-three-pane","pattern-c-tool-workspace"].includes(base) || !allowed.includes(base))) throw new Error("Inspector requires an allowed B or C base Pattern");
  if (inspectorBase && selected !== "pattern-d-inspector") throw new Error("--pattern-base only applies to Pattern D");
  return {id:selected,default:route.layout,source:requested?"explicit-pattern":"task-default",reason:String(reason || "Task default layout"),...(base?{base}:{})};
}
