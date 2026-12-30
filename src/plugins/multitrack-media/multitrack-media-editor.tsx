import { Button } from '../../components/ui/button.tsx';
import { useTranslation } from 'react-i18next';
import { IconPlus } from '../../components/icons/icons.tsx';
import cloneDeep from '../../utils/clone-deep.ts';
import ItemPanel from '../../components/item-panel.tsx';
import ClientConfig from '../../bootstrap/client-config.js';
import { getAccessibleUrl } from '../../utils/source-utils.ts';
import { shouldDisableVideo } from '../../utils/media-utils.ts';
import React, { useId, useMemo, useRef, useState } from 'react';
import { createDefaultTrack } from './multitrack-media-utils.ts';
import { useService } from '../../components/container-context.js';
import { MULTITRACK_PLAYER_TYPE } from '../../domain/constants.ts';
import TrackEditor from '../../components/media-player/track-editor.tsx';
import DragAndDropContainer from '../../components/drag-and-drop-container.tsx';
import { removeItemAt, swapItemsAt, moveItem } from '../../utils/array-utils.ts';
import TrackMixerEditor from '../../components/media-player/track-mixer-editor.tsx';
import PlayerSettingsEditor from '../../components/media-player/player-settings-editor.tsx';
import DefaultMultitrackMediaPlayer from '../../components/media-player/default-multitrack-media-player.tsx';
import PreciseMultitrackMediaPlayer from '../../components/media-player/precise-multitrack-media-player.tsx';
import { Form } from '../../components/form.tsx';
import type { SectionEditorProps } from '../plugin-types.ts';
import type { MultitrackMediaContent } from './multitrack-media-utils.ts';
import type { DragAndDropItemState } from '../../components/drag-and-drop-container.tsx';
import type { VolumePreset } from '../../components/media-player/media-player-types.ts';
import PlayerPreview from '../../components/media-player/player-preview.tsx';

function MultitrackMediaEditor({ content, onContentChanged }: SectionEditorProps<MultitrackMediaContent>) {
  const droppableIdRef = useRef(useId());
  const clientConfig = useService(ClientConfig) as { cdnRootUrl: string };
  const { t } = useTranslation('multitrackMedia');

  const [selectedVolumePresetIndex, setSelectedVolumePresetIndex] = useState(0);
  const [disableVideo, setDisableVideo] = useState(shouldDisableVideo(content.tracks[0].sourceUrl));

  const { tracks, volumePresets, showVideo, aspectRatio, posterImage, initialVolume, multitrackPlayerType } = content;

  const sources = useMemo(() => {
    return tracks.map(track => ({
      ...track,
      sourceUrl: getAccessibleUrl({ url: track.sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl })
    }));
  }, [tracks, clientConfig]);

  const changeContent = (newContentValues: Partial<MultitrackMediaContent>) => {
    const newContent = { ...content, ...newContentValues };
    const newDisableVideo = shouldDisableVideo(newContent.tracks[0].sourceUrl);

    if (newDisableVideo) {
      newContent.showVideo = false;
      newContent.posterImage = { sourceUrl: '' };
    }

    setDisableVideo(newDisableVideo);
    onContentChanged(newContent);
  };

  const handleTrackContentChange = (index: number, value: MultitrackMediaContent['tracks'][number]) => {
    const newTracks = cloneDeep(tracks);
    newTracks[index] = value;
    changeContent({ tracks: newTracks });
  };

  const handleMoveTrackUp = (index: number) => {
    const newTracks = swapItemsAt(tracks, index, index - 1);
    const newVolumePresets = cloneDeep(volumePresets);
    newVolumePresets.forEach(preset => {
      preset.tracks = swapItemsAt(preset.tracks, index, index - 1);
    });
    changeContent({ tracks: newTracks, volumePresets: newVolumePresets });
  };

  const handleMoveTrackDown = (index: number) => {
    const newTracks = swapItemsAt(tracks, index, index + 1);
    const newVolumePresets = cloneDeep(volumePresets);
    newVolumePresets.forEach(preset => {
      preset.tracks = swapItemsAt(preset.tracks, index, index + 1);
    });
    changeContent({ tracks: newTracks, volumePresets: newVolumePresets });
  };

  const handleMoveSecondaryTrack = (fromSecondaryTrackIndex: number, toSecondaryTrackIndex: number) => {
    const fromIndex = fromSecondaryTrackIndex + 1;
    const toIndex = toSecondaryTrackIndex + 1;
    const newTracks = moveItem(tracks, fromIndex, toIndex);
    const newVolumePresets = cloneDeep(volumePresets);
    newVolumePresets.forEach(preset => {
      preset.tracks = moveItem(preset.tracks, fromIndex, toIndex);
    });
    changeContent({ tracks: newTracks, volumePresets: newVolumePresets });
  };

  const handleDeleteTrack = (index: number) => {
    const newTracks = removeItemAt(tracks, index);
    const newVolumePresets = cloneDeep(volumePresets);
    newVolumePresets.forEach(preset => {
      preset.tracks = removeItemAt(preset.tracks, index);
    });
    changeContent({ tracks: newTracks, volumePresets: newVolumePresets });
  };

  const handleAddTrackButtonClick = () => {
    const newTracks = cloneDeep(tracks);
    newTracks.push(createDefaultTrack());
    const newVolumePresets = cloneDeep(volumePresets);
    newVolumePresets.forEach(preset => preset.tracks.push(1));
    changeContent({ tracks: newTracks, volumePresets: newVolumePresets });
  };

  const handlePlayerSettingsContentChange = (changedContent: Partial<MultitrackMediaContent>) => {
    changeContent(changedContent);
  };

  const handleSelectedVolumePresetChange = (volumePresetIndex: number) => {
    setSelectedVolumePresetIndex(volumePresetIndex);
  };

  const handleVolumePresetsChange = (updatedVolumePresets: VolumePreset[]) => {
    changeContent({ volumePresets: updatedVolumePresets });
  };

  const secondaryTracksCount = tracks.length - 1;

  const dragAndDropSecondaryTracks = tracks.slice(1).map((track, secondaryTrackIndex) => {
    const headerPrefix = t('common:secondaryTrack', { number: secondaryTrackIndex + 2 });
    const header = `${headerPrefix}${track.name ? ': ' : ''}${track.name}`;
    const trackIndex = secondaryTrackIndex + 1;

    return {
      key: track.key,
      render: ({ dragHandleProps, isDragged, isOtherDragged }: DragAndDropItemState) => {
        return (
          <ItemPanel
            canDeleteLastItem
            header={header}
            isDragged={isDragged}
            isOtherDragged={isOtherDragged}
            dragHandleProps={dragHandleProps}
            index={secondaryTrackIndex}
            itemsCount={secondaryTracksCount}
            key={track.key}
            onMoveUp={() => handleMoveTrackUp(trackIndex)}
            onMoveDown={() => handleMoveTrackDown(trackIndex)}
            onDelete={() => handleDeleteTrack(trackIndex)}
          >
            <TrackEditor
              content={track}
              usePlaybackRange={false}
              onContentChange={value => handleTrackContentChange(trackIndex, value)}
            />
          </ItemPanel>
        );
      }
    };
  });

  return (
    <div>
      <Form layout="horizontal" labelAlign="left">
        <ItemPanel
          key={tracks[0].key}
          header={`${t('common:mainTrack')}${tracks[0].name ? ': ' : ''}${tracks[0].name}`}
        >
          <TrackEditor content={tracks[0]} onContentChange={value => handleTrackContentChange(0, value)} />
        </ItemPanel>
        <DragAndDropContainer
          droppableId={droppableIdRef.current}
          items={dragAndDropSecondaryTracks}
          onItemMove={handleMoveSecondaryTrack}
        />

        <Button onClick={handleAddTrackButtonClick}>
          <IconPlus />
          {t('common:addTrack')}
        </Button>

        <ItemPanel header={t('common:player')}>
          <PlayerSettingsEditor
            useMultitrackPlayerType
            useShowVideo={multitrackPlayerType === MULTITRACK_PLAYER_TYPE.default}
            useAspectRatio={multitrackPlayerType === MULTITRACK_PLAYER_TYPE.default}
            usePosterImage={multitrackPlayerType === MULTITRACK_PLAYER_TYPE.default}
            useWidth
            content={content}
            disableVideo={disableVideo}
            onContentChange={handlePlayerSettingsContentChange}
          />
        </ItemPanel>

        <ItemPanel header={t('common:trackMixer')}>
          <PlayerPreview>
            {multitrackPlayerType === MULTITRACK_PLAYER_TYPE.default && (
              <DefaultMultitrackMediaPlayer
                allowLoop
                allowPlaybackRate
                aspectRatio={aspectRatio}
                initialVolume={initialVolume}
                posterImageUrl={getAccessibleUrl({ url: posterImage.sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl })}
                screenWidth={50}
                selectedVolumePresetIndex={selectedVolumePresetIndex}
                showVideo={!disableVideo && showVideo}
                sources={sources}
                volumePresets={volumePresets}
              />
            )}
            {multitrackPlayerType === MULTITRACK_PLAYER_TYPE.precise && (
              <PreciseMultitrackMediaPlayer
                allowLoop
                initialVolume={initialVolume}
                sources={sources}
                volumePresets={volumePresets}
              />
            )}
          </PlayerPreview>
          <TrackMixerEditor
            tracks={sources}
            volumePresets={volumePresets}
            onVolumePresetsChange={handleVolumePresetsChange}
            selectedVolumePresetIndex={selectedVolumePresetIndex}
            onSelectedVolumePresetIndexChange={handleSelectedVolumePresetChange}
          />
        </ItemPanel>
      </Form>
    </div>
  );
}

export default MultitrackMediaEditor;
