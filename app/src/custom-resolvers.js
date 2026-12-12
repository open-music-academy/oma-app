import SiteLogo from './custom-components/site-logo.js';
import PageTemplate from './custom-components/page-template.js';
import EducanduPluginList from '../../src/plugins/list/index.js';
import EducanduPluginPiano from '../../src/plugins/piano/index.js';
import EducanduPluginCharts from '../../src/plugins/charts/index.js';
import HomepageTemplate from './custom-components/homepage-template.js';
import EducanduPluginFlipbook from '../../src/plugins/flipbook/index.js';
import EducanduPluginMeiStudio from '../../src/plugins/mei-studio/index.js';
import EducanduPluginGapGenius from '../../src/plugins/gap-genius/index.js';
import EducanduPluginEmbeddedHtml from '../../src/plugins/embedded-html/index.js';
import EducanduPluginMusicMapping from '../../src/plugins/music-mapping/index.js';
import EducanduPluginPitchAnalyzer from '../../src/plugins/pitch-analyzer/index.js';
import EducanduPluginProgressionModels from '@musikisum/educandu-plugin-progression-models';
import EducanduPluginOrchestrationAssistant from '../../src/plugins/orchestration-assistant/index.js';

export default {
  resolveCustomPageTemplate: () => PageTemplate,
  resolveCustomHomePageTemplate: () => HomepageTemplate,
  resolveCustomSiteLogo: () => SiteLogo,
  resolveCustomPluginInfos: () => [
    EducanduPluginPiano,
    EducanduPluginList,
    EducanduPluginMusicMapping,
    EducanduPluginProgressionModels,
    EducanduPluginGapGenius,
    EducanduPluginOrchestrationAssistant,
    EducanduPluginPitchAnalyzer,
    EducanduPluginEmbeddedHtml,
    EducanduPluginFlipbook,
    EducanduPluginCharts,
    EducanduPluginMeiStudio
  ]
};
