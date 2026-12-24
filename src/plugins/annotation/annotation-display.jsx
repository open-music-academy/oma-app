import React from 'react';
import { BEHAVIOR, INTENT } from './constants.js';
import Markdown from '../../components/markdown.tsx';
import AlertIcon from '../../components/icons/general/alert-icon.jsx';
import { sectionDisplayProps } from '../../ui/default-prop-types.js';
import WarningIcon from '../../components/icons/general/warning-icon.jsx';
import InformationIcon from '../../components/icons/general/information-icon.jsx';
import Collapsible, { COLLAPSIBLE_COLOR } from '../../components/collapsible.tsx';
import ConfirmationIcon from '../../components/icons/general/confirmation-icon.jsx';

export default function AnnotationDisplay({ content }) {
  const { behavior, intent, width } = content;

  const getIcon = () => {
    switch (intent) {
      case INTENT.confirm:
        return <ConfirmationIcon />;
      case INTENT.inform:
        return <InformationIcon />;
      case INTENT.warn:
        return <WarningIcon />;
      case INTENT.discourage:
        return <AlertIcon />;
      case INTENT.neutral:
      default:
        return null;
    }
  };

  const getColor = () => {
    switch (intent) {
      case INTENT.confirm:
        return COLLAPSIBLE_COLOR.green;
      case INTENT.inform:
        return COLLAPSIBLE_COLOR.blue;
      case INTENT.warn:
        return COLLAPSIBLE_COLOR.orange;
      case INTENT.discourage:
        return COLLAPSIBLE_COLOR.red;
      case INTENT.neutral:
      default:
        return null;
    }
  };

  return (
    <Collapsible
      title={content.title ? <Markdown inline>{content.title}</Markdown> : null}
      icon={getIcon()}
      color={getColor()}
      colorContentBorder
      width={width}
      isCollapsible={behavior !== BEHAVIOR.static}
      isCollapsed={behavior === BEHAVIOR.expandable}
    >
      <Markdown>{content.text}</Markdown>
    </Collapsible>
  );
}

AnnotationDisplay.propTypes = {
  ...sectionDisplayProps
};
