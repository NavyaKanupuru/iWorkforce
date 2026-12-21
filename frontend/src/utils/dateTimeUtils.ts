
export const formatLocalTime = (dateTime: string | null) => {
  if (!dateTime) return '-'

  return new Date(dateTime).toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}

export const formatLocalDate = (dateTime: string | null) => {
  if (!dateTime) return '-'

  return new Date(dateTime).toLocaleDateString(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}