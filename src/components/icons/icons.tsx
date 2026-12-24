import React from 'react';
import * as Tabler from '@tabler/icons-react';
import type { Icon as TablerIconComponent } from '@tabler/icons-react';
import type { CSSProperties } from 'react';
import { getIconSvgProps, Icon } from './icon.tsx';
import type { IconSvgProps } from './icon.tsx';
import LineIconComponent from './svgs/line-icon-component.jsx';

/*
 * The icons the application uses (Phase 5, D-053): Tabler's, under Tabler's names (Phase 5c, D-078), and a few of its
 * own. Add new ones here. A Tabler icon here is Tabler's component with the application's defaults: 1em in size,
 * Tabler's default stroke of 2 (close to the weight of Ant Design's outlined icons, which they replaced), and the
 * attributes of an icon (`getIconSvgProps`): hidden from assistive technology unless it has an `aria-label`.
 */

export type AppIconProps = Omit<IconSvgProps, 'stroke'> & {
  spin?: boolean;
  // Default 1em
  size?: string | number;
  // Default 2
  stroke?: number;
};

const DEFAULT_STROKE = 2;

function tablerIcon(TablerIcon: TablerIconComponent) {
  function AppIcon({ size = '1em', stroke = DEFAULT_STROKE, ...props }: AppIconProps) {
    return <TablerIcon size={size} stroke={stroke} {...getIconSvgProps(props)} />;
  }
  AppIcon.displayName = TablerIcon.displayName;
  return AppIcon;
}

// Two Tabler icons drawn over each other, each scaled
function combinedTablerIcon(
  Outer: TablerIconComponent,
  Inner: TablerIconComponent,
  scaleOuter: number,
  scaleInner: number
) {
  const layer = (scale: number): CSSProperties => ({ gridRow: 1, gridColumn: 1, transform: `scale(${scale})` });
  // `outerClassName` styles the outer icon (the players fill the circle of their play icon)
  function CombinedSvg({ className, outerClassName, ...props }: IconSvgProps & { outerClassName?: string }) {
    return (
      <span className={className} style={{ display: 'inline-grid' }} {...(props as object)}>
        <Outer size="1em" stroke={DEFAULT_STROKE} style={layer(scaleOuter)} className={outerClassName} />
        <Inner size="1em" stroke={DEFAULT_STROKE} style={layer(scaleInner)} />
      </span>
    );
  }
  return function CombinedIcon(props: Omit<IconSvgProps, 'stroke'> & { spin?: boolean; outerClassName?: string }) {
    return <Icon component={CombinedSvg as never} {...props} />;
  };
}

export const IconAlertCircle = tablerIcon(Tabler.IconAlertCircle);
export const IconAlertCircleFilled = tablerIcon(Tabler.IconAlertCircleFilled);
export const IconAlertTriangle = tablerIcon(Tabler.IconAlertTriangle);
export const IconAlignCenter = tablerIcon(Tabler.IconAlignCenter);
export const IconAlignLeft = tablerIcon(Tabler.IconAlignLeft);
export const IconAlignRight = tablerIcon(Tabler.IconAlignRight);
export const IconArrowAutofitHeight = tablerIcon(Tabler.IconArrowAutofitHeight);
export const IconArrowAutofitWidth = tablerIcon(Tabler.IconArrowAutofitWidth);
export const IconArrowBackUp = tablerIcon(Tabler.IconArrowBackUp);
export const IconArrowDown = tablerIcon(Tabler.IconArrowDown);
export const IconArrowForwardUp = tablerIcon(Tabler.IconArrowForwardUp);
export const IconArrowLeft = tablerIcon(Tabler.IconArrowLeft);
export const IconArrowRight = tablerIcon(Tabler.IconArrowRight);
export const IconArrowUp = tablerIcon(Tabler.IconArrowUp);
export const IconArrowsDownUp = tablerIcon(Tabler.IconArrowsDownUp);
export const IconArrowsJoin2 = tablerIcon(Tabler.IconArrowsJoin2);
export const IconArrowsLeftRight = tablerIcon(Tabler.IconArrowsLeftRight);
export const IconArrowsMaximize = tablerIcon(Tabler.IconArrowsMaximize);
export const IconArrowsSplit2 = tablerIcon(Tabler.IconArrowsSplit2);
export const IconBallpen = tablerIcon(Tabler.IconBallpen);
export const IconBan = tablerIcon(Tabler.IconBan);
export const IconBell = tablerIcon(Tabler.IconBell);
export const IconBrandSpeedtest = tablerIcon(Tabler.IconBrandSpeedtest);
export const IconBrandYoutube = tablerIcon(Tabler.IconBrandYoutube);
export const IconBrush = tablerIcon(Tabler.IconBrush);
export const IconBucketDroplet = tablerIcon(Tabler.IconBucketDroplet);
export const IconBuildingBank = tablerIcon(Tabler.IconBuildingBank);
export const IconCalendar = tablerIcon(Tabler.IconCalendar);
export const IconCaretLeftFilled = tablerIcon(Tabler.IconCaretLeftFilled);
export const IconCaretRightFilled = tablerIcon(Tabler.IconCaretRightFilled);
export const IconCategory2 = tablerIcon(Tabler.IconCategory2);
export const IconCheck = tablerIcon(Tabler.IconCheck);
export const IconChevronDown = tablerIcon(Tabler.IconChevronDown);
export const IconChevronLeft = tablerIcon(Tabler.IconChevronLeft);
export const IconChevronLeftPipe = tablerIcon(Tabler.IconChevronLeftPipe);
export const IconChevronRight = tablerIcon(Tabler.IconChevronRight);
export const IconChevronUp = tablerIcon(Tabler.IconChevronUp);
export const IconChevronsLeft = tablerIcon(Tabler.IconChevronsLeft);
export const IconChevronsRight = tablerIcon(Tabler.IconChevronsRight);
export const IconCircle = tablerIcon(Tabler.IconCircle);
export const IconCircleCheck = tablerIcon(Tabler.IconCircleCheck);
export const IconCircleCheckFilled = tablerIcon(Tabler.IconCircleCheckFilled);
export const IconCircleFilled = tablerIcon(Tabler.IconCircleFilled);
export const IconCircleSquare = tablerIcon(Tabler.IconCircleSquare);
export const IconCircleX = tablerIcon(Tabler.IconCircleX);
export const IconCircleXFilled = tablerIcon(Tabler.IconCircleXFilled);
export const IconClick = tablerIcon(Tabler.IconClick);
export const IconClipboardText = tablerIcon(Tabler.IconClipboardText);
export const IconCloud = tablerIcon(Tabler.IconCloud);
export const IconCloudUpload = tablerIcon(Tabler.IconCloudUpload);
export const IconCode = tablerIcon(Tabler.IconCode);
export const IconColumnInsertLeft = tablerIcon(Tabler.IconColumnInsertLeft);
export const IconColumnInsertRight = tablerIcon(Tabler.IconColumnInsertRight);
export const IconColumnRemove = tablerIcon(Tabler.IconColumnRemove);
export const IconCopy = tablerIcon(Tabler.IconCopy);
export const IconDeviceFloppy = tablerIcon(Tabler.IconDeviceFloppy);
export const IconDownload = tablerIcon(Tabler.IconDownload);
export const IconEraser = tablerIcon(Tabler.IconEraser);
export const IconExternalLink = tablerIcon(Tabler.IconExternalLink);
export const IconEye = tablerIcon(Tabler.IconEye);
export const IconEyeOff = tablerIcon(Tabler.IconEyeOff);
export const IconFile = tablerIcon(Tabler.IconFile);
export const IconFileSearch = tablerIcon(Tabler.IconFileSearch);
export const IconGripVertical = tablerIcon(Tabler.IconGripVertical);
export const IconHeart = tablerIcon(Tabler.IconHeart);
export const IconHeartFilled = tablerIcon(Tabler.IconHeartFilled);
export const IconHelpCircle = tablerIcon(Tabler.IconHelpCircle);
export const IconHome = tablerIcon(Tabler.IconHome);
export const IconInbox = tablerIcon(Tabler.IconInbox);
export const IconInfoCircle = tablerIcon(Tabler.IconInfoCircle);
export const IconInfoCircleFilled = tablerIcon(Tabler.IconInfoCircleFilled);
export const IconKey = tablerIcon(Tabler.IconKey);
export const IconLayoutAlignBottom = tablerIcon(Tabler.IconLayoutAlignBottom);
export const IconLayoutAlignMiddle = tablerIcon(Tabler.IconLayoutAlignMiddle);
export const IconLayoutAlignTop = tablerIcon(Tabler.IconLayoutAlignTop);
export const IconLink = tablerIcon(Tabler.IconLink);
export const IconList = tablerIcon(Tabler.IconList);
export const IconLoader2 = tablerIcon(Tabler.IconLoader2);
export const IconMail = tablerIcon(Tabler.IconMail);
export const IconMaximize = tablerIcon(Tabler.IconMaximize);
export const IconMessageDots = tablerIcon(Tabler.IconMessageDots);
export const IconMinimize = tablerIcon(Tabler.IconMinimize);
export const IconMinus = tablerIcon(Tabler.IconMinus);
export const IconMoodSmile = tablerIcon(Tabler.IconMoodSmile);
export const IconPencil = tablerIcon(Tabler.IconPencil);
export const IconPlayerTrackNextFilled = tablerIcon(Tabler.IconPlayerTrackNextFilled);
export const IconPlayerTrackPrevFilled = tablerIcon(Tabler.IconPlayerTrackPrevFilled);
export const IconPlus = tablerIcon(Tabler.IconPlus);
export const IconQuestionMark = tablerIcon(Tabler.IconQuestionMark);
export const IconRefresh = tablerIcon(Tabler.IconRefresh);
export const IconRepeat = tablerIcon(Tabler.IconRepeat);
export const IconRepeatOff = tablerIcon(Tabler.IconRepeatOff);
export const IconReportSearch = tablerIcon(Tabler.IconReportSearch);
export const IconRestore = tablerIcon(Tabler.IconRestore);
export const IconRotate = tablerIcon(Tabler.IconRotate);
export const IconRotateClockwise = tablerIcon(Tabler.IconRotateClockwise);
export const IconRowInsertBottom = tablerIcon(Tabler.IconRowInsertBottom);
export const IconRowInsertTop = tablerIcon(Tabler.IconRowInsertTop);
export const IconRowRemove = tablerIcon(Tabler.IconRowRemove);
export const IconRuler3 = tablerIcon(Tabler.IconRuler3);
export const IconSearch = tablerIcon(Tabler.IconSearch);
export const IconSend = tablerIcon(Tabler.IconSend);
export const IconSendOff = tablerIcon(Tabler.IconSendOff);
export const IconSettings = tablerIcon(Tabler.IconSettings);
export const IconShieldCheck = tablerIcon(Tabler.IconShieldCheck);
export const IconSourceCode = tablerIcon(Tabler.IconSourceCode);
export const IconSquare = tablerIcon(Tabler.IconSquare);
export const IconSquareFilled = tablerIcon(Tabler.IconSquareFilled);
export const IconStarFilled = tablerIcon(Tabler.IconStarFilled);
export const IconTable = tablerIcon(Tabler.IconTable);
export const IconTableDown = tablerIcon(Tabler.IconTableDown);
export const IconTableImport = tablerIcon(Tabler.IconTableImport);
export const IconTag = tablerIcon(Tabler.IconTag);
export const IconTextCaption = tablerIcon(Tabler.IconTextCaption);
export const IconTextResize = tablerIcon(Tabler.IconTextResize);
export const IconTool = tablerIcon(Tabler.IconTool);
export const IconTrash = tablerIcon(Tabler.IconTrash);
export const IconTriangle = tablerIcon(Tabler.IconTriangle);
export const IconTypography = tablerIcon(Tabler.IconTypography);
export const IconUpload = tablerIcon(Tabler.IconUpload);
export const IconUser = tablerIcon(Tabler.IconUser);
export const IconUserEdit = tablerIcon(Tabler.IconUserEdit);
export const IconUsersGroup = tablerIcon(Tabler.IconUsersGroup);
export const IconWorld = tablerIcon(Tabler.IconWorld);
export const IconWorldUpload = tablerIcon(Tabler.IconWorldUpload);
export const IconX = tablerIcon(Tabler.IconX);
export const IconZoomIn = tablerIcon(Tabler.IconZoomIn);
export const IconZoomOut = tablerIcon(Tabler.IconZoomOut);
export const IconZoomScan = tablerIcon(Tabler.IconZoomScan);

// The play button over a video: a circle (styled by the player) with a filled triangle
export const PlayCircleIcon = combinedTablerIcon(Tabler.IconCircle, Tabler.IconPlayerPlayFilled, 1.33, 0.55);
export const LoadMusicIcon = combinedTablerIcon(Tabler.IconCircleDashed, Tabler.IconPlayerPlay, 1.5, 0.7);

export function LineIcon(props: Omit<IconSvgProps, 'stroke'> & { spin?: boolean }) {
  return <Icon component={LineIconComponent} {...props} />;
}
