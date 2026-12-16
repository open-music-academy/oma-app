import * as z from 'zod';
import React from 'react';
import uniqueId from '../../utils/unique-id.js';
import cloneDeep from '../../utils/clone-deep.js';
import EarTrainingIcon from './ear-training-icon.jsx';
import { PLUGIN_GROUP } from '../../domain/constants.js';
import { SOUND_MODE, TESTS_ORDER, TEST_MODE } from './constants.js';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { isInternalSourceType, couldAccessUrlFromRoom } from '../../utils/source-utils.js';
import { validate } from '../../domain/validation.ts';
import { DUPLICATE_KEYS_MESSAGE, hasUniqueKeys } from '../../domain/schemas/shared-schemas.ts';

class EarTrainingInfo {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'ear-training';

  constructor(gfm) {
    this.gfm = gfm;
  }

  getDisplayName(t) {
    return t('earTraining:name');
  }

  getIcon() {
    return <EarTrainingIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.interactive];
  }

  async resolveDisplayComponent() {
    return (await import('./ear-training-display.jsx')).default;
  }

  async resolveEditorComponent() {
    return (await import('./ear-training-editor.jsx')).default;
  }

  getDefaultImage() {
    return {
      sourceUrl: '',
      copyrightNotice: ''
    };
  }

  getDefaultSourceSound() {
    return {
      sourceUrl: '',
      copyrightNotice: '',
      playbackRange: [0, 1],
      initialVolume: 1
    };
  }

  getDefaultAbcMidiSound() {
    return {
      initialVolume: 1
    };
  }

  getDefaultTest() {
    return {
      key: uniqueId.create(),
      testMode: TEST_MODE.image,
      questionImage: this.getDefaultImage(),
      answerImage: this.getDefaultImage(),
      questionAbcCode: '',
      answerAbcCode: '',
      soundMode: SOUND_MODE.source,
      sourceSound: this.getDefaultSourceSound(),
      abcMidiSound: this.getDefaultAbcMidiSound()
    };
  }

  getDefaultContent() {
    return {
      title: '',
      width: 100,
      tests: [this.getDefaultTest()],
      testsOrder: TESTS_ORDER.given
    };
  }

  validateContent(content) {
    const schema = z.strictObject({
      title: z.string(),
      width: z.number().min(0).max(100),
      tests: z
        .array(
          z.strictObject({
            key: z.string().min(1),
            testMode: z.enum(TEST_MODE),
            questionImage: z.strictObject({
              sourceUrl: z.string(),
              copyrightNotice: z.string()
            }),
            answerImage: z.strictObject({
              sourceUrl: z.string(),
              copyrightNotice: z.string()
            }),
            questionAbcCode: z.string(),
            answerAbcCode: z.string(),
            soundMode: z.enum(SOUND_MODE),
            sourceSound: z.strictObject({
              sourceUrl: z.string(),
              copyrightNotice: z.string(),
              playbackRange: z.array(z.number().min(0).max(1)),
              initialVolume: z.number().min(0).max(1)
            }),
            abcMidiSound: z.strictObject({
              initialVolume: z.number().min(0).max(1)
            })
          })
        )
        .refine(hasUniqueKeys, DUPLICATE_KEYS_MESSAGE),
      testsOrder: z.enum(TESTS_ORDER)
    });

    validate(content, schema);
  }

  cloneContent(content) {
    return cloneDeep(content);
  }

  redactContent(content, targetRoomId) {
    const redactedContent = cloneDeep(content);

    redactedContent.title = this.gfm.redactCdnResources(redactedContent.title, url =>
      couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
    );

    for (const test of redactedContent.tests) {
      test.sourceSound.copyrightNotice = this.gfm.redactCdnResources(test.sourceSound.copyrightNotice, url =>
        couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
      );
      test.questionImage.copyrightNotice = this.gfm.redactCdnResources(test.questionImage.copyrightNotice, url =>
        couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
      );
      test.answerImage.copyrightNotice = this.gfm.redactCdnResources(test.answerImage.copyrightNotice, url =>
        couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
      );

      if (!couldAccessUrlFromRoom(test.sourceSound.sourceUrl, targetRoomId)) {
        test.sourceSound.sourceUrl = '';
      }
      if (!couldAccessUrlFromRoom(test.questionImage.sourceUrl, targetRoomId)) {
        test.questionImage.sourceUrl = '';
      }
      if (!couldAccessUrlFromRoom(test.answerImage.sourceUrl, targetRoomId)) {
        test.answerImage.sourceUrl = '';
      }
    }

    return redactedContent;
  }

  getCdnResources(content) {
    const cdnResources = [];

    cdnResources.push(...this.gfm.extractCdnResources(content.title));

    for (const test of content.tests) {
      cdnResources.push(...this.gfm.extractCdnResources(test.sourceSound.copyrightNotice));
      cdnResources.push(...this.gfm.extractCdnResources(test.questionImage.copyrightNotice));
      cdnResources.push(...this.gfm.extractCdnResources(test.answerImage.copyrightNotice));

      if (isInternalSourceType({ url: test.sourceSound.sourceUrl })) {
        cdnResources.push(test.sourceSound.sourceUrl);
      }
      if (isInternalSourceType({ url: test.questionImage.sourceUrl })) {
        cdnResources.push(test.questionImage.sourceUrl);
      }
      if (isInternalSourceType({ url: test.answerImage.sourceUrl })) {
        cdnResources.push(test.answerImage.sourceUrl);
      }
    }
    return [...new Set(cdnResources)].filter(cdnResource => cdnResource);
  }
}

export default EarTrainingInfo;
