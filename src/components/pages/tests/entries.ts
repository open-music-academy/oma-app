import type { ComponentType } from 'react';
import { SHADCN_UI_ENTRIES } from './shadcn-ui.tsx';
import AlertSample from './samples/alert.tsx';
import ButtonSample from './samples/button.tsx';
import UrlInputWidget from './widgets/url-input.tsx';
import ImageEditorWidget from './widgets/image-editor.tsx';
import MediaLibraryWidget from './widgets/media-library.tsx';
import MediaTimelineWidget from './widgets/media-timeline.tsx';
import MarkdownInputWidget from './widgets/markdown-input.tsx';
import DebouncedInputWidget from './widgets/debounced-input.tsx';
import DocumentRatingWidget from './widgets/document-rating.tsx';
import DocumentRequestsWidget from './widgets/document-requests.tsx';
import ResourceSelectorWidget from './widgets/resource-selector.tsx';
import DaysOfWeekSelectWidget from './widgets/days-of-week-select.tsx';
import MusicXmlDocumentWidget from './widgets/music-xml-document.tsx';
import WikimediaApiClientWidget from './widgets/wikimedia-api-client.tsx';
import AudioWaveformCanvasWidget from './widgets/audio-waveform-canvas.tsx';
import NeverScrollingTextAreaWidget from './widgets/never-scrolling-text-area.tsx';
import MediaLibraryMetadataFormWidget from './widgets/media-library-metadata-form.tsx';

/*
 * The tabs of the tests page, in groups. The key is the tab's `?tab=` value in the URL. Samples (`samples/`) show
 * one of the application's components in its states and a playground; widgets (`widgets/`) try out larger parts of
 * the application; the tools fill the local database or query external services.
 */
export type TestsEntry = { key: string; title: string; Component: ComponentType };

export type TestsGroup = { title: string; entries: TestsEntry[] };

export const TESTS_GROUPS: TestsGroup[] = [
  {
    title: 'General',
    entries: [{ key: 'Button', title: 'Button', Component: ButtonSample }]
  },
  {
    title: 'Feedback',
    entries: [{ key: 'Alert', title: 'Alert', Component: AlertSample }]
  },
  {
    title: 'Widgets',
    entries: [
      { key: 'AudioWaveformCanvas', title: 'AudioWaveformCanvas', Component: AudioWaveformCanvasWidget },
      { key: 'DaysOfWeekSelect', title: 'DaysOfWeekSelect', Component: DaysOfWeekSelectWidget },
      { key: 'DebouncedInput', title: 'DebouncedInput', Component: DebouncedInputWidget },
      { key: 'DocumentRating', title: 'DocumentRating', Component: DocumentRatingWidget },
      { key: 'ImageEditor', title: 'ImageEditor', Component: ImageEditorWidget },
      { key: 'MarkdownInput', title: 'MarkdownInput', Component: MarkdownInputWidget },
      { key: 'MediaLibraryMetadataForm', title: 'MediaLibraryMetadataForm', Component: MediaLibraryMetadataFormWidget },
      { key: 'MediaTimeline', title: 'Media timeline', Component: MediaTimelineWidget },
      { key: 'MusicXmlDocument', title: 'MusicXmlDocument', Component: MusicXmlDocumentWidget },
      { key: 'NeverScrollingTextArea', title: 'NeverScrollingTextArea', Component: NeverScrollingTextAreaWidget },
      { key: 'ResourceSelector', title: 'ResourceSelector', Component: ResourceSelectorWidget },
      { key: 'UrlInput', title: 'UrlInput', Component: UrlInputWidget }
    ]
  },
  {
    title: 'Tools',
    entries: [
      { key: 'DocumentRequests', title: 'Document requests', Component: DocumentRequestsWidget },
      { key: 'MediaLibrary', title: 'Media library upload', Component: MediaLibraryWidget },
      { key: 'WikimediaApiClient', title: 'Wikimedia search', Component: WikimediaApiClientWidget }
    ]
  },
  { title: 'shadcn/ui', entries: SHADCN_UI_ENTRIES }
];
