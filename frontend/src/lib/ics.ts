function stamp(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
}

function escape(text: string): string {
  return text.replace(/[\\,;]/g, (c) => `\\${c}`).replace(/\n/g, '\\n')
}

export function downloadIcs(opts: { title: string; start: Date; end: Date; location: string; description: string }) {
  const body = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Zalando//Make it fit//EN',
    'BEGIN:VEVENT',
    `UID:${stamp(opts.start)}-${Math.random().toString(36).slice(2)}@zalando-make-it-fit`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(opts.start)}`,
    `DTEND:${stamp(opts.end)}`,
    `SUMMARY:${escape(opts.title)}`,
    `LOCATION:${escape(opts.location)}`,
    `DESCRIPTION:${escape(opts.description)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')
  const url = URL.createObjectURL(new Blob([body], { type: 'text/calendar' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'make-it-fit.ics'
  link.click()
  URL.revokeObjectURL(url)
}
