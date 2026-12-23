export const formatLocalTime = (dateTime: string | null) => {
  if (!dateTime) return '-'

  return new Date(dateTime).toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}

export const formatLocalDate = (dateTime: string | null) => {
  if (!dateTime) return '-'

  return new Date(dateTime).toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}