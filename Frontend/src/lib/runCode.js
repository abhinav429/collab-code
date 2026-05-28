/**
 * Execute editor contents as JavaScript in a limited scope (browser).
 * @param {string} code
 * @returns {{ status: "success"|"error", output: string }}
 */
export function runJavaScriptInBrowser(code) {
  if (!code.trim()) {
    return { status: "error", output: "Nothing to run. Add some code first." }
  }

  const logs = []
  const fakeConsole = {
    log: (...args) => logs.push(args.map(String).join(" ")),
    error: (...args) => logs.push("[error] " + args.map(String).join(" ")),
    warn: (...args) => logs.push("[warn] " + args.map(String).join(" ")),
  }

  try {
    const fn = new Function("console", `"use strict";\n${code}`)
    const result = fn(fakeConsole)
    const lines = [...logs]
    if (result !== undefined) {
      lines.push(String(result))
    }
    return {
      status: "success",
      output: lines.length ? lines.join("\n") : "(no output)",
    }
  } catch (err) {
    return {
      status: "error",
      output: err?.message || String(err),
    }
  }
}
