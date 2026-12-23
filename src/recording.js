// Loads one recording of the narrator. The recordings are optional, but one that exists must not get lost.

const ATTEMPTS = 4;

const pause = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

/**
 * status: 'loading', 'ready', 'missing' (this site has no such file) or 'failed'. Read it at any time.
 * done: resolves when the status is final.
 */
export function loadRecording(context, url) {
  const recording = { status: 'loading', buffer: null, startedAt: performance.now(), done: null };
  recording.done = (async () => {
    for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
      try {
        // The terrain asks for many large images at the same moment, the voice goes first.
        const response = await fetch(url, { priority: 'high' });
        if (response.status === 404) {
          recording.status = 'missing';
          return;
        }
        if (!response.ok) throw new Error(`${response.status}`);
        recording.buffer = await context.decodeAudioData(await response.arrayBuffer());
        recording.status = 'ready';
        return;
      } catch (error) {
        console.warn(`Recording ${url}, attempt ${attempt}: ${error}`);
        if (attempt < ATTEMPTS) await pause(400 * 2 ** attempt);
      }
    }
    recording.status = 'failed';
  })();
  return recording;
}
