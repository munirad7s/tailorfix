import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { Phone, PHONE_H, PHONE_W } from "./Phone";
import { FONT } from "./Screen";
import { pageAt, PAGES } from "./flow";

// one line per page of the flow, in the order the video walks it
const CAPTIONS = [
  "Too big? Don't send it back.",
  "Tap Make it fit and pick the item.",
  "Say what should change.",
  "Tailor, repair café or do it yourself.",
  "Tailors near you, ready soonest first.",
  "Pick a time. Zalando covers €20.",
  "Booked. Pick it up fitted.",
];

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const PHONE_SCALE = 0.74;

const Caption: React.FC = () => {
  const frame = useCurrentFrame();
  const { page, since } = pageAt(frame);
  const p = interpolate(frame - since, [0, 14], [0, 1], { ...clamp, easing: Easing.bezier(0.2, 0.8, 0.2, 1) });
  return (
    <div style={{ position: "absolute", left: 150, top: 380, width: 820 }}>
      <div style={{ font: `500 30px/1.2 "${FONT}"`, color: "#5c6169", letterSpacing: "0.01em" }}>
        Make it fit · a TailorFix prototype
      </div>
      <div
        style={{
          marginTop: 28,
          font: `620 76px/1.08 "${FONT}"`,
          color: "#000",
          letterSpacing: "-0.015em",
          opacity: p,
          transform: `translateY(${(1 - p) * 26}px)`,
        }}
      >
        {CAPTIONS[page] ?? ""}
      </div>
      <div style={{ display: "flex", gap: 12, marginTop: 64 }}>
        {Array.from({ length: PAGES }, (_, i) => (
          <div
            key={i}
            style={{
              height: 10,
              width: i === page ? 64 : 22,
              borderRadius: 99,
              background: i === page ? "#000" : "#d2d8dd",
            }}
          />
        ))}
      </div>
    </div>
  );
};

// the phone on a white page with a line for each step: to share on its own
export const Showcase: React.FC = () => (
  <AbsoluteFill style={{ background: "#fff" }}>
    <Caption />
    <div
      style={{
        position: "absolute",
        left: 1230,
        top: (1080 - PHONE_H * PHONE_SCALE) / 2,
        width: PHONE_W,
        height: PHONE_H,
        transform: `scale(${PHONE_SCALE})`,
        transformOrigin: "top left",
        filter: "drop-shadow(0 30px 50px rgba(0,0,0,0.18))",
      }}
    >
      <Phone />
    </div>
  </AbsoluteFill>
);
