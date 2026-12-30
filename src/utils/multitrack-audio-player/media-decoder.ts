import type { IAudioBuffer, IAudioContext } from 'standardized-audio-context';

export class MediaDecoder {
  decodeMedia(arrayBuffer: ArrayBuffer, audioContext: IAudioContext): Promise<IAudioBuffer> {
    return new Promise((resolve, reject) => {
      audioContext.decodeAudioData(
        arrayBuffer,
        buffer => resolve(buffer),
        error => reject(error)
      );
    });
  }
}
