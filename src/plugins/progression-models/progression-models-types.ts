// A tone of a voice: its place in the circle of fifths (0 is C, 1 is G, -1 is F), its octave and its length in units of
// the measure; `force` shows its accidental even where it is redundant
export type ToneObject = {
  fifthsValue: number;
  octave: number;
  length: number;
  force: boolean;
};

// The settings of a model that only some models have. A checkbox: its value and whether it is disabled
export type FlagProperty = [value: boolean, isDisabled: boolean];

// A number: its value, its maximum and whether it is disabled
export type NumberProperty = [value: number, max: number, isDisabled: boolean];

type NumberPropertyName = 'numberOfSections' | 'partLengthValues' | 'partToBeginValues';

type FlagPropertyName =
  | 'bassReverse'
  | 'begin65'
  | 'changeMode'
  | 'chromatic'
  | 'chromatic2'
  | 'chromatic3'
  | 'chromaticBass'
  | 'confirmation'
  | 'diatonic'
  | 'endWithMajorChord'
  | 'endWithoutSuspension'
  | 'expanded'
  | 'hasDd'
  | 'isBegin'
  | 'isDeceptiv'
  | 'isFinal'
  | 'isUpwards'
  | 'isVariation'
  | 'italianSixth'
  | 'lastBassNoteUp'
  | 'prinner'
  | 'schema'
  | 'short'
  | 'syncopation'
  | 'withRootNotes';

// A model has only some of them, and its own code reads only those
export type ModelProperties = Record<NumberPropertyName, NumberProperty> & Record<FlagPropertyName, FlagProperty>;

export type ModelExampleContent = { name?: string | null; abc?: string | null };

// A voice-leading model as the content stores it: the author's settings of one of the templates in model-templates.ts
export type ModelTemplate = {
  key: string;
  name: string;
  modelKey: string;
  availableKeys: string[];
  // The octaves by which the three voices are shifted
  transposeValues: number[];
  // The order of the three voices (1 to 3)
  voiceArrangement: number[];
  // The voice the arrow buttons shift
  radioValue: number;
  customDescription: string;
  showDescription: boolean;
  example: ModelExampleContent;
  addProps: ModelProperties;
};
