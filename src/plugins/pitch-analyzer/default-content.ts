import version from './version.ts';
import { TASK_MODE, TASK_AUDIO_TYPE } from './constants.ts';

export function getDefaultContent() {
  return {
    version: version.toString(),
    width: 100,
    taskMode: TASK_MODE.none,
    taskWidth: 100,
    taskDescription: '',
    taskAbcCode: '',
    taskImage: { sourceUrl: '', copyrightNotice: '' },
    taskAudioType: TASK_AUDIO_TYPE.none,
    taskAudioSourceUrl: '',
    chordMap: null,
    parsedScore: null
  };
}
