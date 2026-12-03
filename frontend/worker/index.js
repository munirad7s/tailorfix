// Static assets answer every request with the whole file. Safari plays a video only when the
// server answers byte ranges, so the videos come through here and get them.
export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (!url.pathname.endsWith('.mp4')) return env.ASSETS.fetch(request)
    const whole = await env.ASSETS.fetch(new Request(url, { method: 'GET' }))
    if (whole.status !== 200) return whole
    const headers = new Headers(whole.headers)
    headers.set('Accept-Ranges', 'bytes')
    const match = /^bytes=(\d*)-(\d*)$/.exec((request.headers.get('Range') || '').trim())
    if (!match || (match[1] === '' && match[2] === '')) {
      return new Response(request.method === 'HEAD' ? null : whole.body, { status: 200, headers })
    }
    const body = await whole.arrayBuffer()
    const size = body.byteLength
    const start = match[1] === '' ? Math.max(0, size - Number(match[2])) : Number(match[1])
    const end = match[1] === '' || match[2] === '' ? size - 1 : Math.min(Number(match[2]), size - 1)
    if (start > end || start >= size) {
      return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } })
    }
    headers.set('Content-Range', `bytes ${start}-${end}/${size}`)
    headers.set('Content-Length', String(end - start + 1))
    return new Response(request.method === 'HEAD' ? null : body.slice(start, end + 1), { status: 206, headers })
  },
}
