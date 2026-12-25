/**
 * Microphone recording for Saaras.
 *
 * Browser SpeechRecognition is Chrome-only, sends audio to Google, and cannot do
 * Hinglish. Recording the audio ourselves and sending it to Saaras means one engine for
 * every language on every browser - and it is the engine we are building on.
 *
 * Nothing here is imported at module load on a machine without a microphone: every
 * browser API is reached only inside a method, after `supported()` has been checked.
 */

/** Saaras accepts 30 seconds. We stop at 20 so a stuck finger cannot waste a request. */
export const MAX_RECORDING_MS = 20_000

/**
 * Formats Saaras accepts, best first.
 *
 * Chrome and Firefox give webm/opus. Safari gives mp4 - it has no webm encoder at all,
 * which is why mp4 is in this list rather than assumed away.
 */
const FORMATS = ['audio/webm', 'audio/mp4', 'audio/ogg']

export const recordingSupported = () =>
  typeof window !== 'undefined' &&
  typeof MediaRecorder !== 'undefined' &&
  Boolean(navigator.mediaDevices?.getUserMedia)

function pickFormat(): string | undefined {
  // An undefined mimeType is valid: it tells MediaRecorder to use the browser default.
  return FORMATS.find((t) => MediaRecorder.isTypeSupported(t))
}

/**
 * How loud the recording must have got, at its loudest, to be worth sending.
 *
 * This is not a nicety. Saaras never returns an empty transcript for silence - it
 * invents one. Measured on 25 December: two seconds of digital silence came back as
 * "Outer Barrel." when we sent our part names as keyterms, and as Tamil "ஆமாம்" when we
 * did not. Either would have moved the 3D model on its own. Since the server can never
 * tell an invented transcript from a real one, silence has to be stopped here, before
 * the request is made - which also means it costs nothing.
 *
 * Set low on purpose: a mic that ignores a quiet student is a worse bug than an
 * occasional wasted call. Worth re-checking on a real phone in a noisy room.
 */
export const SPEECH_THRESHOLD = 0.03

export interface Recording {
  /** Stop, release the microphone, and hand back the audio. */
  stop: () => Promise<Blob>
  /** Give up without producing audio. Always releases the microphone. */
  cancel: () => void
  /** Loudness right now, 0 to 1. Drives the level meter so silence is visible as silence. */
  level: () => number
  /** The loudest this recording ever got, 0 to 1. Below SPEECH_THRESHOLD, nobody spoke. */
  peak: () => number
  /** True when this recording is worth sending to Saaras. */
  heardSomething: () => boolean
}

/**
 * Ask for the microphone and start recording.
 *
 * Throws if permission is refused - the caller turns that into a sentence, because
 * "microphone blocked" and "voice is broken" need different advice.
 */
export async function startRecording(onAutoStop?: () => void): Promise<Recording> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true },
  })

  const mimeType = pickFormat()
  const rec = new MediaRecorder(stream, mimeType ? { mimeType } : undefined)
  const chunks: Blob[] = []
  rec.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data)
  }

  // A separate analyser, not the recorder, because MediaRecorder exposes no volume.
  const ctx = new AudioContext()
  const analyser = ctx.createAnalyser()
  analyser.fftSize = 256
  ctx.createMediaStreamSource(stream).connect(analyser)
  const bins = new Uint8Array(analyser.frequencyBinCount)

  const readLevel = () => {
    analyser.getByteFrequencyData(bins)
    let sum = 0
    for (const v of bins) sum += v
    // Divided by 160 rather than 255: speech rarely fills the range, and a meter that
    // never leaves the bottom third reads as a broken microphone.
    return Math.min(1, sum / bins.length / 160)
  }

  // Sampled on its own clock, not from the UI's animation frame, so the peak is still
  // measured when the dock is not painting - a background tab, or a phone that throttles
  // rAF - and the silence gate cannot be defeated by looking away.
  let peak = 0
  const sampler = setInterval(() => {
    peak = Math.max(peak, readLevel())
  }, 50)

  let released = false
  const release = () => {
    if (released) return
    released = true
    clearTimeout(timer)
    clearInterval(sampler)
    for (const track of stream.getTracks()) track.stop()
    void ctx.close().catch(() => {})
  }

  const timer = setTimeout(() => {
    if (rec.state === 'recording') onAutoStop?.()
  }, MAX_RECORDING_MS)

  rec.start()

  return {
    stop: () =>
      new Promise<Blob>((resolve) => {
        if (rec.state === 'inactive') {
          release()
          resolve(new Blob(chunks, { type: mimeType ?? 'audio/webm' }))
          return
        }
        rec.onstop = () => {
          release()
          resolve(new Blob(chunks, { type: rec.mimeType || mimeType || 'audio/webm' }))
        }
        rec.stop()
      }),

    cancel: () => {
      if (rec.state !== 'inactive') rec.stop()
      release()
    },

    level: () => (released ? 0 : readLevel()),

    peak: () => peak,

    heardSomething: () => peak >= SPEECH_THRESHOLD,
  }
}
