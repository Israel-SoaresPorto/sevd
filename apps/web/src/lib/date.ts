const bookmarkDateFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

const backupDateTimeFormatter = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

export function formatBookmarkDate(timestamp: number): string {
  return bookmarkDateFormatter.format(new Date(timestamp))
}

export function formatBackupDateTime(timestamp: number): string {
  return backupDateTimeFormatter.format(new Date(timestamp))
}
