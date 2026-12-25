/** Two short tones, made by the browser itself, so there is no sound file to download. */
export function playNotificationSound(): void {
  // Browsers allow sound only after the first click or key on the page. Before that, the tones would wait and come late.
  if (!navigator.userActivation?.hasBeenActive) {
    return
  }

  const audio = new AudioContext()
  const tones = [
    { frequency: 880, start: 0 },
    { frequency: 1175, start: 0.15 },
  ]
  for (const { frequency, start } of tones) {
    const startsAt = audio.currentTime + start
    const oscillator = audio.createOscillator()
    const volume = audio.createGain()
    oscillator.frequency.value = frequency
    // Quiet, and fading out like a bell instead of stopping with a click.
    volume.gain.setValueAtTime(0.2, startsAt)
    volume.gain.exponentialRampToValueAtTime(0.001, startsAt + 0.5)
    oscillator.connect(volume).connect(audio.destination)
    oscillator.start(startsAt)
    oscillator.stop(startsAt + 0.5)
  }
  setTimeout(() => void audio.close(), 1000)
}
