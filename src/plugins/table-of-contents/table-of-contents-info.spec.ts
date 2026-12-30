import { partial } from '../../test-types.ts';
import { beforeEach, describe, expect, it } from 'vitest';
import TableOfContentsInfo from './table-of-contents-info.tsx';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.ts';

describe('table-of-contents-info', () => {
  let sut: TableOfContentsInfo;

  beforeEach(() => {
    sut = new TableOfContentsInfo(new GithubFlavoredMarkdown());
  });

  describe('redactContent', () => {
    it('redacts room-media resources from different rooms', () => {
      const result = sut.redactContent(
        partial({
          text: '![Some image](cdn://room-media/63cHjt3BAhGnNxzJGrTsN1/some-image.png)'
        }),
        'rebhjf4MLq7yjeoCnYfn7E'
      );
      expect(result).toStrictEqual({
        text: '![Some image]()'
      });
    });

    it('leaves room-media resources from the same room intact', () => {
      const result = sut.redactContent(
        partial({
          text: '![Some image](cdn://room-media/63cHjt3BAhGnNxzJGrTsN1/some-image.png)'
        }),
        '63cHjt3BAhGnNxzJGrTsN1'
      );
      expect(result).toStrictEqual({
        text: '![Some image](cdn://room-media/63cHjt3BAhGnNxzJGrTsN1/some-image.png)'
      });
    });

    it('leaves non room-media resources intact', () => {
      const result = sut.redactContent(
        partial({
          text: '![Some image](cdn://media-library/some-image.png)'
        }),
        'rebhjf4MLq7yjeoCnYfn7E'
      );
      expect(result).toStrictEqual({
        text: '![Some image](cdn://media-library/some-image.png)'
      });
    });
  });

  describe('getCdnResources', () => {
    it('returns media-library and room-media CDN resources from the text', () => {
      const result = sut.getCdnResources(
        partial({
          text: [
            '![Some image](cdn://media-library/some-image.png)',
            '![Some image](cdn://room-media/63cHjt3BAhGnNxzJGrTsN1/some-image.png)',
            '![Some image](https://external-domain.org/some-image.png)'
          ].join('\n')
        })
      );
      expect(result).toStrictEqual([
        'cdn://media-library/some-image.png',
        'cdn://room-media/63cHjt3BAhGnNxzJGrTsN1/some-image.png'
      ]);
    });
  });
});
