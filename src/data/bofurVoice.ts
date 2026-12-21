/**
 * Centralized Bofur Voice, Dialogue & Pose Catalog.
 *
 * Every line Bofur speaks or displays across the entire Learniverse flows
 * through this module so tone is unmistakably warm, cheerful, and pre-reader
 * friendly, and every static line maps cleanly to a drop-in recorded clip
 * (`assets/audio/bofur/<id>.ogg`) with automatic offline TTS fallback.
 */
import type { AssetId } from './assets';

export type BofurPose = 'idle' | 'waving' | 'happy' | 'listening' | 'thinking' | 'try-again';

export interface BofurLine {
  id: string;
  text: string;
  spoken?: string;
  pose: BofurPose;
  audioPath?: string;
  /** Flipped to true once a recorded .ogg clip is placed at audioPath */
  audioReady?: boolean;
}

export const POSE_ASSET_MAP: Record<BofurPose, AssetId> = {
  idle: 'bofur-pose-idle',
  waving: 'bofur-pose-waving',
  happy: 'bofur-pose-happy',
  listening: 'bofur-pose-listening',
  thinking: 'bofur-pose-thinking',
  'try-again': 'bofur-pose-try-again',
};

function line(id: string, text: string, pose: BofurPose = 'idle', spoken?: string): BofurLine {
  return {
    id,
    text,
    spoken: spoken ?? text,
    pose,
    audioPath: `assets/audio/bofur/${id.replace(/\./g, '-')}.mp3`,
    audioReady: true,
  };
}

export const BOFUR_LINES = {
  // ---- Home & Global ----
  'home.hello': line('home.hello', 'Woof! Hi friend! Pick a planet and let’s explore!', 'waving'),
  'home.bofurTap': line('home.bofurTap', 'Hi! I’m Bofur the space corgi! Tap any planet to play!', 'happy'),
  'home.rocketTap': line('home.rocketTap', 'Zoom! Blast off into the Learniverse!', 'happy'),
  'home.moonTap': line('home.moonTap', 'Twinkle, twinkle! The smiling moon says hello!', 'waving'),
  'audio.on': line('audio.on', 'Sound is on! Now you can hear me!', 'happy'),
  'audio.off': line('audio.off', 'Quiet mode! Tap the speaker button whenever you want my voice back.', 'idle'),
  'grownups.enter': line('grownups.enter', 'Grown-ups corner! Adjust comfort settings or check progress.', 'idle'),
  'grownups.copied': line('grownups.copied', 'Progress copied! Ready to share with a teacher or parent.', 'happy'),
  'grownups.resetDone': line('grownups.resetDone', 'All fresh! Ready for a brand-new space adventure!', 'waving'),

  // ---- Phonics ----
  'phonics.hub': line('phonics.hub', 'Woof! Let’s play with letter sounds!', 'waving'),
  'phonics.bofurTap': line('phonics.bofurTap', 'I’m Bofur! Tap a game to learn sounds, words, and tracing!', 'happy'),
  'phonics.sounds': line('phonics.sounds', 'Tap a letter planet to hear its sound!', 'listening'),
  'phonics.blend': line('phonics.blend', 'Tap each sound, then slide the star across!', 'listening'),
  'phonics.spell': line('phonics.spell', 'Listen to the word, then tap or drag the letters!', 'listening'),
  'phonics.trace': line('phonics.trace', 'Pick a letter and trace it with your finger!', 'waving'),
  'phonics.games': line('phonics.games', 'Game time! Pick a phonics game to play!', 'happy'),
  'phonics.allLearned': line('phonics.allLearned', 'Woof-hoo! You learned every letter! You’re a space reader!', 'happy'),
  'phonics.blendTapFirst': line('phonics.blendTapFirst', 'Tap every sound box first, then slide the star!', 'try-again'),
  'phonics.blendFinishDrag': line('phonics.blendFinishDrag', 'Slide the star all the way to the end!', 'try-again'),
  'phonics.gentleTry': line('phonics.gentleTry', 'Nice try! Listen closely and try again!', 'try-again'),

  // ---- Counting ----
  'counting.hub': line('counting.hub', 'Woof! Let’s count stars and rockets in space!', 'waving'),
  'counting.bofurTap': line('counting.bofurTap', 'I’m Bofur! Pick a counting adventure!', 'happy'),
  'counting.count': line('counting.count', 'Tap each one and count with me!', 'listening'),
  'counting.howMany': line('counting.howMany', 'How many altogether? Tap the number!', 'thinking'),
  'counting.countTogether': line('counting.countTogether', 'Good try! Let’s count them together!', 'try-again'),
  'counting.peekLook': line('counting.peekLook', 'Quick look! How many sunny dots do you see?', 'listening'),
  'counting.peekAsk': line('counting.peekAsk', 'How many dots did you spot?', 'thinking'),
  'counting.peekTogether': line('counting.peekTogether', 'Let’s peek again and count together!', 'try-again'),
  'counting.spill': line('counting.spill', 'How many are in the glowing red box?', 'thinking'),
  'counting.caveTogether': line('counting.caveTogether', 'Let’s count the ones we see, then find how many are hiding!', 'try-again'),
  'counting.hopTogether': line('counting.hopTogether', 'Let’s hop and count each stone together!', 'try-again'),
  'counting.compareMore': line('counting.compareMore', 'Which side has MORE? Tap it!', 'thinking'),
  'counting.compareFewer': line('counting.compareFewer', 'Which side has FEWER? Tap it!', 'thinking'),
  'counting.compareSame': line('counting.compareSame', 'Are they the same? Tap a side, or tap The Same!', 'thinking'),
  'counting.compareTry': line('counting.compareTry', 'Look! The extra ones have no partner. Try again!', 'try-again'),
  'counting.sillyWatch': line('counting.sillyWatch', 'Watch me count! Tell me if I get silly!', 'waving'),
  'counting.sillyAsk': line('counting.sillyAsk', 'Did I count right, or was I silly?', 'thinking'),
  'counting.sillyRightOops': line('counting.sillyRightOops', 'Hehe, I actually got that one right! Watch again!', 'try-again'),
  'counting.sillyCaught': line('counting.sillyCaught', 'You caught me! Tap each one to show me how!', 'happy'),
  'counting.sillyMissed': line('counting.sillyMissed', 'Hehe, I was being silly! Watch closely and catch me!', 'try-again'),
  'counting.sillyGoodWin': line('counting.sillyGoodWin', 'Woof! Yes! I counted every single one in order!', 'happy'),
  'counting.upFree': line('counting.upFree', 'Tap +1, +10, or +100 and watch the number grow!', 'waving'),
  'counting.upMax': line('counting.upMax', 'Whoa! 999 is as high as our counter goes!', 'happy'),
  'counting.upTooFar': line('counting.upTooFar', 'A little too far! Tap Back and try a smaller jump!', 'try-again'),

  // ---- Space ----
  'space.hub': line('space.hub', 'Woof! Ready to explore the solar system?', 'waving'),
  'space.bofurTap': line('space.bofurTap', 'I’m astronaut Bofur! Tap a space mission!', 'happy'),
  'space.build': line('space.build', 'Drag each planet onto its ring around the Sun!', 'listening'),
  'space.buildAgain': line('space.buildAgain', 'Let’s build the solar system again!', 'waving'),
  'space.buildMoonFirst': line('space.buildMoonFirst', 'The Moon orbits Earth! Place Earth on its ring first!', 'try-again'),
  'space.buildMoonClose': line('space.buildMoonClose', 'The Moon hugs Earth! Drop it right beside Earth!', 'try-again'),
  'space.spinNight': line('space.spinNight', 'Spin the Earth! Make it NIGHTTIME for the sleepy house!', 'listening'),
  'space.spinDay': line('space.spinDay', 'Spin the Earth! Make it DAYTIME so we can play!', 'listening'),
  'space.spinMoreNight': line('space.spinMoreNight', 'Not night yet! Keep spinning into the starry dark!', 'try-again'),
  'space.spinMoreDay': line('space.spinMoreDay', 'Not day yet! Keep spinning into the warm sunshine!', 'try-again'),
  'space.moonAsk': line('space.moonAsk', 'What shape is the Moon tonight? Tap the matching card!', 'thinking'),
  'space.stationHub': line('space.stationHub', 'Drag your space treasures into the sky!', 'happy'),
  'space.stationLocked': line('space.stationLocked', 'Finish a space game to unlock this treasure!', 'try-again'),
  'space.stationReturn': line('space.stationReturn', 'Tucked back into your treasure box!', 'idle'),
  'space.stationCleared': line('space.stationCleared', 'All clear! A fresh starry sky to decorate!', 'waving'),
  'space.stationEmpty': line('space.stationEmpty', 'You placed them all! Win more treasures in Space games!', 'try-again'),

  // ---- Colours ----
  'colours.hub': line('colours.hub', 'Woof! Let’s splash and mix bright colours!', 'waving'),
  'colours.bofurTap': line('colours.bofurTap', 'I’m Bofur! Let’s mix paints, tap rainbows, and draw!', 'happy'),
  'colours.mix': line('colours.mix', 'Pick two or three paints to mix in the bowl!', 'listening'),
  'colours.mixFull': line('colours.mixFull', 'That’s three paints! Tap a slot to take one out.', 'try-again'),
  'colours.mixPickFirst': line('colours.mixPickFirst', 'Tap or drag a paint colour into the bowl first!', 'try-again'),
  'colours.mixClear': line('colours.mixClear', 'Sparkly clean bowl! Pick fresh paints!', 'waving'),
  'colours.rainbow': line('colours.rainbow', 'Tap any rainbow stripe to hear its name and note!', 'listening'),
  'colours.rainbowSing': line('colours.rainbowSing', 'Red, orange, yellow, green, blue, indigo, violet! That’s our rainbow!', 'happy'),
  'colours.draw': line('colours.draw', 'Pick a picture and a colour, then tap or draw!', 'waving'),
  'colours.drawBlank': line('colours.drawBlank', 'A fresh cream page! Draw anything you imagine!', 'happy'),
  'colours.drawUndoEmpty': line('colours.drawUndoEmpty', 'Nothing to undo yet!', 'idle'),
  'colours.drawUndo': line('colours.drawUndo', 'Undone!', 'idle'),
  'colours.drawClear': line('colours.drawClear', 'All clean! Ready to colour again!', 'waving'),
  'colours.drawSaved': line('colours.drawSaved', 'Woof-hoo! Saved right onto your Art Shelf!', 'happy'),
  'colours.drawSaveFail': line('colours.drawSaveFail', 'Your picture is still right here on screen!', 'try-again'),
  'colours.rgb': line('colours.rgb', 'Slide Red, Green, and Blue to mix glowing light!', 'listening'),

  // ---- Shapes ----
  'shapes.hub': line('shapes.hub', 'Woof! Let’s discover space shapes together!', 'waving'),
  'shapes.bofurTap': line('shapes.bofurTap', 'I’m Bofur! Let’s count sides, build shapes, and solve puzzles!', 'happy'),
  'shapes.detSides': line('shapes.detSides', 'Tap every straight side and count with me!', 'listening'),
  'shapes.detCorners': line('shapes.detCorners', 'Tap every pointy corner to pop a sunny dot!', 'listening'),
  'shapes.detCircle': line('shapes.detCircle', 'Ooh, curvy! Tap all the way round its side!', 'listening'),
  'shapes.detCircleWin': line('shapes.detCircleWin', 'Zero straight sides and zero corners — it’s a circle!', 'happy'),
  'shapes.sortCorners': line('shapes.sortCorners', 'Sort the shapes! 3 corners or 4 corners? Drag or tap!', 'listening'),
  'shapes.sortCurvy': line('shapes.sortCurvy', 'Sort the shapes! Straight sides or curvy side? Drag or tap!', 'listening'),
  'shapes.sortWin': line('shapes.sortWin', 'Woof-hoo! Every shape is in its cosy home!', 'happy'),
  'shapes.puzzleFits': line('shapes.puzzleFits', 'Click! That piece fits right in!', 'happy'),
  'shapes.puzzleWrongHole': line('shapes.puzzleWrongHole', 'That spot is a different shape. Look at the corners!', 'try-again'),
  'shapes.puzzleTurnHint': line('shapes.puzzleTurnHint', 'So close! Tap Turn It to spin the piece!', 'thinking'),
  'shapes.puzzlePickFirst': line('shapes.puzzlePickFirst', 'Tap a piece first, then tap Turn It!', 'try-again'),
  'shapes.stampPrompt': line('shapes.stampPrompt', 'Drag the block onto the paper or tap Stamp!', 'listening'),
  'shapes.stampAsk': line('shapes.stampAsk', 'Stamp! What flat shape did it leave behind?', 'thinking'),
  'shapes.stampTry': line('shapes.stampTry', 'Look closely at the stamp on the paper! What shape is it?', 'try-again'),
  'shapes.spotWin': line('shapes.spotWin', 'Woof! You spotted it right away!', 'happy'),
  'shapes.cityHub': line('shapes.cityHub', 'Drag blocks onto the skyline to build your Shape City!', 'waving'),
  'shapes.cityPlaced': line('shapes.cityPlaced', 'Awesome building! Your Shape City is growing!', 'happy'),
  'shapes.cityReturned': line('shapes.cityReturned', 'Piece tucked back into your tray!', 'idle'),

  // ---- Memory (New Playable World) ----
  'memory.hub': line('memory.hub', 'Woof! Flip the star cards and find matching pairs!', 'waving'),
  'memory.bofurTap': line('memory.bofurTap', 'I’m Bofur! Pick a card deck and test your space memory!', 'happy'),
  'memory.start': line('memory.start', 'Tap two star cards to find a match!', 'listening'),
  'memory.firstFlip': line('memory.firstFlip', 'Ooh! Now flip another card to find its twin!', 'thinking'),
  'memory.match': line('memory.match', 'Woof-hoo! You found a matching pair!', 'happy'),
  'memory.mismatch': line('memory.mismatch', 'Good look! Remember where those hide and try again!', 'try-again'),
  'memory.win': line('memory.win', 'Super memory! You matched every single pair!', 'happy'),
} as const satisfies Record<string, BofurLine>;

export type BofurLineId = keyof typeof BOFUR_LINES;

export function getBofurLine(id: BofurLineId): BofurLine {
  return BOFUR_LINES[id];
}

/**
 * Helper for dynamic lines (e.g. letter names, numbers, planet facts) so every
 * spoken sentence still carries a pose and stays formatted in Bofur's voice.
 */
export function makeDynamicLine(
  id: string,
  text: string,
  pose: BofurPose = 'idle',
  spoken?: string,
): BofurLine {
  return {
    id,
    text,
    spoken: spoken ?? text,
    pose,
    audioPath: `assets/audio/bofur/${id.replace(/[^a-z0-9-]+/gi, '-').toLowerCase()}.mp3`,
  };
}
