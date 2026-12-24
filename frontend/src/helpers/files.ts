/** Saves a file from the server in the admin's downloads. */
export function saveFile(file: Blob, name: string): void {
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  // Not at once: the browser must start reading it first.
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
