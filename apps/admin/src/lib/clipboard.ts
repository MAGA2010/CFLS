/** Clipboard with a fallback for non-secure origins (http://127.0.0.1 is secure, LAN is not). */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Fall through to the legacy path.
  }
  try {
    const element = document.createElement('textarea')
    element.value = text
    element.setAttribute('readonly', '')
    element.style.position = 'fixed'
    element.style.opacity = '0'
    document.body.appendChild(element)
    element.select()
    const copied = document.execCommand('copy')
    element.remove()
    return copied
  } catch {
    return false
  }
}
