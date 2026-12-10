/** 微信小程序事件对象的最小取值工具（detail.value）。 */
export function eventValue(event: unknown): string | undefined {
  const detail = (event as { detail?: { value?: unknown } } | null)?.detail
  return typeof detail?.value === 'string' ? detail.value : undefined
}
