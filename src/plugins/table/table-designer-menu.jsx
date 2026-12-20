import { Dropdown } from 'antd';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import { useStableCallback } from '../../ui/hooks.js';
import React, { useEffect, useRef, useState } from 'react';
import { CELL_TYPE, DESIGNER_CELL_ACTION, DESIGNER_CELL_TYPE } from './table-utils.js';
import {
  RowInsertTopIcon,
  RowInsertBottomIcon,
  RowRemoveIcon,
  ColumnInsertLeftIcon,
  ColumnInsertRightIcon,
  ColumnRemoveIcon,
  ArrowsJoinIcon,
  ArrowsSplitIcon,
  FillColorIcon,
  LayoutAlignTopIcon,
  LayoutAlignMiddleIcon,
  LayoutAlignBottomIcon,
  AlignLeftIcon,
  AlignCenterIcon,
  AlignRightIcon
} from '../../components/icons/icons.tsx';
import { noop } from '../../utils/noop.ts';

const MENU_GROUP = {
  insert: 'insert',
  delete: 'delete',
  connect: 'connect',
  verticalAlignment: 'vertical-alignment',
  horizontalAlignment: 'horizontal-alignment'
};

export const menuGroupInfos = {
  [MENU_GROUP.insert]: { translationKey: 'menuGroup_insert', icon: null },
  [MENU_GROUP.delete]: { translationKey: 'menuGroup_delete', icon: null },
  [MENU_GROUP.connect]: { translationKey: 'menuGroup_connect', icon: null },
  [MENU_GROUP.verticalAlignment]: { translationKey: 'menuGroup_verticalAlignment', icon: null },
  [MENU_GROUP.horizontalAlignment]: { translationKey: 'menuGroup_horizontalAlignment', icon: null }
};

export const menuItemInfos = {
  [DESIGNER_CELL_ACTION.convertAllToHeaderCells]: {
    translationKey: 'cellAction_convertAllToHeaderCells',
    icon: FillColorIcon,
    iconLabel: 'bg-colors'
  },
  [DESIGNER_CELL_ACTION.convertAllToBodyCells]: {
    translationKey: 'cellAction_convertAllToBodyCells',
    icon: FillColorIcon,
    iconLabel: 'bg-colors'
  },
  [DESIGNER_CELL_ACTION.convertToHeaderRow]: {
    translationKey: 'cellAction_convertToHeaderRow',
    icon: FillColorIcon,
    iconLabel: 'bg-colors'
  },
  [DESIGNER_CELL_ACTION.convertToBodyRow]: {
    translationKey: 'cellAction_convertToBodyRow',
    icon: FillColorIcon,
    iconLabel: 'bg-colors'
  },
  [DESIGNER_CELL_ACTION.convertToHeaderColumn]: {
    translationKey: 'cellAction_convertToHeaderColumn',
    icon: FillColorIcon,
    iconLabel: 'bg-colors'
  },
  [DESIGNER_CELL_ACTION.convertToBodyColumn]: {
    translationKey: 'cellAction_convertToBodyColumn',
    icon: FillColorIcon,
    iconLabel: 'bg-colors'
  },
  [DESIGNER_CELL_ACTION.convertToHeaderCell]: {
    translationKey: 'cellAction_convertToHeaderCell',
    icon: FillColorIcon,
    iconLabel: 'bg-colors'
  },
  [DESIGNER_CELL_ACTION.convertToBodyCell]: {
    translationKey: 'cellAction_convertToBodyCell',
    icon: FillColorIcon,
    iconLabel: 'bg-colors'
  },
  [DESIGNER_CELL_ACTION.insertRowBefore]: {
    translationKey: 'cellAction_insertRowBefore',
    icon: RowInsertTopIcon,
    iconLabel: 'insert-row-above'
  },
  [DESIGNER_CELL_ACTION.insertRowAfter]: {
    translationKey: 'cellAction_insertRowAfter',
    icon: RowInsertBottomIcon,
    iconLabel: 'insert-row-below'
  },
  [DESIGNER_CELL_ACTION.deleteRow]: {
    translationKey: 'cellAction_deleteRow',
    icon: RowRemoveIcon,
    iconLabel: 'delete-row'
  },
  [DESIGNER_CELL_ACTION.insertColumnBefore]: {
    translationKey: 'cellAction_insertColumnBefore',
    icon: ColumnInsertLeftIcon,
    iconLabel: 'insert-row-left'
  },
  [DESIGNER_CELL_ACTION.insertColumnAfter]: {
    translationKey: 'cellAction_insertColumnAfter',
    icon: ColumnInsertRightIcon,
    iconLabel: 'insert-row-right'
  },
  [DESIGNER_CELL_ACTION.deleteColumn]: {
    translationKey: 'cellAction_deleteColumn',
    icon: ColumnRemoveIcon,
    iconLabel: 'delete-column'
  },
  [DESIGNER_CELL_ACTION.connectToRowBefore]: {
    translationKey: 'cellAction_connectToRowBefore',
    icon: ArrowsJoinIcon,
    iconLabel: 'merge-cells'
  },
  [DESIGNER_CELL_ACTION.connectToRowAfter]: {
    translationKey: 'cellAction_connectToRowAfter',
    icon: ArrowsJoinIcon,
    iconLabel: 'merge-cells'
  },
  [DESIGNER_CELL_ACTION.connectToColumnBefore]: {
    translationKey: 'cellAction_connectToColumnBefore',
    icon: ArrowsJoinIcon,
    iconLabel: 'merge-cells'
  },
  [DESIGNER_CELL_ACTION.connectToColumnAfter]: {
    translationKey: 'cellAction_connectToColumnAfter',
    icon: ArrowsJoinIcon,
    iconLabel: 'merge-cells'
  },
  [DESIGNER_CELL_ACTION.disconnectAllCells]: {
    translationKey: 'cellAction_disconnectAllCells',
    icon: ArrowsSplitIcon,
    iconLabel: 'split-cells'
  },
  [DESIGNER_CELL_ACTION.disconnectCell]: {
    translationKey: 'cellAction_disconnectCell',
    icon: ArrowsSplitIcon,
    iconLabel: 'split-cells'
  },
  [DESIGNER_CELL_ACTION.setVerticalAlignmentToTop]: {
    translationKey: 'cellAction_setVerticalAlignmentToTop',
    icon: LayoutAlignTopIcon,
    iconLabel: 'vertical-align-top'
  },
  [DESIGNER_CELL_ACTION.setVerticalAlignmentToMiddle]: {
    translationKey: 'cellAction_setVerticalAlignmentToMiddle',
    icon: LayoutAlignMiddleIcon,
    iconLabel: 'vertical-align-middle'
  },
  [DESIGNER_CELL_ACTION.setVerticalAlignmentToBottom]: {
    translationKey: 'cellAction_setVerticalAlignmentToBottom',
    icon: LayoutAlignBottomIcon,
    iconLabel: 'vertical-align-bottom'
  },
  [DESIGNER_CELL_ACTION.setHorizontalAlignmentToLeft]: {
    translationKey: 'cellAction_setHorizontalAlignmentToLeft',
    icon: AlignLeftIcon,
    iconLabel: 'align-left'
  },
  [DESIGNER_CELL_ACTION.setHorizontalAlignmentToCenter]: {
    translationKey: 'cellAction_setHorizontalAlignmentToCenter',
    icon: AlignCenterIcon,
    iconLabel: 'align-center'
  },
  [DESIGNER_CELL_ACTION.setHorizontalAlignmentToRight]: {
    translationKey: 'cellAction_setHorizontalAlignmentToRight',
    icon: AlignRightIcon,
    iconLabel: 'align-right'
  }
};

function TableDesignerMenu({
  canDeleteColumn,
  canDeleteRow,
  cell,
  dotType = 'normal',
  onCellAction = noop,
  onIsActiveChange = noop
}) {
  const isInitialMount = useRef(true);
  const { t } = useTranslation('table');
  const [isActive, setIsActive] = useState(false);
  const [isMouseOver, setIsMouseOver] = useState(false);
  const onIsActiveChangeStable = useStableCallback(onIsActiveChange);
  const [isCellActionInProgress, setIsCellActionInProgress] = useState(false);

  useEffect(() => {
    setIsActive(isMouseOver || isCellActionInProgress);
  }, [isMouseOver, isCellActionInProgress]);

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return noop;
    }

    onIsActiveChangeStable(isActive, cell);
    return isActive ? () => onIsActiveChangeStable(false, cell) : noop;
  }, [isActive, onIsActiveChangeStable, cell]);

  const createMenuActionGroupItem = ({ groupName, children, disabled = false }) => {
    const menuGroupInfo = menuGroupInfos[groupName];
    const { icon: IconComponent, iconLabel } = menuGroupInfo;

    return {
      key: groupName,
      label: t(menuGroupInfo.translationKey),
      icon: IconComponent ? <IconComponent aria-label={iconLabel} /> : null,
      children,
      disabled
    };
  };

  const createMenuActionItem = ({ action, disabled = false }) => {
    const menuItemInfo = menuItemInfos[action];
    const { icon: IconComponent, iconLabel } = menuItemInfo;
    return {
      key: action,
      label: t(menuItemInfo.translationKey),
      icon: <IconComponent aria-label={iconLabel} />,
      disabled
    };
  };

  const createMenuSeparatorItem = () => {
    return {
      type: 'divider'
    };
  };

  const handleDropdownOpenChange = newValue => {
    setIsCellActionInProgress(newValue);
  };

  const handleMenuItemClick = ({ key }) => {
    setIsCellActionInProgress(false);
    onCellAction(key, cell);
  };

  let items;
  switch (cell.designerCellType) {
    case DESIGNER_CELL_TYPE.tableHeader:
      items = [
        createMenuActionItem({ action: DESIGNER_CELL_ACTION.convertAllToHeaderCells }),
        createMenuActionItem({ action: DESIGNER_CELL_ACTION.convertAllToBodyCells }),
        createMenuSeparatorItem(),
        createMenuActionGroupItem({
          groupName: MENU_GROUP.verticalAlignment,
          children: [
            createMenuActionItem({ action: DESIGNER_CELL_ACTION.setVerticalAlignmentToTop }),
            createMenuActionItem({ action: DESIGNER_CELL_ACTION.setVerticalAlignmentToMiddle }),
            createMenuActionItem({ action: DESIGNER_CELL_ACTION.setVerticalAlignmentToBottom })
          ]
        }),
        createMenuActionGroupItem({
          groupName: MENU_GROUP.horizontalAlignment,
          children: [
            createMenuActionItem({ action: DESIGNER_CELL_ACTION.setHorizontalAlignmentToLeft }),
            createMenuActionItem({ action: DESIGNER_CELL_ACTION.setHorizontalAlignmentToCenter }),
            createMenuActionItem({ action: DESIGNER_CELL_ACTION.setHorizontalAlignmentToRight })
          ]
        }),
        createMenuSeparatorItem(),
        createMenuActionItem({ action: DESIGNER_CELL_ACTION.disconnectAllCells })
      ];
      break;
    case DESIGNER_CELL_TYPE.rowHeader:
      items = [
        createMenuActionItem({ action: DESIGNER_CELL_ACTION.convertToHeaderRow }),
        createMenuActionItem({ action: DESIGNER_CELL_ACTION.convertToBodyRow }),
        createMenuSeparatorItem(),
        createMenuActionGroupItem({
          groupName: MENU_GROUP.verticalAlignment,
          children: [
            createMenuActionItem({ action: DESIGNER_CELL_ACTION.setVerticalAlignmentToTop }),
            createMenuActionItem({ action: DESIGNER_CELL_ACTION.setVerticalAlignmentToMiddle }),
            createMenuActionItem({ action: DESIGNER_CELL_ACTION.setVerticalAlignmentToBottom })
          ]
        }),
        createMenuActionGroupItem({
          groupName: MENU_GROUP.horizontalAlignment,
          children: [
            createMenuActionItem({ action: DESIGNER_CELL_ACTION.setHorizontalAlignmentToLeft }),
            createMenuActionItem({ action: DESIGNER_CELL_ACTION.setHorizontalAlignmentToCenter }),
            createMenuActionItem({ action: DESIGNER_CELL_ACTION.setHorizontalAlignmentToRight })
          ]
        }),
        createMenuSeparatorItem(),
        createMenuActionItem({ action: DESIGNER_CELL_ACTION.insertRowBefore }),
        createMenuActionItem({ action: DESIGNER_CELL_ACTION.insertRowAfter }),
        createMenuActionItem({ action: DESIGNER_CELL_ACTION.deleteRow, disabled: !canDeleteRow })
      ];
      break;
    case DESIGNER_CELL_TYPE.columnHeader:
      items = [
        createMenuActionItem({ action: DESIGNER_CELL_ACTION.convertToHeaderColumn }),
        createMenuActionItem({ action: DESIGNER_CELL_ACTION.convertToBodyColumn }),
        createMenuSeparatorItem(),
        createMenuActionGroupItem({
          groupName: MENU_GROUP.verticalAlignment,
          children: [
            createMenuActionItem({ action: DESIGNER_CELL_ACTION.setVerticalAlignmentToTop }),
            createMenuActionItem({ action: DESIGNER_CELL_ACTION.setVerticalAlignmentToMiddle }),
            createMenuActionItem({ action: DESIGNER_CELL_ACTION.setVerticalAlignmentToBottom })
          ]
        }),
        createMenuActionGroupItem({
          groupName: MENU_GROUP.horizontalAlignment,
          children: [
            createMenuActionItem({ action: DESIGNER_CELL_ACTION.setHorizontalAlignmentToLeft }),
            createMenuActionItem({ action: DESIGNER_CELL_ACTION.setHorizontalAlignmentToCenter }),
            createMenuActionItem({ action: DESIGNER_CELL_ACTION.setHorizontalAlignmentToRight })
          ]
        }),
        createMenuSeparatorItem(),
        createMenuActionItem({ action: DESIGNER_CELL_ACTION.insertColumnBefore }),
        createMenuActionItem({ action: DESIGNER_CELL_ACTION.insertColumnAfter }),
        createMenuActionItem({ action: DESIGNER_CELL_ACTION.deleteColumn, disabled: !canDeleteColumn })
      ];
      break;
    case DESIGNER_CELL_TYPE.content:
      items = [
        createMenuActionItem({
          action:
            cell.cellType === CELL_TYPE.body
              ? DESIGNER_CELL_ACTION.convertToHeaderCell
              : DESIGNER_CELL_ACTION.convertToBodyCell
        }),
        createMenuSeparatorItem(),
        createMenuActionGroupItem({
          groupName: MENU_GROUP.verticalAlignment,
          children: [
            createMenuActionItem({ action: DESIGNER_CELL_ACTION.setVerticalAlignmentToTop }),
            createMenuActionItem({ action: DESIGNER_CELL_ACTION.setVerticalAlignmentToMiddle }),
            createMenuActionItem({ action: DESIGNER_CELL_ACTION.setVerticalAlignmentToBottom })
          ]
        }),
        createMenuActionGroupItem({
          groupName: MENU_GROUP.horizontalAlignment,
          children: [
            createMenuActionItem({ action: DESIGNER_CELL_ACTION.setHorizontalAlignmentToLeft }),
            createMenuActionItem({ action: DESIGNER_CELL_ACTION.setHorizontalAlignmentToCenter }),
            createMenuActionItem({ action: DESIGNER_CELL_ACTION.setHorizontalAlignmentToRight })
          ]
        }),
        createMenuSeparatorItem(),
        createMenuActionGroupItem({
          groupName: MENU_GROUP.insert,
          children: [
            createMenuActionItem({ action: DESIGNER_CELL_ACTION.insertRowBefore }),
            createMenuActionItem({ action: DESIGNER_CELL_ACTION.insertRowAfter }),
            createMenuActionItem({ action: DESIGNER_CELL_ACTION.insertColumnBefore }),
            createMenuActionItem({ action: DESIGNER_CELL_ACTION.insertColumnAfter })
          ]
        }),
        createMenuActionGroupItem({
          groupName: MENU_GROUP.delete,
          children: [
            createMenuActionItem({ action: DESIGNER_CELL_ACTION.deleteRow, disabled: !canDeleteRow }),
            createMenuActionItem({ action: DESIGNER_CELL_ACTION.deleteColumn, disabled: !canDeleteColumn })
          ]
        }),
        createMenuSeparatorItem(),
        createMenuActionGroupItem({
          groupName: MENU_GROUP.connect,
          children: [
            createMenuActionItem({ action: DESIGNER_CELL_ACTION.connectToRowBefore, disabled: cell.isFirstInColumn }),
            createMenuActionItem({ action: DESIGNER_CELL_ACTION.connectToRowAfter, disabled: cell.isLastInColumn }),
            createMenuActionItem({ action: DESIGNER_CELL_ACTION.connectToColumnBefore, disabled: cell.isFirstInRow }),
            createMenuActionItem({ action: DESIGNER_CELL_ACTION.connectToColumnAfter, disabled: cell.isLastInRow })
          ],
          disabled: cell.isFirstInColumn && cell.isLastInColumn && cell.isFirstInRow && cell.isLastInRow
        }),
        createMenuActionItem({ action: DESIGNER_CELL_ACTION.disconnectCell, disabled: !cell.isConnected })
      ];
      break;
    default:
      items = [];
      break;
  }

  return (
    <Dropdown
      trigger={['click']}
      arrow={{ pointAtCenter: true }}
      onOpenChange={handleDropdownOpenChange}
      menu={{ items, onClick: handleMenuItemClick }}
    >
      <a
        className="TableDesignerMenu"
        onMouseOver={() => setIsMouseOver(true)}
        onMouseLeave={() => setIsMouseOver(false)}
      >
        <span className={`TableDesignerMenu-dot TableDesignerMenu-dot--${dotType}`} />
      </a>
    </Dropdown>
  );
}

TableDesignerMenu.propTypes = {
  canDeleteColumn: PropTypes.bool.isRequired,
  canDeleteRow: PropTypes.bool.isRequired,
  cell: PropTypes.shape({
    designerCellType: PropTypes.oneOf(Object.values(DESIGNER_CELL_TYPE)).isRequired,
    cellType: PropTypes.oneOf(Object.values(CELL_TYPE)),
    isFirstInRow: PropTypes.bool,
    isLastInRow: PropTypes.bool,
    isFirstInColumn: PropTypes.bool,
    isLastInColumn: PropTypes.bool,
    isConnected: PropTypes.bool
  }).isRequired,
  dotType: PropTypes.oneOf(['normal', 'zooming']),
  onCellAction: PropTypes.func,
  onIsActiveChange: PropTypes.func
};

export default TableDesignerMenu;
