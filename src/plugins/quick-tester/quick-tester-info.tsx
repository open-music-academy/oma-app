import * as z from 'zod';
import React from 'react';
import { TESTS_ORDER } from './constants.ts';
import uniqueId from '../../utils/unique-id.ts';
import cloneDeep from '../../utils/clone-deep.ts';
import QuickTesterIcon from './quick-tester-icon.tsx';
import { PLUGIN_GROUP } from '../../domain/constants.ts';
import { couldAccessUrlFromRoom } from '../../utils/source-utils.ts';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.ts';
import { validate } from '../../domain/validation.ts';
import { DUPLICATE_KEYS_MESSAGE, hasUniqueKeys } from '../../domain/schemas/shared-schemas.ts';
import type { TFunction } from 'i18next';
import type { PluginInfo } from '../plugin-types.ts';

const contentSchema = z.strictObject({
  title: z.string(),
  teaser: z.string(),
  tests: z
    .array(
      z.strictObject({
        key: z.string().min(1),
        question: z.string(),
        answer: z.string()
      })
    )
    .refine(hasUniqueKeys, DUPLICATE_KEYS_MESSAGE),
  testsOrder: z.enum(TESTS_ORDER),
  width: z.number().min(0).max(100)
});

export type QuickTesterContent = z.infer<typeof contentSchema>;

class QuickTesterInfo implements PluginInfo<QuickTesterContent> {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'quick-tester';

  gfm: GithubFlavoredMarkdown;

  constructor(gfm: GithubFlavoredMarkdown) {
    this.gfm = gfm;
  }

  getDisplayName(t: TFunction) {
    return t('quickTester:name');
  }

  getIcon() {
    return <QuickTesterIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.interactive];
  }

  async resolveDisplayComponent() {
    return (await import('./quick-tester-display.tsx')).default;
  }

  async resolveEditorComponent() {
    return (await import('./quick-tester-editor.tsx')).default;
  }

  getDefaultTest() {
    return {
      key: uniqueId.create(),
      question: '',
      answer: ''
    };
  }

  getDefaultContent(): QuickTesterContent {
    return {
      title: '',
      teaser: '',
      tests: [this.getDefaultTest()],
      testsOrder: TESTS_ORDER.given,
      width: 100
    };
  }

  validateContent(content: unknown) {
    validate(content, contentSchema);
  }

  cloneContent(content: QuickTesterContent) {
    return cloneDeep(content);
  }

  redactContent(content: QuickTesterContent, targetRoomId: string | null) {
    const redactedContent = cloneDeep(content);

    redactedContent.title = this.gfm.redactCdnResources(redactedContent.title, (url: string) =>
      couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
    );

    redactedContent.teaser = this.gfm.redactCdnResources(redactedContent.teaser, (url: string) =>
      couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
    );

    for (const test of redactedContent.tests) {
      test.question = this.gfm.redactCdnResources(test.question, (url: string) =>
        couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
      );
      test.answer = this.gfm.redactCdnResources(test.answer, (url: string) =>
        couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
      );
    }

    return redactedContent;
  }

  getCdnResources(content: QuickTesterContent) {
    const cdnResources: string[] = [];

    cdnResources.push(...this.gfm.extractCdnResources(content.title));
    cdnResources.push(...this.gfm.extractCdnResources(content.teaser));

    for (const test of content.tests) {
      cdnResources.push(...this.gfm.extractCdnResources(test.question));
      cdnResources.push(...this.gfm.extractCdnResources(test.answer));
    }

    return [...new Set(cdnResources)].filter(cdnResource => cdnResource);
  }
}

export default QuickTesterInfo;
