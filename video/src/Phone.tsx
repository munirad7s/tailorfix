import { AbsoluteFill } from "remotion";
import { Screen } from "./Screen";
import { SCREEN_H, SCREEN_W } from "./flow";

const BEZEL = 26;
const EDGE = 6;
const SCREEN_R = 72;
export const PHONE_W = SCREEN_W + 2 * (BEZEL + EDGE);
export const PHONE_H = SCREEN_H + 2 * (BEZEL + EDGE);

// where the screen sits on the phone, in percent: the film plays its video there
export const SCREEN_BOX = {
  x: +(((BEZEL + EDGE) / PHONE_W) * 100).toFixed(3),
  y: +(((BEZEL + EDGE) / PHONE_H) * 100).toFixed(3),
  w: +((SCREEN_W / PHONE_W) * 100).toFixed(3),
  h: +((SCREEN_H / PHONE_H) * 100).toFixed(3),
  r: +((SCREEN_R / SCREEN_W) * 100).toFixed(3),
};

const metal = "linear-gradient(90deg, #5b5b60, #2c2c30 12%, #3a3a3f 50%, #2c2c30 88%, #5b5b60)";

const Button: React.FC<{ side: "left" | "right"; top: number; height: number }> = ({ side, top, height }) => (
  <div
    style={{
      position: "absolute",
      [side]: 0,
      top,
      width: EDGE + 4,
      height,
      borderRadius: 4,
      background: "linear-gradient(90deg, #47474c, #2a2a2e)",
    }}
  />
);

// a generic modern phone: metal band, black glass, rounded screen
export const Phone: React.FC = () => (
  <AbsoluteFill style={{ width: PHONE_W, height: PHONE_H }}>
    <Button side="left" top={250} height={64} />
    <Button side="left" top={360} height={120} />
    <Button side="left" top={505} height={120} />
    <Button side="right" top={420} height={190} />
    <div
      style={{
        position: "absolute",
        left: EDGE,
        top: EDGE,
        right: EDGE,
        bottom: EDGE,
        borderRadius: SCREEN_R + BEZEL,
        background: metal,
        boxShadow: "inset 0 0 0 1.5px rgba(255,255,255,0.18)",
      }}
    />
    <div
      style={{
        position: "absolute",
        left: EDGE + 6,
        top: EDGE + 6,
        right: EDGE + 6,
        bottom: EDGE + 6,
        borderRadius: SCREEN_R + BEZEL - 6,
        background: "#050506",
      }}
    />
    <div
      style={{
        position: "absolute",
        left: EDGE + BEZEL,
        top: EDGE + BEZEL,
        width: SCREEN_W,
        height: SCREEN_H,
        borderRadius: SCREEN_R,
        overflow: "hidden",
      }}
    >
      <Screen />
    </div>
  </AbsoluteFill>
);
