import { formatLocalDay } from './dates'

/** Saves a file from the server in the admin's downloads. */
function saveFile(file: Blob, name: string): void {
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  // Not at once: the browser must start reading it first.
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

/** The responseHandler of every Excel endpoint. The file goes to the downloads, such as deals-report-2026-12-27.xlsx. */
export function downloadExcel(name: string) {
  return async (response: Response) => {
    // An error is JSON with a message, not a file.
    if (!response.ok) {
      return response.json()
    }
    saveFile(await response.blob(), `${name}-${formatLocalDay(new Date().toISOString())}.xlsx`)

    return null
  }
}
