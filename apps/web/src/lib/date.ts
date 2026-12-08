const bookmarkDateFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

export function formatBookmarkDate(timestamp: number): string {
  return bookmarkDateFormatter.format(new Date(timestamp))
}
