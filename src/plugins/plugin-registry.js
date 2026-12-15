import Logger from '../common/logger.js';
import AudioInfo from './audio/audio-info.jsx';
import VideoInfo from './video/video-info.jsx';
import ImageInfo from './image/image-info.jsx';
import TableInfo from './table/table-info.jsx';
import IframeInfo from './iframe/iframe-info.jsx';
import CatalogInfo from './catalog/catalog-info.jsx';
import RegisteredPlugin from './registered-plugin.js';
import MarkdownInfo from './markdown/markdown-info.jsx';
import SeparatorInfo from './separator/separator-info.jsx';
import PdfViewerInfo from './pdf-viewer/pdf-viewer-info.jsx';
import TextFieldInfo from './text-field/text-field-info.jsx';
import WhiteboardInfo from './whiteboard/whiteboard-info.jsx';
import AnnotationInfo from './annotation/annotation-info.jsx';
import DiagramNetInfo from './diagram-net/diagram-net-info.jsx';
import QuickTesterInfo from './quick-tester/quick-tester-info.jsx';
import AbcNotationInfo from './abc-notation/abc-notation-info.jsx';
import EarTrainingInfo from './ear-training/ear-training-info.jsx';
import SelectFieldInfo from './select-field/select-field-info.jsx';
import AudioWaveformInfo from './audio-waveform/audio-waveform-info.jsx';
import MediaAnalysisInfo from './media-analysis/media-analysis-info.jsx';
import MatchingCardsInfo from './matching-cards/matching-cards-info.jsx';
import MediaSlideshowInfo from './media-slideshow/media-slideshow-info.jsx';
import MusicXmlViewerInfo from './music-xml-viewer/music-xml-viewer-info.jsx';
import MultitrackMediaInfo from './multitrack-media/multitrack-media-info.jsx';
import TableOfContentsInfo from './table-of-contents/table-of-contents-info.jsx';
import FileUploadFieldInfo from './file-upload-field/file-upload-field-info.jsx';
import InteractiveMediaInfo from './interactive-media/interactive-media-info.jsx';
import MusicAccentuationInfo from './music-accentuation/music-accentuation-info.jsx';
import MarkdownWithImageInfo from './markdown-with-image/markdown-with-image-info.jsx';
import CombinedMultitrackMediaInfo from './combined-multitrack-media/combined-multitrack-media-info.jsx';
import ListInfo from './list/list-info.jsx';
import PianoInfo from './piano/piano-info.jsx';
import ChartsInfo from './charts/charts-info.jsx';
import FlipbookInfo from './flipbook/flipbook-info.jsx';
import GapGeniusInfo from './gap-genius/gap-genius-info.jsx';
import MeiStudioInfo from './mei-studio/mei-studio-info.jsx';
import EmbeddedHtmlInfo from './embedded-html/embedded-html-info.jsx';
import MusicMappingInfo from './music-mapping/music-mapping-info.jsx';
import PitchAnalyzerInfo from './pitch-analyzer/pitch-analyzer-info.jsx';
import ProgressionModelsInfo from './progression-models/progression-models-info.jsx';
import OrchestrationAssistantInfo from './orchestration-assistant/orchestration-assistant-info.jsx';

const logger = new Logger(import.meta.url);

const builtInPluginInfos = [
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
  constructor() {
    this.pluginMap = new Map();
  }

  setPlugins(container, plugins) {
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

  getRegisteredPlugin(pluginName) {
    return this.pluginMap.get(pluginName);
  }

  getAllRegisteredPlugins() {
    return [...this.pluginMap.values()];
  }
}

export default PluginRegistry;
