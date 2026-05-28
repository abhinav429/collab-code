const JS_ONLY_MESSAGE =
  "Run is supported for JavaScript only in this version."

/**
 * @typedef {Object} RunEntry
 * @property {string} id
 * @property {string} username
 * @property {string} language
 * @property {number} createdAt
 * @property {"success"|"error"} status
 * @property {string} output
 */

/**
 * @param {Object} params
 * @param {string} params.username
 * @param {string} params.language
 * @param {"success"|"error"} params.status
 * @param {string} params.output
 * @returns {RunEntry}
 */
export function createRunEntry({ username, language, status, output }) {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    username: username.trim() || "guest",
    language,
    createdAt: Date.now(),
    status,
    output,
  }
}

/**
 * @param {import("yjs").Array<string>} yRuns
 * @returns {RunEntry[]}
 */
export function parseRunsFromYArray(yRuns) {
  const entries = []
  for (const raw of yRuns.toArray()) {
    try {
      const parsed = typeof raw === "string" ? JSON.parse(raw) : raw
      if (parsed?.id && parsed?.createdAt != null) {
        entries.push(parsed)
      }
    } catch {
      // skip corrupt entries
    }
  }
  return entries.sort((a, b) => b.createdAt - a.createdAt)
}

/**
 * @param {import("yjs").Array<string>} yRuns
 * @param {RunEntry} entry
 * @param {number} [maxRuns=50]
 */
export function appendRunToDoc(yRuns, entry, maxRuns = 50) {
  yRuns.push([JSON.stringify(entry)])
  if (yRuns.length > maxRuns) {
    yRuns.delete(0, yRuns.length - maxRuns)
  }
}

export function nonJavaScriptRunResult() {
  return {
    status: /** @type {const} */ ("error"),
    output: JS_ONLY_MESSAGE,
  }
}
