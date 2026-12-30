import Logger from '../common/logger.ts';
import AudioInfo from './audio/audio-info.tsx';
import VideoInfo from './video/video-info.tsx';
import ImageInfo from './image/image-info.tsx';
import TableInfo from './table/table-info.tsx';
import IframeInfo from './iframe/iframe-info.tsx';
import CatalogInfo from './catalog/catalog-info.tsx';
import type { Container, ServiceClass } from '../common/di.ts';
import RegisteredPlugin, { type AnyPluginInfo } from './registered-plugin.ts';
import MarkdownInfo from './markdown/markdown-info.tsx';
import SeparatorInfo from './separator/separator-info.tsx';
import PdfViewerInfo from './pdf-viewer/pdf-viewer-info.tsx';
import TextFieldInfo from './text-field/text-field-info.tsx';
import WhiteboardInfo from './whiteboard/whiteboard-info.tsx';
import AnnotationInfo from './annotation/annotation-info.tsx';
import DiagramNetInfo from './diagram-net/diagram-net-info.tsx';
import QuickTesterInfo from './quick-tester/quick-tester-info.tsx';
import AbcNotationInfo from './abc-notation/abc-notation-info.tsx';
import EarTrainingInfo from './ear-training/ear-training-info.tsx';
import SelectFieldInfo from './select-field/select-field-info.tsx';
import AudioWaveformInfo from './audio-waveform/audio-waveform-info.tsx';
import MediaAnalysisInfo from './media-analysis/media-analysis-info.tsx';
import MatchingCardsInfo from './matching-cards/matching-cards-info.tsx';
import MediaSlideshowInfo from './media-slideshow/media-slideshow-info.tsx';
import MusicXmlViewerInfo from './music-xml-viewer/music-xml-viewer-info.tsx';
import MultitrackMediaInfo from './multitrack-media/multitrack-media-info.tsx';
import TableOfContentsInfo from './table-of-contents/table-of-contents-info.tsx';
import FileUploadFieldInfo from './file-upload-field/file-upload-field-info.tsx';
import InteractiveMediaInfo from './interactive-media/interactive-media-info.tsx';
import MusicAccentuationInfo from './music-accentuation/music-accentuation-info.tsx';
import MarkdownWithImageInfo from './markdown-with-image/markdown-with-image-info.tsx';
import CombinedMultitrackMediaInfo from './combined-multitrack-media/combined-multitrack-media-info.tsx';
import ListInfo from './list/list-info.tsx';
import PianoInfo from './piano/piano-info.tsx';
import ChartsInfo from './charts/charts-info.tsx';
import FlipbookInfo from './flipbook/flipbook-info.tsx';
import GapGeniusInfo from './gap-genius/gap-genius-info.tsx';
import MeiStudioInfo from './mei-studio/mei-studio-info.tsx';
import EmbeddedHtmlInfo from './embedded-html/embedded-html-info.tsx';
import MusicMappingInfo from './music-mapping/music-mapping-info.tsx';
import PitchAnalyzerInfo from './pitch-analyzer/pitch-analyzer-info.tsx';
import ProgressionModelsInfo from './progression-models/progression-models-info.tsx';
import OrchestrationAssistantInfo from './orchestration-assistant/orchestration-assistant-info.tsx';

const logger = new Logger(import.meta.url);

const builtInPluginInfos: (ServiceClass<AnyPluginInfo> & { typeName: string })[] = [
  AudioInfo,
  VideoInfo,
  ImageInfo,
  TableInfo,
  IframeInfo,
  CatalogInfo,
  MarkdownInfo,
  PdfViewerInfo,
  TextFieldInfo,
  SeparatorInfo,
  WhiteboardInfo,
  AnnotationInfo,
  DiagramNetInfo,
  QuickTesterInfo,
  AbcNotationInfo,
  EarTrainingInfo,
  SelectFieldInfo,
  AudioWaveformInfo,
  MediaAnalysisInfo,
  MatchingCardsInfo,
  MediaSlideshowInfo,
  MusicXmlViewerInfo,
  TableOfContentsInfo,
  FileUploadFieldInfo,
  MultitrackMediaInfo,
  InteractiveMediaInfo,
  MusicAccentuationInfo,
  MarkdownWithImageInfo,
  CombinedMultitrackMediaInfo,
  // The OMA plugins (formerly separate packages, decision D-022)
  PianoInfo,
  ListInfo,
  MusicMappingInfo,
  ProgressionModelsInfo,
  GapGeniusInfo,
  OrchestrationAssistantInfo,
  PitchAnalyzerInfo,
  EmbeddedHtmlInfo,
  FlipbookInfo,
  ChartsInfo,
  MeiStudioInfo
];

class PluginRegistry {
  pluginMap: Map<string, RegisteredPlugin>;

  constructor() {
    this.pluginMap = new Map();
  }

  setPlugins(container: Container, plugins: string[]) {
    for (const name of plugins) {
      logger.info(`Registering plugin '${name}'`);
      const type = builtInPluginInfos.find(plugin => plugin.typeName === name);
      if (!type) {
        throw new Error(`Could not resolve plugin '${name}'`);
      }

      const info = container.get(type);
      this.pluginMap.set(name, new RegisteredPlugin(name, info));
    }
  }

  ensureAllComponentsAreLoaded() {
    return Promise.all(
      [...this.pluginMap.values()].flatMap(plugin => [
        plugin.ensureDisplayComponentIsLoaded(),
        plugin.ensureEditorComponentIsLoaded()
      ])
    );
  }

  getRegisteredPlugin(pluginName: string) {
    return this.pluginMap.get(pluginName);
  }

  getAllRegisteredPlugins() {
    return [...this.pluginMap.values()];
  }
}

export default PluginRegistry;
