import { Button } from '../../components/ui/button.tsx';
import Info from '../../components/info.tsx';
import { useTranslation } from 'react-i18next';
import { IconPlus } from '../../components/icons/icons.tsx';
import cloneDeep from '../../utils/clone-deep.ts';
import ItemPanel from '../../components/item-panel.tsx';
import ClientConfig from '../../bootstrap/client-config.ts';
import MarkdownInput from '../../components/markdown-input.tsx';
import { getAccessibleUrl } from '../../utils/source-utils.ts';
import { shouldDisableVideo } from '../../utils/media-utils.ts';
import React, { useId, useMemo, useRef, useState } from 'react';
import { useService } from '../../components/container-context.js';
import TrackEditor from '../../components/media-player/track-editor.tsx';
import ObjectWidthSlider from '../../components/object-width-slider.tsx';
import WarningIcon from '../../components/icons/general/warning-icon.tsx';
import DragAndDropContainer from '../../components/drag-and-drop-container.tsx';
import { createDefaultPlayer2Track } from './combined-multitrack-media-utils.ts';
import TrackMixerEditor from '../../components/media-player/track-mixer-editor.tsx';
import { MULTITRACK_PLAYER_TYPE } from '../../domain/constants.ts';
import PlayerSettingsEditor from '../../components/media-player/player-settings-editor.tsx';
import { moveItem, removeItemAt, replaceItemAt, swapItemsAt } from '../../utils/array-utils.ts';
import DefaultMultitrackMediaPlayer from '../../components/media-player/default-multitrack-media-player.tsx';
import PreciseMultitrackMediaPlayer from '../../components/media-player/precise-multitrack-media-player.tsx';
import { Form, FormItem } from '../../components/form.tsx';
import type { SectionEditorProps } from '../plugin-types.ts';
import type { CombinedMultitrackMediaContent } from './combined-multitrack-media-utils.ts';
import type { ChangeEvent } from 'react';
import type { DragAndDropItemState } from '../../components/drag-and-drop-container.tsx';
import type { VolumePreset } from '../../components/media-player/media-player-types.ts';
import PlayerPreview from '../../components/media-player/player-preview.tsx';

function CombinedMultitrackMediaEditor({
  content,
  onContentChanged
}: SectionEditorProps<CombinedMultitrackMediaContent>) {
  const droppableIdRef = useRef(useId());
  const clientConfig = useService(ClientConfig) as { cdnRootUrl: string };
  const { t } = useTranslation('combinedMultitrackMedia');

  const { note, width, player1, player2 } = content;

  const [selectedVolumePresetIndex, setSelectedVolumePresetIndex] = useState(0);
  const [disableVideo, setDisableVideo] = useState(shouldDisableVideo(player1.track.sourceUrl));

  const player2Sources = useMemo(() => {
    return player2.tracks.map(track => ({
      ...track,
      sourceUrl: getAccessibleUrl({ url: track.sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl })
    }));
  }, [player2.tracks, clientConfig]);

  const changeContent = (newContentValues: Partial<CombinedMultitrackMediaContent>) => {
    const newContent = { ...content, ...newContentValues };
    const newDisableVideo = shouldDisableVideo(newContent.player1.track.sourceUrl);

    if (newDisableVideo) {
      newContent.player1.showVideo = false;
      newContent.player1.posterImage = { sourceUrl: '' };
    }

    setDisableVideo(newDisableVideo);
    onContentChanged(newContent);
  };

  const handleNoteChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    changeContent({ note: event.target.value });
  };

  const handleWidthChange = (newValue: number) => {
    changeContent({ width: newValue });
  };

  const handlePlayer1TrackContentChange = (newTrack: CombinedMultitrackMediaContent['player1']['track']) => {
    changeContent({ player1: { ...player1, track: newTrack } });
  };

  const handlePlayer2TrackContentChange = (
    index: number,
    newTrack: CombinedMultitrackMediaContent['player2']['tracks'][number]
  ) => {
    const newTracks = replaceItemAt(player2.tracks, newTrack, index);
    changeContent({ player2: { ...player2, tracks: newTracks } });
  };

  const handlePlayer1SettingsContentChange = (newSettings: Partial<CombinedMultitrackMediaContent['player1']>) => {
    changeContent({ player1: { ...player1, ...newSettings } });
  };

  const handlePlayer2SettingsContentChange = (newSettings: Partial<CombinedMultitrackMediaContent['player2']>) => {
    changeContent({ player2: { ...player2, ...newSettings } });
  };

  const handleMovePlayer2TrackUp = (index: number) => {
    const newTracks = swapItemsAt(player2.tracks, index, index - 1);
    const newVolumePresets = cloneDeep(player2.volumePresets);
    newVolumePresets.forEach(preset => {
      preset.tracks = swapItemsAt(preset.tracks, index, index - 1);
    });
    changeContent({ player2: { ...player2, tracks: newTracks, volumePresets: newVolumePresets } });
  };

  const handleMovePlayer2TrackDown = (index: number) => {
    const newTracks = swapItemsAt(player2.tracks, index, index + 1);
    const newVolumePresets = cloneDeep(player2.volumePresets);
    newVolumePresets.forEach(preset => {
      preset.tracks = swapItemsAt(preset.tracks, index, index + 1);
    });
    changeContent({ player2: { ...player2, tracks: newTracks, volumePresets: newVolumePresets } });
  };

  const handleMovePlayer2Track = (fromIndex: number, toIndex: number) => {
    const newTracks = moveItem(player2.tracks, fromIndex, toIndex);
    const newVolumePresets = cloneDeep(player2.volumePresets);
    newVolumePresets.forEach(preset => {
      preset.tracks = moveItem(preset.tracks, fromIndex, toIndex);
    });
    changeContent({ player2: { ...player2, tracks: newTracks, volumePresets: newVolumePresets } });
  };

  const handleAddPlayer2TrackButtonClick = () => {
    const newTracks = cloneDeep(player2.tracks);
    newTracks.push(createDefaultPlayer2Track());
    const newVolumePresets = cloneDeep(player2.volumePresets);
    newVolumePresets.forEach(preset => preset.tracks.push(1));
    changeContent({ player2: { ...player2, tracks: newTracks, volumePresets: newVolumePresets } });
  };

  const handleDeletePlayer2Track = (index: number) => {
    const newTracks = removeItemAt(player2.tracks, index);
    const newVolumePresets = cloneDeep(player2.volumePresets);
    newVolumePresets.forEach(preset => {
      preset.tracks = removeItemAt(preset.tracks, index);
    });
    changeContent({ player2: { ...player2, tracks: newTracks, volumePresets: newVolumePresets } });
  };

  const handleSelectedVolumePresetChange = (volumePresetIndex: number) => {
    setSelectedVolumePresetIndex(volumePresetIndex);
  };

  const handleVolumePresetsChange = (updatedVolumePresets: VolumePreset[]) => {
    changeContent({ player2: { ...player2, volumePresets: updatedVolumePresets } });
  };

  const dragAndDropPlayer2Tracks = player2.tracks.map((track, index) => {
    const headerPrefix1 = t('playerNumber', { number: 2 });
    const headerPrefix2 = t('common:secondaryTrack', { number: index + 1 });
    const header = `${headerPrefix1} - ${headerPrefix2}${track.name ? ': ' : ''}${track.name}`;

    return {
      key: track.key,
      render: ({ dragHandleProps, isDragged, isOtherDragged }: DragAndDropItemState) => {
        return (
          <ItemPanel
            canDeleteLastItem={false}
            header={header}
            isDragged={isDragged}
            isOtherDragged={isOtherDragged}
            dragHandleProps={dragHandleProps}
            index={index}
            itemsCount={player2.tracks.length}
            key={track.key}
            onMoveUp={() => handleMovePlayer2TrackUp(index)}
            onMoveDown={() => handleMovePlayer2TrackDown(index)}
            onDelete={() => handleDeletePlayer2Track(index)}
          >
            <TrackEditor
              content={track}
              usePlaybackRange={false}
              onContentChange={value => handlePlayer2TrackContentChange(index, value)}
            />
          </ItemPanel>
        );
      }
    };
  });

  return (
    <div>
      <Form layout="horizontal" labelAlign="left">
        <div className="mb-10 grid grid-flow-col items-center gap-2.5 pb-2.5 text-(length:--oma-font-size-sm) italic [border-bottom:1px_solid_var(--oma-border)] [justify-content:start]">
          <WarningIcon className="text-warning-dark" />
          {t('common:playerNotSupportedOnIOS')}
        </div>

        <FormItem columns="editor" label={<Info tooltip={t('noteInfo')}>{t('note')}</Info>}>
          <MarkdownInput inline value={note} onChange={handleNoteChange} />
        </FormItem>

        <FormItem columns="editor" label={<Info tooltip={t('common:widthInfo')}>{t('common:width')}</Info>}>
          <ObjectWidthSlider value={width} onChange={handleWidthChange} />
        </FormItem>

        <ItemPanel header={t('playerNumber', { number: 1 })}>
          <TrackEditor content={player1.track} useName={false} onContentChange={handlePlayer1TrackContentChange} />
          <PlayerSettingsEditor
            useShowVideo
            useAspectRatio
            usePosterImage
            content={player1}
            disableVideo={disableVideo}
            onContentChange={handlePlayer1SettingsContentChange}
          />
        </ItemPanel>

        <ItemPanel header={t('playerNumber', { number: 2 })}>
          <PlayerSettingsEditor
            content={player2}
            useMultitrackPlayerType
            onContentChange={handlePlayer2SettingsContentChange}
          />
        </ItemPanel>

        <DragAndDropContainer
          droppableId={droppableIdRef.current}
          items={dragAndDropPlayer2Tracks}
          onItemMove={handleMovePlayer2Track}
        />

        <Button onClick={handleAddPlayer2TrackButtonClick}>
          <IconPlus />
          {t('addPlayer2Track')}
        </Button>

        <ItemPanel header={`${t('playerNumber', { number: 2 })} - ${t('common:trackMixer')}`}>
          <PlayerPreview>
            {player2.multitrackPlayerType === MULTITRACK_PLAYER_TYPE.default && (
              <DefaultMultitrackMediaPlayer
                initialVolume={player2.initialVolume}
                selectedVolumePresetIndex={selectedVolumePresetIndex}
                sources={player2Sources}
                volumePresets={player2.volumePresets}
              />
            )}
            {player2.multitrackPlayerType === MULTITRACK_PLAYER_TYPE.precise && (
              <PreciseMultitrackMediaPlayer
                allowLoop
                initialVolume={player2.initialVolume}
                sources={player2Sources}
                volumePresets={player2.volumePresets}
              />
            )}
          </PlayerPreview>
          <TrackMixerEditor
            tracks={player2Sources}
            volumePresets={player2.volumePresets}
            onVolumePresetsChange={handleVolumePresetsChange}
            selectedVolumePresetIndex={selectedVolumePresetIndex}
            onSelectedVolumePresetIndexChange={handleSelectedVolumePresetChange}
          />
        </ItemPanel>
      </Form>
    </div>
  );
}

export default CombinedMultitrackMediaEditor;
