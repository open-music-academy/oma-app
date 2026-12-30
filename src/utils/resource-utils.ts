import urlUtils from './url-utils.ts';
import type { TFunction } from 'i18next';
import { RESOURCE_TYPE, type ResourceType } from '../domain/constants.ts';
import FilePdfIcon from '../components/icons/files/file-pdf-icon.jsx';
import FileImageIcon from '../components/icons/files/file-image-icon.jsx';
import FileAudioIcon from '../components/icons/files/file-audio-icon.jsx';
import FileVideoIcon from '../components/icons/files/file-video-icon.jsx';
import FileUnknownIcon from '../components/icons/files/file-unknown-icon.jsx';
import FilePdfFilledIcon from '../components/icons/files/file-pdf-filled-icon.jsx';
import FileImageFilledIcon from '../components/icons/files/file-image-filled-icon.jsx';
import FileAudioFilledIcon from '../components/icons/files/file-audio-filled-icon.jsx';
import FileVideoFilledIcon from '../components/icons/files/file-video-filled-icon.jsx';
import FileUnknownFilledIcon from '../components/icons/files/file-unknown-filled-icon.jsx';

const resorceTypeByExtension: Record<string, ResourceType> = {
  '.jpg': RESOURCE_TYPE.image,
  '.jpeg': RESOURCE_TYPE.image,
  '.gif': RESOURCE_TYPE.image,
  '.png': RESOURCE_TYPE.image,
  '.tiff': RESOURCE_TYPE.image,
  '.raw': RESOURCE_TYPE.image,
  '.webp': RESOURCE_TYPE.image,
  '.svg': RESOURCE_TYPE.image,
  '.aac': RESOURCE_TYPE.audio,
  '.m4a': RESOURCE_TYPE.audio,
  '.mp3': RESOURCE_TYPE.audio,
  '.oga': RESOURCE_TYPE.audio,
  '.ogg': RESOURCE_TYPE.audio,
  '.wav': RESOURCE_TYPE.audio,
  '.flac': RESOURCE_TYPE.audio,
  '.mp4': RESOURCE_TYPE.video,
  '.m4v': RESOURCE_TYPE.video,
  '.ogv': RESOURCE_TYPE.video,
  '.webm': RESOURCE_TYPE.video,
  '.mpg': RESOURCE_TYPE.video,
  '.mpeg': RESOURCE_TYPE.video,
  '.mov': RESOURCE_TYPE.video,
  '.avi': RESOURCE_TYPE.video,
  '.mkv': RESOURCE_TYPE.video,
  '.pdf': RESOURCE_TYPE.pdf
};

export const getResourceType = (url: string | null | undefined): ResourceType => {
  const { extension } = urlUtils.splitAtExtension(url);
  const lowercasedExtension = extension.toLowerCase();
  return extension ? resorceTypeByExtension[lowercasedExtension] || RESOURCE_TYPE.unknown : RESOURCE_TYPE.none;
};

export const getResourceIconByResourceType = ({ resourceType, filled }: { resourceType: string; filled?: boolean }) => {
  switch (resourceType) {
    case RESOURCE_TYPE.image:
      return filled ? FileImageFilledIcon : FileImageIcon;
    case RESOURCE_TYPE.audio:
      return filled ? FileAudioFilledIcon : FileAudioIcon;
    case RESOURCE_TYPE.video:
      return filled ? FileVideoFilledIcon : FileVideoIcon;
    case RESOURCE_TYPE.pdf:
      return filled ? FilePdfFilledIcon : FilePdfIcon;
    default:
      return filled ? FileUnknownFilledIcon : FileUnknownIcon;
  }
};

export const getResourceIconByUrl = ({ url, filled }: { url: string | null | undefined; filled?: boolean }) => {
  const resourceType = getResourceType(url);

  return getResourceIconByResourceType({ resourceType, filled });
};

export const getResourceTypeTranslation = ({ resourceType, t }: { resourceType: string; t: TFunction }) => {
  return t(`common:resourceType_${resourceType}`);
};
