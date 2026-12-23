import { Radio } from '../../components/radio.tsx';
import { Button } from '../../components/ui/button.tsx';
import Info from '../../components/info.jsx';
import { TESTS_ORDER } from './constants.js';
import React, { useId, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { IconPlus } from '../../components/icons/icons.tsx';
import QuickTesterInfo from './quick-tester-info.jsx';
import ItemPanel from '../../components/item-panel.jsx';
import MarkdownInput from '../../components/markdown-input.jsx';
import { useService } from '../../components/container-context.js';
import { sectionEditorProps } from '../../ui/default-prop-types.js';
import ObjectWidthSlider from '../../components/object-width-slider.jsx';
import DragAndDropContainer from '../../components/drag-and-drop-container.jsx';
import { swapItemsAt, removeItemAt, moveItem } from '../../utils/array-utils.js';
import { Form, FormItem } from '../../components/form.tsx';

const RadioGroup = Radio.Group;
const RadioButton = Radio.Button;

function QuickTesterEditor({ content, onContentChanged }) {
  const droppableIdRef = useRef(useId());
  const { t } = useTranslation('quickTester');
  const quickTesterInfo = useService(QuickTesterInfo);

  const { tests, testsOrder, teaser, title, width } = content;

  const changeContent = newContentValues => {
    onContentChanged({ ...content, ...newContentValues });
  };

  const handleTeaserChanged = event => {
    const { value } = event.target;
    changeContent({ teaser: value });
  };

  const handleTitleChanged = event => {
    const { value } = event.target;
    changeContent({ title: value });
  };

  const handleWidthChanged = newValue => {
    changeContent({ width: newValue });
  };

  const handleInputQuestionChanged = (key, newValue) => {
    const newTests = tests.map(test => (test.key === key ? { ...test, question: newValue } : test));
    changeContent({ tests: newTests });
  };

  const handleInputAnswerChanged = (key, newValue) => {
    const newTests = tests.map(test => (test.key === key ? { ...test, answer: newValue } : test));
    changeContent({ tests: newTests });
  };

  const handleDeleteTest = index => {
    const newTests = removeItemAt(tests, index);
    changeContent({ tests: newTests });
  };

  const handleAddButtonClick = () => {
    const newTests = tests.slice();
    newTests.push(quickTesterInfo.getDefaultTest());
    changeContent({ tests: newTests });
  };

  const handleMoveTestUp = index => {
    const newTests = swapItemsAt(tests, index, index - 1);
    changeContent({ tests: newTests });
  };

  const handleMoveTestDown = index => {
    const newTests = swapItemsAt(tests, index, index + 1);
    changeContent({ tests: newTests });
  };

  const handleMoveTest = (fromIndex, toIndex) => {
    changeContent({ tests: moveItem(tests, fromIndex, toIndex) });
  };

  const handleTestsOrderChanged = event => {
    changeContent({ testsOrder: event.target.value });
  };

  const dragAndDropPanelItems = tests.map((test, index) => ({
    key: test.key,
    render: ({ dragHandleProps, isDragged, isOtherDragged }) => {
      return (
        <ItemPanel
          index={index}
          key={test.key}
          itemsCount={tests.length}
          isDragged={isDragged}
          isOtherDragged={isOtherDragged}
          dragHandleProps={dragHandleProps}
          header={t('testNumber', { number: index + 1 })}
          onMoveUp={handleMoveTestUp}
          onMoveDown={handleMoveTestDown}
          onDelete={handleDeleteTest}
        >
          <div className="QuickTesterEditor-testContent grid grid-flow-row gap-2.5">
            <div>
              <span className="QuickTesterEditor-testContentLabel mb-[5px] block">{t('common:question')}</span>
              <MarkdownInput
                preview
                debounced
                value={test.question}
                onChange={event => handleInputQuestionChanged(test.key, event.target.value)}
              />
            </div>
            <div>
              <span className="QuickTesterEditor-testContentLabel mb-[5px] block">{t('common:answer')}</span>
              <MarkdownInput
                preview
                debounced
                value={test.answer}
                onChange={event => handleInputAnswerChanged(test.key, event.target.value)}
              />
            </div>
          </div>
        </ItemPanel>
      );
    }
  }));

  return (
    <div className="QuickTesterEditor">
      <Form layout="horizontal" labelAlign="left">
        <FormItem label={`${t('teaser')}:`} columns="editor">
          <MarkdownInput inline value={teaser} onChange={handleTeaserChanged} />
        </FormItem>
        <FormItem label={`${t('common:title')}:`} columns="editor">
          <MarkdownInput inline value={title} onChange={handleTitleChanged} />
        </FormItem>
        <FormItem label={t('testsOrder')} columns="editor">
          <RadioGroup value={testsOrder} onChange={handleTestsOrderChanged}>
            <RadioButton value={TESTS_ORDER.given}>{t('testsOrderGiven')}</RadioButton>
            <RadioButton value={TESTS_ORDER.random}>{t('testsOrderRandom')}</RadioButton>
          </RadioGroup>
        </FormItem>
        <FormItem label={<Info tooltip={t('common:widthInfo')}>{t('common:width')}</Info>} columns="editor">
          <ObjectWidthSlider value={width} onChange={handleWidthChanged} />
        </FormItem>
      </Form>
      <DragAndDropContainer
        droppableId={droppableIdRef.current}
        items={dragAndDropPanelItems}
        onItemMove={handleMoveTest}
      />
      <Button onClick={handleAddButtonClick}>
        <IconPlus aria-label="plus" />
        {t('addTest')}
      </Button>
    </div>
  );
}

QuickTesterEditor.propTypes = {
  ...sectionEditorProps
};

export default QuickTesterEditor;
