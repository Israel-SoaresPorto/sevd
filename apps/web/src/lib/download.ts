export function buildBackupFilename(
  extension: 'json' | 'md',
  timestamp: number = Date.now(),
): string {
  const datePart = new Date(timestamp).toISOString().slice(0, 10)
  return `sevd-backup-${datePart}.${extension}`
}

export function downloadTextFile(
  filename: string,
  content: string,
  mimeType: string,
): void {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.style.display = 'none'
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
