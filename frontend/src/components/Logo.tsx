import logo from './logo.svg?raw'

export function Logo({ height = 24 }: { height?: number }) {
  return (
    <span
      className="logo"
      role="img"
      aria-label="Zalando"
      style={{ height, width: (height * 132) / 24 }}
      dangerouslySetInnerHTML={{ __html: logo.replace('width="132" height="24"', 'width="100%" height="100%"') }}
    />
  )
}
