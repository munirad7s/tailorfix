import logo from './logo.svg?raw'

export function Logo({ height = 24 }: { height?: number }) {
  return (
    <span className="logo-lockup" role="img" aria-label="Zalando TailorFix">
      <span
        className="logo"
        style={{ height, width: (height * 132) / 24 }}
        dangerouslySetInnerHTML={{ __html: logo.replace('width="132" height="24"', 'width="100%" height="100%"') }}
      />
      <span className="logo-tag" style={{ fontSize: Math.round(height * 0.44) }}>
        tailorfix
      </span>
    </span>
  )
}
