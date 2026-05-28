function copyViaExecCommand(text) {
  try {
    const textarea = document.createElement("textarea")
    textarea.value = text
    textarea.setAttribute("readonly", "")
    textarea.style.position = "fixed"
    textarea.style.left = "-9999px"
    textarea.style.top = "0"
    document.body.appendChild(textarea)
    textarea.focus()
    textarea.select()
    textarea.setSelectionRange(0, text.length)
    const ok = document.execCommand("copy")
    document.body.removeChild(textarea)
    return ok
  } catch {
    return false
  }
}

/**
 * Run before Monaco loads. On HTTP ALB, navigator.clipboard is missing;
 * Monaco's Safari workaround calls clipboard.write() on every click → crash.
 */
export function installClipboardPolyfill() {
  if (typeof navigator === "undefined") return
  if (window.isSecureContext && navigator.clipboard?.writeText) return

  const writeText = async (text) => {
    if (!copyViaExecCommand(String(text))) {
      throw new DOMException("Copy failed", "NotAllowedError")
    }
  }

  /** Monaco WebKit path calls this on click; must exist and return a Promise. */
  const write = async () => {
    throw new DOMException("Clipboard write not available", "NotAllowedError")
  }

  const readText = async () => {
    throw new DOMException("Clipboard read not available", "NotAllowedError")
  }

  try {
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText, write, readText },
      configurable: true,
    })
  } catch {
    navigator.clipboard = { writeText, write, readText }
  }
}

/**
 * Copy text on HTTP (ALB) and HTTPS.
 */
export async function copyTextToClipboard(text) {
  if (!window.isSecureContext) {
    return copyViaExecCommand(text)
  }

  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // fall through
    }
  }

  return copyViaExecCommand(text)
}
