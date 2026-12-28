// Classic script (no modules) so the game keeps working over file://
const SOUNDS = {
  bounce: new Audio('assets/sounds/ball-bounce.mp3'),
  break: new Audio('assets/sounds/break-sound.mp3'),
};

// Each call plays a clone so overlapping sounds do not cut each other off
function playSound(name) {
  // `state` is defined in game.js, loaded before any sound is played
  if (state.muted) return;
  const sound = SOUNDS[name].cloneNode();
  // Browsers may block audio before the first key press: ignore the rejection
  sound.play().catch(() => {});
}
