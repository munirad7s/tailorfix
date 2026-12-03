import flow from "../public/screens/flow.json";

export const FPS = 30;
export const SCREEN_W = 600;
export const SCALE = SCREEN_W / 390;
export const SCREEN_H = Math.round(844 * SCALE);
export const STATUS_H = 47 * SCALE;
export const PAGE_H = flow.height * SCALE;

export type Box = { x: number; y: number; w: number; h: number };

type Step = {
  screen?: string;
  enter?: "start" | "push" | "swap";
  tap?: Box;
  scroll?: string[];
};

export type Segment =
  | { kind: "hold"; img: string; dur: number; page: number }
  | { kind: "tap"; img: string; box: Box; dur: number; page: number }
  | { kind: "push" | "swap" | "loop"; from: string; to: string; dur: number; page: number }
  | { kind: "scroll"; frames: string[]; dur: number; page: number };

const HOLD = { start: 45, push: 30, swap: 18, last: 75 };
const TAP = 16;
const PUSH = 16;
const SWAP = 7;
const LOOP = 18;

function build(steps: Step[]): Segment[] {
  const segments: Segment[] = [];
  let current = "";
  let page = 0;
  for (const step of steps) {
    if (step.screen) {
      if (step.enter === "start") {
        segments.push({ kind: "hold", img: step.screen, dur: HOLD.start, page });
      } else if (step.enter === "push") {
        page++;
        segments.push({ kind: "push", from: current, to: step.screen, dur: PUSH, page });
        segments.push({ kind: "hold", img: step.screen, dur: HOLD.push, page });
      } else {
        segments.push({ kind: "swap", from: current, to: step.screen, dur: SWAP, page });
        segments.push({ kind: "hold", img: step.screen, dur: HOLD.swap, page });
      }
      current = step.screen;
    }
    if (step.tap) segments.push({ kind: "tap", img: current, box: step.tap, dur: TAP, page });
    if (step.scroll) {
      segments.push({ kind: "scroll", frames: step.scroll, dur: step.scroll.length, page });
      current = step.scroll[step.scroll.length - 1];
    }
  }
  const last = segments[segments.length - 1];
  if (last.kind === "hold") last.dur = HOLD.last;
  const first = (steps[0] as Step).screen as string;
  segments.push({ kind: "loop", from: current, to: first, dur: LOOP, page: 0 });
  return segments;
}

export const SEGMENTS = build(flow.steps as Step[]);
export const DURATION = SEGMENTS.reduce((sum, s) => sum + s.dur, 0);
export const PAGES = SEGMENTS.reduce((max, s) => Math.max(max, s.page), 0) + 1;

// which page the flow shows at a frame, and since when
export function pageAt(frame: number): { page: number; since: number } {
  let t = 0;
  let page = 0;
  let since = 0;
  for (const s of SEGMENTS) {
    if (s.page !== page) {
      page = s.page;
      since = t;
    }
    if (frame < t + s.dur) break;
    t += s.dur;
  }
  return { page, since };
}
