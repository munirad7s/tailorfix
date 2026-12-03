import { Composition, Still } from "remotion";
import { Screen } from "./Screen";
import { Phone, PHONE_H, PHONE_W } from "./Phone";
import { Showcase } from "./Showcase";
import { DURATION, FPS, SCREEN_H, SCREEN_W } from "./flow";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Screen" component={Screen} durationInFrames={DURATION} fps={FPS} width={SCREEN_W} height={SCREEN_H} />
    <Still id="PhonePoster" component={Phone} width={PHONE_W} height={PHONE_H} />
    <Composition id="Showcase" component={Showcase} durationInFrames={DURATION} fps={FPS} width={1920} height={1080} />
  </>
);
