import { colorForUsername } from "../lib/presence.js"

export default function OutputPanel({ runs, className = "" }) {
  return (
    <div
      className={`border-t border-gray-700 bg-neutral-900/90 flex flex-col min-h-0 ${className}`}
      aria-label="Run output"
    >
      <div className="px-3 py-1.5 border-b border-gray-800 text-xs font-medium text-gray-400 uppercase tracking-wide">
        Output
      </div>
      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-3 min-h-0">
        {runs.length === 0 ? (
          <p className="text-xs text-gray-500">
            No runs yet. Click Run to execute JavaScript.
          </p>
        ) : (
          runs.map((run) => (
            <article
              key={run.id}
              className="text-xs border border-gray-800 rounded-md p-2 bg-neutral-950/60"
            >
              <header className="flex flex-wrap items-center gap-x-2 gap-y-1 mb-1">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: colorForUsername(run.username) }}
                  aria-hidden
                />
                <span className="font-medium text-gray-200">{run.username}</span>
                <span
                  className={
                    run.status === "success"
                      ? "text-emerald-400"
                      : "text-red-400"
                  }
                >
                  {run.status}
                </span>
                <span className="text-gray-500">{run.language}</span>
                <time
                  className="text-gray-500 ml-auto"
                  dateTime={new Date(run.createdAt).toISOString()}
                >
                  {new Date(run.createdAt).toLocaleTimeString()}
                </time>
              </header>
              <pre
                className={`whitespace-pre-wrap font-mono text-[11px] leading-relaxed ${
                  run.status === "success" ? "text-gray-300" : "text-red-300/90"
                }`}
              >
                {run.output}
              </pre>
            </article>
          ))
        )}
      </div>
    </div>
  )
}
