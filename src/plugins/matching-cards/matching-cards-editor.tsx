import classNames from 'classnames';
import { SIZE } from './constants.ts';
import React, { useState } from 'react';
import Info from '../../components/info.tsx';
import { useTranslation } from 'react-i18next';
import cloneDeep from '../../utils/clone-deep.ts';
import { Radio } from '../../components/radio.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Divider } from '../../components/divider.tsx';
import { resizeTilePairs } from './matching-cards-utils.ts';
import { FlipCardFace } from '../../components/flip-card.tsx';
import MatchingCardsTileEditor from './matching-cards-tile-editor.tsx';
import type { FieldChangeEvent } from './matching-cards-tile-editor.tsx';
import ObjectWidthSlider from '../../components/object-width-slider.tsx';
import MatchingCardsTileDisplay from './matching-cards-tile-display.tsx';
import { Form, FormItem } from '../../components/form.tsx';
import { contentWidthClassName } from '../../components/utility-classes.ts';
import type { SectionEditorProps } from '../plugin-types.ts';
import type { MatchingCardsContent } from './matching-cards-info.tsx';
import type { RadioChangeEvent } from '../../components/radio.tsx';

const RadioGroup = Radio.Group;
const RadioButton = Radio.Button;

// Selected: antd's primary button; missing tile data: its danger style
const TILE_BUTTON_VARIANTS = {
  selected: { complete: 'default', missing: 'destructive-solid' },
  other: { complete: 'outline', missing: 'destructive' }
} as const;

function MatchingCardsEditor({ content, onContentChanged }: SectionEditorProps<MatchingCardsContent>) {
  const { t } = useTranslation('matchingCards');

  const { size, tilePairs, width } = content;
  const [selectedTilesPairIndex, setSelectedTilesPairIndex] = useState(0);

  const renderTileButton = (index: number) => {
    const isTileDataMissing = tilePairs[index].some(tile => !tile.text && !tile.sourceUrl);
    return (
      <Button
        key={index}
        className="mr-2.5"
        variant={
          TILE_BUTTON_VARIANTS[selectedTilesPairIndex === index ? 'selected' : 'other'][
            isTileDataMissing ? 'missing' : 'complete'
          ]
        }
        onClick={() => setSelectedTilesPairIndex(index)}
      >
        {index + 1}
      </Button>
    );
  };

  const changeContent = (newContentValues: Partial<MatchingCardsContent>) => {
    const newContent = { ...content, ...newContentValues };
    onContentChanged(newContent);
  };

  const handleWidthChange = (value: number) => {
    changeContent({ width: value });
  };

  const handleSizeChange = (event: RadioChangeEvent<MatchingCardsContent['size']>) => {
    const { value } = event.target;
    const newTilePairs = resizeTilePairs(tilePairs, value);
    if (selectedTilesPairIndex >= newTilePairs.length) {
      setSelectedTilesPairIndex(0);
    }
    changeContent({ size: value, tilePairs: newTilePairs });
  };

  const handleTileTextChange = (event: FieldChangeEvent, tileIndex: number) => {
    const { value } = event.target;
    const newTilePairs: MatchingCardsContent['tilePairs'] = cloneDeep(tilePairs);
    newTilePairs[selectedTilesPairIndex][tileIndex].text = value;
    changeContent({ tilePairs: newTilePairs });
  };

  const handleTileSourceUrlChange = (value: string, tileIndex: number) => {
    const newTilePairs: MatchingCardsContent['tilePairs'] = cloneDeep(tilePairs);
    newTilePairs[selectedTilesPairIndex][tileIndex].sourceUrl = value;
    newTilePairs[selectedTilesPairIndex][tileIndex].playbackRange = [0, 1];
    changeContent({ tilePairs: newTilePairs });
  };

  const handleTilePlaybackRangeChange = (value: number[], tileIndex: number) => {
    const newTilePairs: MatchingCardsContent['tilePairs'] = cloneDeep(tilePairs);
    newTilePairs[selectedTilesPairIndex][tileIndex].playbackRange = value;
    changeContent({ tilePairs: newTilePairs });
  };

  const renderTileEditor = (tileIndex: number) => {
    const tile = tilePairs[selectedTilesPairIndex][tileIndex];

    return (
      <MatchingCardsTileEditor
        text={tile.text}
        sourceUrl={tile.sourceUrl}
        playbackRange={tile.playbackRange}
        onTextChange={event => handleTileTextChange(event, tileIndex)}
        onSourceUrlChange={value => handleTileSourceUrlChange(value, tileIndex)}
        onPlaybackRangeChange={value => handleTilePlaybackRangeChange(value, tileIndex)}
      />
    );
  };

  const previewClasses = classNames(
    contentWidthClassName(width),
    'mx-auto my-0 grid gap-2.5 p-2.5',
    { 'grid-cols-[0.5fr_1fr_1fr_0.5fr]': size === SIZE.threeByThree },
    { 'grid-cols-[repeat(4,1fr)]': size === SIZE.fourByFour }
  );

  return (
    <div>
      <Form labelAlign="left">
        <FormItem label={t('common:size')} columns="editor">
          <RadioGroup value={size} onChange={handleSizeChange}>
            <RadioButton value={SIZE.threeByThree}>3 x 3</RadioButton>
            <RadioButton value={SIZE.fourByFour}>4 x 4</RadioButton>
          </RadioGroup>
        </FormItem>
        <FormItem
          className="mt-5"
          label={<Info tooltip={t('common:widthInfo')}>{t('common:width')}</Info>}
          columns="editor"
        >
          <ObjectWidthSlider value={width} onChange={handleWidthChange} />
        </FormItem>
        <FormItem label={t('tilePairs')} columns="editor">
          <div className="flex flex-wrap">{tilePairs.map((pair, index) => renderTileButton(index))}</div>
        </FormItem>

        <Divider plain>{t('tileA')}</Divider>
        {renderTileEditor(0)}

        <Divider plain>{t('tileB')}</Divider>
        {renderTileEditor(1)}
      </Form>

      <Divider plain>{t('preview')}</Divider>
      <div className={previewClasses}>
        <div className="[aspect-ratio:unset]" />
        <div className="aspect-[1]">
          <div className="relative size-full">
            <FlipCardFace
              content={
                <MatchingCardsTileDisplay
                  text={tilePairs[selectedTilesPairIndex][0].text}
                  sourceUrl={tilePairs[selectedTilesPairIndex][0].sourceUrl}
                  playbackRange={tilePairs[selectedTilesPairIndex][0].playbackRange}
                />
              }
            />
          </div>
        </div>
        <div className="aspect-[1]">
          <div className="relative size-full">
            <FlipCardFace
              content={
                <MatchingCardsTileDisplay
                  text={tilePairs[selectedTilesPairIndex][1].text}
                  sourceUrl={tilePairs[selectedTilesPairIndex][1].sourceUrl}
                  playbackRange={tilePairs[selectedTilesPairIndex][1].playbackRange}
                />
              }
            />
          </div>
        </div>
        <div className="[aspect-ratio:unset]" />
      </div>
    </div>
  );
}

export default MatchingCardsEditor;
