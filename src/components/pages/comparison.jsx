import PropTypes from 'prop-types';
import classNames from 'classnames';
import DiffView from '../diff-view.jsx';
import routes from '../../utils/routes.js';
import { Select } from '../select.tsx';
import { Tooltip } from '../tooltip.tsx';
import { Button } from '../ui/button.tsx';
import PageTemplate from '../page-template.jsx';
import SectionDisplay from '../section-display.jsx';
import { useRequest } from '../request-context.js';
import { useService } from '../container-context.js';
import { useDateFormat } from '../locale-context.jsx';
import { AlignLeftIcon } from '../icons/icons.tsx';
import { Trans, useTranslation } from 'react-i18next';
import PreviewIcon from '../icons/general/preview-icon.jsx';
import PluginRegistry from '../../plugins/plugin-registry.js';
import React, { Fragment, useEffect, useMemo, useState } from 'react';
import { documentRevisionShape } from '../../ui/default-prop-types.js';
import { getVersionedDocumentRevisions } from '../../utils/document-utils.js';
import { ensurePluginComponentAreLoadedForSections } from '../../utils/plugin-utils.js';
import {
  createDocumentRevisionComparison,
  SECTION_CHANGE_TYPE
} from '../../utils/document-revision-comparison-utils.js';
import { actionButtonClassName, pageTitleClassName } from '../utility-classes.ts';

const { Option } = Select;

const NOOP = () => {};

const SECTION_CONTEXT = { isPreview: true };

const DISPLAY_MODE = {
  text: 'text',
  preview: 'preview'
};

const TARGET = {
  old: 'old',
  new: 'new'
};

class ComparisonPreloader {
  static dependencies = [PluginRegistry];

  constructor(pluginRegistry) {
    this.pluginRegistry = pluginRegistry;
  }

  preload({ initialState }) {
    return ensurePluginComponentAreLoadedForSections({
      sections: initialState.revisions.flatMap(revision => revision.sections),
      pluginRegistry: this.pluginRegistry,
      displayOnly: true
    });
  }
}

const resetSectionInInput = (input, sectionComparisonKey) => {
  return {
    ...input,
    sections: {
      ...input.sections,
      [sectionComparisonKey]: {
        ...input.sections[sectionComparisonKey],
        data: null,
        files: []
      }
    }
  };
};

const createEmptyDocumentInput = comparison => {
  return {
    sections: Object.fromEntries(
      comparison.sections.map(sectionComparison => [sectionComparison.key, { data: null, files: [], comments: [] }])
    ),
    pendingFileMap: {}
  };
};

function Comparison({ initialState }) {
  const request = useRequest();
  const { revisions } = initialState;
  const { formatDate } = useDateFormat();
  const { t } = useTranslation('comparison');
  const pluginRegistry = useService(PluginRegistry);
  const [comparison, setComparison] = useState(null);
  const [pendingOldInput, setPendingOldInput] = useState(null);
  const [pendingNewInput, setPendingNewInput] = useState(null);
  const [oldRevisionId, setOldRevisionId] = useState(request.query.oldId);
  const [newRevisionId, setNewRevisionId] = useState(request.query.newId);
  const [displayModesByMappedRevisionKey, setDisplayModesByMappedRevisionKey] = useState({});

  const versionedRevisions = useMemo(() => getVersionedDocumentRevisions(revisions, t), [revisions, t]);

  useEffect(() => {
    const oldRevision = revisions.find(rev => rev._id === oldRevisionId);
    const newRevision = revisions.find(rev => rev._id === newRevisionId);
    if (newRevision.order < oldRevision.order) {
      setOldRevisionId(newRevision._id);
      setNewRevisionId(oldRevision._id);
      return;
    }

    const documentId = revisions[0].documentId;
    const newComparison = createDocumentRevisionComparison(oldRevision, newRevision, pluginRegistry);
    setComparison(newComparison);
    setPendingOldInput(createEmptyDocumentInput(newComparison));
    setPendingNewInput(createEmptyDocumentInput(newComparison));
    setDisplayModesByMappedRevisionKey(
      newComparison.sections.reduce((accu, { key }) => ({ ...accu, [key]: DISPLAY_MODE.text }), {})
    );
    history.replaceState(
      null,
      '',
      routes.getDocumentRevisionComparisonUrl({ documentId, oldId: oldRevisionId, newId: newRevisionId })
    );
  }, [pluginRegistry, revisions, oldRevisionId, newRevisionId]);

  const handleSectionDisplayModeChange = (sectionComparisonKey, newDisplayMode) => {
    setPendingOldInput(input => resetSectionInInput(input, sectionComparisonKey));
    setPendingNewInput(input => resetSectionInInput(input, sectionComparisonKey));
    setDisplayModesByMappedRevisionKey(oldModes => ({ ...oldModes, [sectionComparisonKey]: newDisplayMode }));
  };

  const handleSectionInputChange = (sectionComparisonKey, target, newData) => {
    const handler = target === TARGET.old ? setPendingOldInput : setPendingNewInput;
    handler(input => ({
      ...input,
      sections: {
        ...input.sections,
        [sectionComparisonKey]: {
          ...input.sections[sectionComparisonKey],
          data: newData
        }
      }
    }));
  };

  const renderSelectOption = revision => (
    <span className="grid grid-flow-row gap-[2px] px-0 py-[2px]">
      <div>{revision.versionText}</div>
      <div className="text-foreground-secondary">{formatDate(revision.createdOn)}</div>
    </span>
  );

  const renderPanelToolbarAction = action => (
    <Tooltip key={action.key} title={action.tooltip} placement="topRight">
      <Button variant="ghost" size="icon-sm" className={actionButtonClassName} onClick={action.handleAction}>
        {action.icon}
      </Button>
    </Tooltip>
  );

  const renderPanel = ({ id, info, actions, content }) => (
    <section key={id} id={id} className="min-h-[50px] rounded-md border border-border bg-white">
      <div className="flex justify-between rounded-t-md bg-background-base p-[calc(var(--oma-content-padding)/2)]">
        <div className="flex-[1_1_100%]">{info}</div>
        <div className="grid grid-flow-col gap-[3px]">{actions.map(renderPanelToolbarAction)}</div>
      </div>
      <div className="ComparisonPage-panelToolbarContent">{content}</div>
    </section>
  );

  const renderSectionPreview = (section, sectionComparisonKey, target) => {
    const pendingInput = target === TARGET.old ? pendingOldInput : pendingNewInput;
    return (
      <SectionDisplay
        canModifyInput
        canEdit={false}
        canCopyToClipboard={false}
        key={`${section.key}-${target}`}
        section={section}
        sectionInput={pendingInput?.sections[sectionComparisonKey] || null}
        isDragged={false}
        isEditing={false}
        isPending={false}
        dragHandleProps={{}}
        canHardDelete={false}
        context={SECTION_CONTEXT}
        isOtherSectionDragged={false}
        onSectionDelete={NOOP}
        onSectionMoveUp={NOOP}
        onSectionMoveDown={NOOP}
        onSectionEditLeave={NOOP}
        onSectionEditEnter={NOOP}
        onSectionDuplicate={NOOP}
        onSectionHardDelete={NOOP}
        onPendingSectionApply={NOOP}
        onSectionContentChange={NOOP}
        onPendingSectionDiscard={NOOP}
        onSectionCopyToClipboard={NOOP}
        onSectionInputChange={newData => handleSectionInputChange(sectionComparisonKey, target, newData)}
      />
    );
  };

  const renderSectionMissingInfo = () => {
    return (
      <div className="grid h-full items-center justify-items-center text-(length:--oma-font-size-sm) italic">
        {t('nonExistentSection')}
      </div>
    );
  };

  const renderSectionMovementInfo = sectionComparison => {
    const handleFollowSectionMovementClick = event => {
      event.preventDefault();
      const targetElement = window.document.getElementById(sectionComparison.targetKey);
      targetElement?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };
    return (
      <div
        id={sectionComparison.key}
        className="text-center text-(length:--oma-font-size-sm) italic"
        key={sectionComparison.key}
      >
        <Trans
          t={t}
          i18nKey="sectionMovementInfo"
          values={{ placement: sectionComparison.changeType }}
          components={[<a key="link" onClick={handleFollowSectionMovementClick} />]}
        />
      </div>
    );
  };

  const renderSectionMovementBackInfo = sectionComparison => {
    if (sectionComparison.changeType === SECTION_CHANGE_TYPE.movedHere) {
      const handleFollowSectionMovementBackClick = event => {
        event.preventDefault();
        const targetElement = window.document.getElementById(sectionComparison.targetKey);
        targetElement?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      };
      return (
        <div className="pt-[calc(var(--oma-content-padding)/2)] text-center text-(length:--oma-font-size-sm) italic">
          <Trans
            t={t}
            i18nKey="sectionMovementInfoBack"
            components={[<a key="link" onClick={handleFollowSectionMovementBackClick} />]}
          />
        </div>
      );
    }

    return null;
  };

  const renderMetadataComparison = metadataComparison => {
    const panelContent = (
      <div className="p-content">
        <DiffView diff={metadataComparison.diff} />
      </div>
    );

    return renderPanel({ id: 'metadata', info: `${t('metadata')}`, actions: [], content: panelContent });
  };

  const renderSectionComparison = sectionComparison => {
    if (
      sectionComparison.changeType === SECTION_CHANGE_TYPE.movedDown
      || sectionComparison.changeType === SECTION_CHANGE_TYPE.movedUp
    ) {
      return renderSectionMovementInfo(sectionComparison);
    }

    const displayMode = displayModesByMappedRevisionKey[sectionComparison.key];
    const panelInfo =
      sectionComparison.plugin?.info.getDisplayName(t) || `${t('common:unknown')} (${sectionComparison.sectionType})`;
    const panelActions = [
      {
        key: 'textDisplay',
        tooltip: t('tooltipTextDisplay'),
        icon: <AlignLeftIcon aria-label="align-left" />,
        isVisible: displayMode === DISPLAY_MODE.preview,
        handleAction: () => handleSectionDisplayModeChange(sectionComparison.key, DISPLAY_MODE.text)
      },
      {
        key: 'previewDisplay',
        tooltip: t('tooltipPreviewDisplay'),
        icon: <PreviewIcon />,
        isVisible: displayMode === DISPLAY_MODE.text,
        handleAction: () => handleSectionDisplayModeChange(sectionComparison.key, DISPLAY_MODE.preview)
      }
    ].filter(action => action.isVisible);

    const isAddOrRemove =
      sectionComparison.changeType === SECTION_CHANGE_TYPE.added
      || sectionComparison.changeType === SECTION_CHANGE_TYPE.removed;

    const comparisonClasses = classNames({
      'p-content': displayMode === DISPLAY_MODE.text,
      'grid grid-flow-col grid-cols-[1fr_1fr]': displayMode === DISPLAY_MODE.preview || isAddOrRemove
    });

    const panelContent = (
      <Fragment>
        {renderSectionMovementBackInfo(sectionComparison)}
        <div className={comparisonClasses}>
          {displayMode === DISPLAY_MODE.text && (
            <Fragment>
              {sectionComparison.changeType === SECTION_CHANGE_TYPE.added && renderSectionMissingInfo()}
              <DiffView diff={sectionComparison.diff} />
              {sectionComparison.changeType === SECTION_CHANGE_TYPE.removed && renderSectionMissingInfo()}
            </Fragment>
          )}
          {displayMode === DISPLAY_MODE.preview && (
            <Fragment>
              {sectionComparison.changeType === SECTION_CHANGE_TYPE.added && renderSectionMissingInfo()}
              {sectionComparison.changeType !== SECTION_CHANGE_TYPE.added
                && renderSectionPreview(sectionComparison.oldSection, sectionComparison.key, TARGET.old)}
              {sectionComparison.changeType !== SECTION_CHANGE_TYPE.removed
                && renderSectionPreview(sectionComparison.newSection, sectionComparison.key, TARGET.new)}
              {sectionComparison.changeType === SECTION_CHANGE_TYPE.removed && renderSectionMissingInfo()}
            </Fragment>
          )}
        </div>
      </Fragment>
    );

    return renderPanel({ id: sectionComparison.key, info: panelInfo, actions: panelActions, content: panelContent });
  };

  return (
    <PageTemplate>
      <div className="ComparisonPage">
        <h1 className={pageTitleClassName}>{t('pageNames:comparison')}</h1>
        <div className="ComparisonPage-versionSelectors mx-0 mt-[60px] mb-[40px] grid grid-flow-col gap-5">
          <Select value={oldRevisionId} onChange={setOldRevisionId} optionLabelProp="title">
            {versionedRevisions.map(revision => (
              <Option key={revision._id} value={revision._id} title={revision.versionText}>
                {renderSelectOption(revision)}
              </Option>
            ))}
          </Select>
          <Select value={newRevisionId} onChange={setNewRevisionId} optionLabelProp="title">
            {versionedRevisions.map(revision => (
              <Option key={revision._id} value={revision._id} title={revision.versionText}>
                {renderSelectOption(revision)}
              </Option>
            ))}
          </Select>
        </div>
        {!!comparison && (
          <div className="grid grid-flow-row grid-cols-[1fr] gap-5">
            {renderMetadataComparison(comparison.metadata)}
            {comparison.sections.map(renderSectionComparison)}
          </div>
        )}
      </div>
    </PageTemplate>
  );
}

Comparison.propTypes = {
  initialState: PropTypes.shape({
    revisions: PropTypes.arrayOf(documentRevisionShape).isRequired
  }).isRequired
};

Comparison.clientPreloader = ComparisonPreloader;

export default Comparison;
