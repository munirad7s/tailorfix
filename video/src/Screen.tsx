import { AbsoluteFill, Easing, Img, interpolate, Series, staticFile, useCurrentFrame } from "remotion";
import { loadFont } from "@remotion/fonts";
import { Box, PAGE_H, SCALE, SCREEN_H, SCREEN_W, SEGMENTS, Segment, STATUS_H } from "./flow";

export const FONT = "Zalando Sans";
loadFont({ family: FONT, url: staticFile("fonts/zalando-sans.woff2"), weight: "200 900" });

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const out = Easing.bezier(0.2, 0.8, 0.2, 1);

const Page: React.FC<{ img: string; style?: React.CSSProperties }> = ({ img, style }) => (
  <Img
    src={staticFile(`screens/${img}`)}
    style={{ position: "absolute", left: 0, top: 0, width: SCREEN_W, height: PAGE_H, ...style }}
  />
);

// a finger lands on the target, presses and lifts; a ring spreads as it lets go
const Tap: React.FC<{ box: Box }> = ({ box }) => {
  const f = useCurrentFrame();
  const size = 46 * SCALE;
  const appear = interpolate(f, [0, 5], [0, 1], { ...clamp, easing: out });
  const press = interpolate(f, [5, 8, 11], [1, 0.82, 1], clamp);
  const lift = interpolate(f, [10, 16], [1, 0], clamp);
  const ring = interpolate(f, [9, 16], [1, 2.1], { ...clamp, easing: out });
  const center = { left: (box.x + box.w / 2) * SCALE - size / 2, top: (box.y + box.h / 2) * SCALE - size / 2 };
  const dot: React.CSSProperties = { position: "absolute", width: size, height: size, borderRadius: "50%", ...center };
  return (
    <>
      <div
        style={{
          ...dot,
          border: `${2.5 * SCALE}px solid rgba(255,255,255,0.9)`,
          opacity: f >= 9 ? lift * 0.8 : 0,
          transform: `scale(${ring})`,
        }}
      />
      <div
        style={{
          ...dot,
          background: "rgba(110,110,115,0.5)",
          border: `${2.5 * SCALE}px solid rgba(255,255,255,0.95)`,
          boxShadow: "0 4px 14px rgba(0,0,0,0.3)",
          opacity: appear * lift,
          transform: `scale(${(1.35 - 0.35 * appear) * press})`,
        }}
      />
    </>
  );
};

const Push: React.FC<{ from: string; to: string; dur: number }> = ({ from, to, dur }) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [0, dur], [0, 1], { ...clamp, easing: out });
  return (
    <>
      <Page img={from} style={{ transform: `translateX(${-28 * p}%)` }} />
      <div style={{ position: "absolute", inset: 0, background: "#000", opacity: 0.14 * p }} />
      <Page
        img={to}
        style={{ transform: `translateX(${100 * (1 - p)}%)`, boxShadow: "-12px 0 30px rgba(0,0,0,0.18)" }}
      />
    </>
  );
};

const Fade: React.FC<{ from: string; to: string; dur: number }> = ({ from, to, dur }) => {
  const f = useCurrentFrame();
  return (
    <>
      <Page img={from} />
      <Page img={to} style={{ opacity: interpolate(f, [0, dur], [0, 1], clamp) }} />
    </>
  );
};

// back to the start: the last page fades to white, the first fades in from it
const Restart: React.FC<{ from: string; to: string; dur: number }> = ({ from, to, dur }) => {
  const f = useCurrentFrame();
  return (
    <>
      <Page img={from} style={{ opacity: interpolate(f, [0, dur / 2], [1, 0], clamp) }} />
      <Page img={to} style={{ opacity: interpolate(f, [dur / 2, dur], [0, 1], clamp) }} />
    </>
  );
};

const Scroll: React.FC<{ frames: string[] }> = ({ frames }) => {
  const f = useCurrentFrame();
  return <Page img={frames[Math.min(frames.length - 1, f)]} />;
};

function show(s: Segment) {
  switch (s.kind) {
    case "hold":
      return <Page img={s.img} />;
    case "tap":
      return (
        <>
          <Page img={s.img} />
          <Tap box={s.box} />
        </>
      );
    case "push":
      return <Push from={s.from} to={s.to} dur={s.dur} />;
    case "swap":
      return <Fade from={s.from} to={s.to} dur={s.dur} />;
    case "loop":
      return <Restart from={s.from} to={s.to} dur={s.dur} />;
    case "scroll":
      return <Scroll frames={s.frames} />;
  }
}

const Signal = () => (
  <svg width={18 * SCALE} height={12 * SCALE} viewBox="0 0 18 12">
    {[0, 1, 2, 3].map((i) => (
      <rect key={i} x={i * 4.8} y={9 - i * 3} width={3.2} height={3 + i * 3} rx={0.9} fill="#000" />
    ))}
  </svg>
);

const Wifi = () => (
  <svg width={16 * SCALE} height={12 * SCALE} viewBox="0 0 16 12" fill="none" stroke="#000" strokeWidth={2} strokeLinecap="round">
    <path d="M1.5 4.3a9.5 9.5 0 0 1 13 0" />
    <path d="M4.2 7.1a5.6 5.6 0 0 1 7.6 0" />
    <circle cx={8} cy={10.2} r={1.1} fill="#000" stroke="none" />
  </svg>
);

const Battery = () => (
  <svg width={27 * SCALE} height={13 * SCALE} viewBox="0 0 27 13">
    <rect x={0.5} y={0.5} width={23} height={12} rx={3.6} fill="none" stroke="#000" strokeOpacity={0.4} />
    <rect x={2.3} y={2.3} width={17} height={8.4} rx={2.2} fill="#000" />
    <path d="M25 4.4v4.2a2.2 2.2 0 0 0 0-4.2z" fill="#000" fillOpacity={0.45} />
  </svg>
);

const StatusBar = () => (
  <div style={{ position: "absolute", left: 0, top: 0, width: SCREEN_W, height: STATUS_H, background: "#fff" }}>
    <div
      style={{
        position: "absolute",
        left: 0,
        width: SCREEN_W * 0.33,
        top: 17 * SCALE,
        textAlign: "center",
        font: `640 ${17 * SCALE}px/${20 * SCALE}px "${FONT}"`,
        color: "#000",
      }}
    >
      9:41
    </div>
    <div
      style={{
        position: "absolute",
        left: SCREEN_W / 2 - 63 * SCALE,
        top: 11 * SCALE,
        width: 126 * SCALE,
        height: 37 * SCALE,
        borderRadius: 19 * SCALE,
        background: "#000",
      }}
    />
    <div
      style={{
        position: "absolute",
        right: 0,
        width: SCREEN_W * 0.33,
        top: 19 * SCALE,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        gap: 6 * SCALE,
      }}
    >
      <Signal />
      <Wifi />
      <Battery />
    </div>
  </div>
);

// the prototype on a phone screen: status bar on top, the app below it
export const Screen: React.FC = () => (
  <AbsoluteFill style={{ background: "#fff", width: SCREEN_W, height: SCREEN_H }}>
    <div style={{ position: "absolute", left: 0, top: STATUS_H, width: SCREEN_W, height: PAGE_H, overflow: "hidden" }}>
      <Series>
        {SEGMENTS.map((s, i) => (
          <Series.Sequence key={i} durationInFrames={s.dur} layout="none">
            {show(s)}
          </Series.Sequence>
        ))}
      </Series>
    </div>
    <StatusBar />
  </AbsoluteFill>
);
