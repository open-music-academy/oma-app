import type { ComponentType } from 'react';
import { SHADCN_UI_ENTRIES } from './shadcn-ui.tsx';
import ButtonSample from './samples/button.tsx';
import ButtonGroupSample from './samples/button-group.tsx';
import FloatButtonSample from './samples/float-button.tsx';
import TypographySample from './samples/typography.tsx';
import CardSample from './samples/card.tsx';
import DividerSample from './samples/divider.tsx';
import SplitterSample from './samples/splitter.tsx';
import BreadcrumbSample from './samples/breadcrumb.tsx';
import DropdownSample from './samples/dropdown.tsx';
import PaginationSample from './samples/pagination.tsx';
import SegmentedSample from './samples/segmented.tsx';
import StepsSample from './samples/steps.tsx';
import TabsSample from './samples/tabs.tsx';
import CheckboxSample from './samples/checkbox.tsx';
import ColorPickerSample from './samples/color-picker.tsx';
import ColorSwatchesSample from './samples/color-swatches.tsx';
import DateRangeFieldSample from './samples/date-range-field.tsx';
import InputSample from './samples/input.tsx';
import InputNumberSample from './samples/input-number.tsx';
import RadioSample from './samples/radio.tsx';
import RateSample from './samples/rate.tsx';
import RegionSelectorSample from './samples/region-selector.tsx';
import SelectSample from './samples/select.tsx';
import SliderSample from './samples/slider.tsx';
import SwitchSample from './samples/switch.tsx';
import AvatarSample from './samples/avatar.tsx';
import BadgeSample from './samples/badge.tsx';
import CollapseSample from './samples/collapse.tsx';
import DescriptionsSample from './samples/descriptions.tsx';
import EmptySample from './samples/empty.tsx';
import ListSample from './samples/list.tsx';
import PopoverSample from './samples/popover.tsx';
import TagSample from './samples/tag.tsx';
import TimelineSample from './samples/timeline.tsx';
import TooltipSample from './samples/tooltip.tsx';
import AlertSample from './samples/alert.tsx';
import ProgressSample from './samples/progress.tsx';
import ResultSample from './samples/result.tsx';
import SpinSample from './samples/spin.tsx';
import ToastSample from './samples/toast.tsx';
import ModalSample from './samples/modal.tsx';
import DrawerSample from './samples/drawer.tsx';
import ConfirmSample from './samples/confirm.tsx';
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
    entries: [
      { key: 'Button', title: 'Button', Component: ButtonSample },
      { key: 'ButtonGroup', title: 'ButtonGroup', Component: ButtonGroupSample },
      { key: 'FloatButton', title: 'FloatButton', Component: FloatButtonSample },
      { key: 'Typography', title: 'Typography', Component: TypographySample }
    ]
  },
  {
    title: 'Layout',
    entries: [
      { key: 'Card', title: 'Card', Component: CardSample },
      { key: 'Divider', title: 'Divider', Component: DividerSample },
      { key: 'Splitter', title: 'Splitter', Component: SplitterSample }
    ]
  },
  {
    title: 'Navigation',
    entries: [
      { key: 'Breadcrumb', title: 'Breadcrumb', Component: BreadcrumbSample },
      { key: 'Dropdown', title: 'Dropdown', Component: DropdownSample },
      { key: 'Pagination', title: 'Pagination', Component: PaginationSample },
      { key: 'Segmented', title: 'Segmented', Component: SegmentedSample },
      { key: 'Steps', title: 'Steps', Component: StepsSample },
      { key: 'Tabs', title: 'Tabs', Component: TabsSample }
    ]
  },
  {
    title: 'Data entry',
    entries: [
      { key: 'Checkbox', title: 'Checkbox', Component: CheckboxSample },
      { key: 'ColorPicker', title: 'ColorPicker', Component: ColorPickerSample },
      { key: 'ColorSwatches', title: 'ColorSwatches', Component: ColorSwatchesSample },
      { key: 'DateRangeField', title: 'DateRangeField', Component: DateRangeFieldSample },
      { key: 'Input', title: 'Input', Component: InputSample },
      { key: 'InputNumber', title: 'InputNumber', Component: InputNumberSample },
      { key: 'Radio', title: 'Radio', Component: RadioSample },
      { key: 'Rate', title: 'Rate', Component: RateSample },
      { key: 'RegionSelector', title: 'RegionSelector', Component: RegionSelectorSample },
      { key: 'Select', title: 'Select', Component: SelectSample },
      { key: 'Slider', title: 'Slider', Component: SliderSample },
      { key: 'Switch', title: 'Switch', Component: SwitchSample }
    ]
  },
  {
    title: 'Data display',
    entries: [
      { key: 'Avatar', title: 'Avatar', Component: AvatarSample },
      { key: 'Badge', title: 'Badge', Component: BadgeSample },
      { key: 'Collapse', title: 'Collapse', Component: CollapseSample },
      { key: 'Descriptions', title: 'Descriptions', Component: DescriptionsSample },
      { key: 'Empty', title: 'Empty', Component: EmptySample },
      { key: 'List', title: 'List', Component: ListSample },
      { key: 'Popover', title: 'Popover', Component: PopoverSample },
      { key: 'Tag', title: 'Tag', Component: TagSample },
      { key: 'Timeline', title: 'Timeline', Component: TimelineSample },
      { key: 'Tooltip', title: 'Tooltip', Component: TooltipSample }
    ]
  },
  {
    title: 'Feedback',
    entries: [
      { key: 'Alert', title: 'Alert', Component: AlertSample },
      { key: 'Progress', title: 'Progress', Component: ProgressSample },
      { key: 'Result', title: 'Result', Component: ResultSample },
      { key: 'Spin', title: 'Spin', Component: SpinSample },
      { key: 'Toast', title: 'Toast', Component: ToastSample }
    ]
  },
  {
    title: 'Overlays',
    entries: [
      { key: 'Modal', title: 'Modal', Component: ModalSample },
      { key: 'Drawer', title: 'Drawer', Component: DrawerSample },
      { key: 'Confirm', title: 'Confirm', Component: ConfirmSample }
    ]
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
