import Fonte from './models/model-fonte.ts';
import Regola from './models/model-regola.ts';
import Cadence from './models/model-cadence.ts';
import Lamento from './models/model-lamento.ts';
import HalfCadence from './models/model-half-cadence.ts';
import Fauxbourdon from './models/model-fauxbourdon-down.ts';
import ParallelismUp from './models/model-parallelism-up.ts';
import AriaDiFiorenza from './models/model-aria-di-fiorenza.ts';
import InitialCadence from './models/model-initial-cadence.ts';
import CircleOfFifths from './models/model-circle-of-fifths.ts';
import ParallelismDown from './models/model-parallelism-down.ts';
import CircleOfFifthsUp from './models/model-circle-of-fifths-up.ts';
import FiveSixConsecutive from './models/model-five-six-consecutive.ts';
import UpperFiveModulation from './models/model-upper-five-modulation.ts';
import LowerFiveModulation from './models/model-lower-five-modulation.ts';
import CircleOfFifthsLinear from './models/model-circle-of-fifths-linear.ts';
import ParallelismDiminuated from './models/model-parallelism-diminuated.ts';
import type { ModelTemplate, ToneObject } from './progression-models-types.ts';

type PhraseModel = {
  getDefaultOptions: (modelKey?: string) => ModelTemplate;
  getVoices: (options?: ModelTemplate) => ToneObject[][];
};

const models: Record<string, PhraseModel> = {
  fonte: Fonte,
  regola: Regola,
  cadence: Cadence,
  lamento: Lamento,
  halfCadence: HalfCadence,
  fauxbourdon: Fauxbourdon,
  initialCadence: InitialCadence,
  ariaDiFiorenza: AriaDiFiorenza,
  circleOfFifths: CircleOfFifths,
  circleOfFifthsUp: CircleOfFifthsUp,
  parallelismUp: ParallelismUp,
  parallelismDown: ParallelismDown,
  fiveSixConsecutive: FiveSixConsecutive,
  upperFiveModulation: UpperFiveModulation,
  lowerFiveModulation: LowerFiveModulation,
  circleOfFifthsLinear: CircleOfFifthsLinear,
  parallelismDiminuated: ParallelismDiminuated
};

const ModelProvider = {
  getModel: (modelName: string) => models[modelName]
};

export default ModelProvider;
