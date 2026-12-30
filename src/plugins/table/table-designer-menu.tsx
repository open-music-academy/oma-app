import { Dropdown } from '../../components/dropdown.tsx';
import { useTranslation } from 'react-i18next';
import { useStableCallback } from '../../ui/hooks.ts';
import React, { useEffect, useRef, useState } from 'react';
import { CELL_TYPE, DESIGNER_CELL_ACTION, DESIGNER_CELL_TYPE } from './table-utils.ts';
import {
  IconRowInsertTop,
  IconRowInsertBottom,
  IconRowRemove,
  IconColumnInsertLeft,
  IconColumnInsertRight,
  IconColumnRemove,
  IconArrowsJoin2,
  IconArrowsSplit2,
  IconBucketDroplet,
  IconLayoutAlignTop,
  IconLayoutAlignMiddle,
  IconLayoutAlignBottom,
  IconAlignLeft,
  IconAlignCenter,
  IconAlignRight
} from '../../components/icons/icons.tsx';
import { noop } from '../../utils/noop.ts';
import type { ComponentType } from 'react';
import type { DropdownItem } from '../../components/dropdown.tsx';
import type { DesignerCell, DesignerCellAction } from './table-utils.ts';

const MENU_GROUP = {
  insert: 'insert',
  delete: 'delete',
  connect: 'connect',
  verticalAlignment: 'vertical-alignment',
  horizontalAlignment: 'horizontal-alignment'
} as const;

type MenuGroup = (typeof MENU_GROUP)[keyof typeof MENU_GROUP];

export const menuGroupInfos: Record<MenuGroup, { translationKey: string }> = {
  [MENU_GROUP.insert]: { translationKey: 'menuGroup_insert' },
  [MENU_GROUP.delete]: { translationKey: 'menuGroup_delete' },
  [MENU_GROUP.connect]: { translationKey: 'menuGroup_connect' },
  [MENU_GROUP.verticalAlignment]: { translationKey: 'menuGroup_verticalAlignment' },
  [MENU_GROUP.horizontalAlignment]: { translationKey: 'menuGroup_horizontalAlignment' }
};

export const menuItemInfos: Record<DesignerCellAction, { translationKey: string; icon: ComponentType }> = {
  [DESIGNER_CELL_ACTION.convertAllToHeaderCells]: {
    translationKey: 'cellAction_convertAllToHeaderCells',
    icon: IconBucketDroplet
  },
  [DESIGNER_CELL_ACTION.convertAllToBodyCells]: {
    translationKey: 'cellAction_convertAllToBodyCells',
    icon: IconBucketDroplet
  },
  [DESIGNER_CELL_ACTION.convertToHeaderRow]: {
    translationKey: 'cellAction_convertToHeaderRow',
    icon: IconBucketDroplet
  },
  [DESIGNER_CELL_ACTION.convertToBodyRow]: {
    translationKey: 'cellAction_convertToBodyRow',
    icon: IconBucketDroplet
  },
  [DESIGNER_CELL_ACTION.convertToHeaderColumn]: {
    translationKey: 'cellAction_convertToHeaderColumn',
    icon: IconBucketDroplet
  },
  [DESIGNER_CELL_ACTION.convertToBodyColumn]: {
    translationKey: 'cellAction_convertToBodyColumn',
    icon: IconBucketDroplet
  },
  [DESIGNER_CELL_ACTION.convertToHeaderCell]: {
    translationKey: 'cellAction_convertToHeaderCell',
    icon: IconBucketDroplet
  },
  [DESIGNER_CELL_ACTION.convertToBodyCell]: {
    translationKey: 'cellAction_convertToBodyCell',
    icon: IconBucketDroplet
  },
  [DESIGNER_CELL_ACTION.insertRowBefore]: {
    translationKey: 'cellAction_insertRowBefore',
    icon: IconRowInsertTop
  },
  [DESIGNER_CELL_ACTION.insertRowAfter]: {
    translationKey: 'cellAction_insertRowAfter',
    icon: IconRowInsertBottom
  },
  [DESIGNER_CELL_ACTION.deleteRow]: {
    translationKey: 'cellAction_deleteRow',
    icon: IconRowRemove
  },
  [DESIGNER_CELL_ACTION.insertColumnBefore]: {
    translationKey: 'cellAction_insertColumnBefore',
    icon: IconColumnInsertLeft
  },
  [DESIGNER_CELL_ACTION.insertColumnAfter]: {
    translationKey: 'cellAction_insertColumnAfter',
    icon: IconColumnInsertRight
  },
  [DESIGNER_CELL_ACTION.deleteColumn]: {
    translationKey: 'cellAction_deleteColumn',
    icon: IconColumnRemove
  },
  [DESIGNER_CELL_ACTION.connectToRowBefore]: {
    translationKey: 'cellAction_connectToRowBefore',
    icon: IconArrowsJoin2
  },
  [DESIGNER_CELL_ACTION.connectToRowAfter]: {
    translationKey: 'cellAction_connectToRowAfter',
    icon: IconArrowsJoin2
  },
  [DESIGNER_CELL_ACTION.connectToColumnBefore]: {
    translationKey: 'cellAction_connectToColumnBefore',
    icon: IconArrowsJoin2
  },
  [DESIGNER_CELL_ACTION.connectToColumnAfter]: {
    translationKey: 'cellAction_connectToColumnAfter',
    icon: IconArrowsJoin2
  },
  [DESIGNER_CELL_ACTION.disconnectAllCells]: {
    translationKey: 'cellAction_disconnectAllCells',
    icon: IconArrowsSplit2
  },
  [DESIGNER_CELL_ACTION.disconnectCell]: {
    translationKey: 'cellAction_disconnectCell',
    icon: IconArrowsSplit2
  },
  [DESIGNER_CELL_ACTION.setVerticalAlignmentToTop]: {
    translationKey: 'cellAction_setVerticalAlignmentToTop',
    icon: IconLayoutAlignTop
  },
  [DESIGNER_CELL_ACTION.setVerticalAlignmentToMiddle]: {
    translationKey: 'cellAction_setVerticalAlignmentToMiddle',
    icon: IconLayoutAlignMiddle
  },
  [DESIGNER_CELL_ACTION.setVerticalAlignmentToBottom]: {
    translationKey: 'cellAction_setVerticalAlignmentToBottom',
    icon: IconLayoutAlignBottom
  },
  [DESIGNER_CELL_ACTION.setHorizontalAlignmentToLeft]: {
    translationKey: 'cellAction_setHorizontalAlignmentToLeft',
    icon: IconAlignLeft
  },
  [DESIGNER_CELL_ACTION.setHorizontalAlignmentToCenter]: {
    translationKey: 'cellAction_setHorizontalAlignmentToCenter',
    icon: IconAlignCenter
  },
  [DESIGNER_CELL_ACTION.setHorizontalAlignmentToRight]: {
    translationKey: 'cellAction_setHorizontalAlignmentToRight',
    icon: IconAlignRight
  }
};

// The dot gets darker while the pointer is over the menu's area; the small one in a content cell also grows
const DOT_CLASS_NAMES = {
  normal: 'size-[10px]',
  zooming: 'size-[6px] group-[:hover]/menu:[transform:scale(1.5)]'
};

type TableDesignerMenuProps = {
  canDeleteColumn: boolean;
  canDeleteRow: boolean;
  cell: DesignerCell;
  dotType?: keyof typeof DOT_CLASS_NAMES;
  onCellAction?: (action: DesignerCellAction, cell: DesignerCell) => void;
  onIsActiveChange?: (isActive: boolean, cell: DesignerCell) => void;
};

function TableDesignerMenu({
  canDeleteColumn,
  canDeleteRow,
  cell,
  dotType = 'normal',
  onCellAction = noop,
  onIsActiveChange = noop
}: TableDesignerMenuProps) {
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

  const createMenuActionGroupItem = ({
    groupName,
    children,
    disabled = false
  }: {
    groupName: MenuGroup;
    children: DropdownItem[];
    disabled?: boolean;
  }) => {
    const menuGroupInfo = menuGroupInfos[groupName];
    return {
      key: groupName,
      label: t(menuGroupInfo.translationKey),
      children,
      disabled
    };
  };

  const createMenuActionItem = ({ action, disabled = false }: { action: DesignerCellAction; disabled?: boolean }) => {
    const menuItemInfo = menuItemInfos[action];
    const { icon: IconComponent } = menuItemInfo;
    return {
      key: action,
      label: t(menuItemInfo.translationKey),
      icon: <IconComponent />,
      disabled
    };
  };

  const createMenuSeparatorItem = (): DropdownItem => {
    return {
      type: 'divider'
    };
  };

  const handleDropdownOpenChange = (newValue: boolean) => {
    setIsCellActionInProgress(newValue);
  };

  const handleMenuItemClick = (key: string) => {
    setIsCellActionInProgress(false);
    onCellAction(key as DesignerCellAction, cell);
  };

  let items: DropdownItem[];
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
    <Dropdown onOpenChange={handleDropdownOpenChange} items={items} onSelect={handleMenuItemClick}>
      <a
        className="group/menu flex size-[14px] items-center justify-center bg-transparent"
        onMouseOver={() => setIsMouseOver(true)}
        onMouseLeave={() => setIsMouseOver(false)}
      >
        <span
          className={`block rounded-[50%] bg-[#F2C7B8] [transition:all_0.2s_ease-in-out] group-[:hover]/menu:bg-secondary-dark ${DOT_CLASS_NAMES[dotType]}`}
        />
      </a>
    </Dropdown>
  );
}

export default TableDesignerMenu;
