let stagePromise = null;

/** Loads three.js and the 3D model on demand. A failed load can be retried by the next caller. */
export function loadMascot() {
  if (!stagePromise) {
    stagePromise = import('@/features/mascot/mascotEngine')
      .then((engine) => engine.createMascotStage())
      .catch((error) => {
        stagePromise = null;
        throw error;
      });
  }
  return stagePromise;
}
