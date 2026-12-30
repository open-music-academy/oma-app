import { partial } from '../../test-types.ts';
import AudioWaveformInfo from './audio-waveform-info.tsx';
import { beforeEach, describe, expect, it } from 'vitest';

describe('audio-waveform-info', () => {
  let sut: AudioWaveformInfo;
  beforeEach(() => {
    sut = new AudioWaveformInfo();
  });

  describe('redactContent', () => {
    it('redacts inaccessible resources', () => {
      const result = sut.redactContent(
        partial({
          sourceUrl: 'cdn://room-media/12345/some-image.png',
          width: 100
        }),
        '67890'
      );
      expect(result).toStrictEqual({
        sourceUrl: '',
        width: 100
      });
    });
    it('leaves accessible resources intact', () => {
      const result = sut.redactContent(
        partial({
          sourceUrl: 'cdn://room-media/12345/some-image.png',
          width: 100
        }),
        '12345'
      );
      expect(result).toStrictEqual({
        sourceUrl: 'cdn://room-media/12345/some-image.png',
        width: 100
      });
    });
  });

  describe('getCdnResources', () => {
    it('returns empty list for an external resource', () => {
      const result = sut.getCdnResources(
        partial({
          sourceUrl: 'https://someplace.com/image.png',
          width: 100
        })
      );
      expect(result).toHaveLength(0);
    });
    it('returns empty list for an internal resource without url', () => {
      const result = sut.getCdnResources(
        partial({
          sourceUrl: '',
          width: 100
        })
      );
      expect(result).toHaveLength(0);
    });
    it('returns a list with the url for an internal public resource', () => {
      const result = sut.getCdnResources(
        partial({
          sourceUrl: 'cdn://media-library/some-image.png',
          width: 100
        })
      );
      expect(result).toEqual(['cdn://media-library/some-image.png']);
    });
    it('returns a list with the url for an internal room-media resource', () => {
      const result = sut.getCdnResources(
        partial({
          sourceUrl: 'cdn://room-media/12345/some-image.png',
          width: 100
        })
      );
      expect(result).toEqual(['cdn://room-media/12345/some-image.png']);
    });
  });
});
