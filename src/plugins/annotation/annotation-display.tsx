import React from 'react';
import { BEHAVIOR, INTENT } from './constants.ts';
import Markdown from '../../components/markdown.tsx';
import AlertIcon from '../../components/icons/general/alert-icon.tsx';
import WarningIcon from '../../components/icons/general/warning-icon.tsx';
import InformationIcon from '../../components/icons/general/information-icon.tsx';
import Collapsible, { COLLAPSIBLE_COLOR } from '../../components/collapsible.tsx';
import ConfirmationIcon from '../../components/icons/general/confirmation-icon.tsx';
import type { SectionDisplayProps } from '../plugin-types.ts';
import type { AnnotationContent } from './annotation-info.tsx';

export default function AnnotationDisplay({ content }: SectionDisplayProps<AnnotationContent>) {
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
