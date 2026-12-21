import React from 'react';
import type { CSSProperties } from 'react';
import type { Icon as TablerIconComponent } from '@tabler/icons-react';
import {
  IconAlertCircle,
  IconAlertCircleFilled,
  IconAlertTriangle,
  IconAlignCenter,
  IconAlignLeft,
  IconAlignRight,
  IconArrowAutofitHeight,
  IconArrowAutofitWidth,
  IconArrowBackUp,
  IconArrowDown,
  IconArrowForwardUp,
  IconArrowLeft,
  IconArrowRight,
  IconArrowUp,
  IconArrowsDownUp,
  IconArrowsJoin2,
  IconArrowsLeftRight,
  IconArrowsMaximize,
  IconArrowsSplit2,
  IconBallpen,
  IconBan,
  IconBell,
  IconBrandSpeedtest,
  IconBrandYoutube,
  IconBrush,
  IconBucketDroplet,
  IconBuildingBank,
  IconCalendar,
  IconCaretLeftFilled,
  IconCaretRightFilled,
  IconCategory2,
  IconCheck,
  IconChevronDown,
  IconChevronLeft,
  IconChevronLeftPipe,
  IconChevronRight,
  IconChevronsLeft,
  IconChevronsRight,
  IconChevronUp,
  IconCircle,
  IconCircleCheck,
  IconCircleCheckFilled,
  IconCopy,
  IconCircleDashed,
  IconCircleFilled,
  IconCircleSquare,
  IconCircleX,
  IconCircleXFilled,
  IconClick,
  IconClipboardText,
  IconCloud,
  IconCloudUpload,
  IconCode,
  IconColumnInsertLeft,
  IconColumnInsertRight,
  IconColumnRemove,
  IconDeviceFloppy,
  IconDownload,
  IconEraser,
  IconExternalLink,
  IconEye,
  IconEyeOff,
  IconFile,
  IconFileSearch,
  IconGripVertical,
  IconHeart,
  IconHelpCircle,
  IconHome,
  IconInbox,
  IconInfoCircle,
  IconInfoCircleFilled,
  IconKey,
  IconLayoutAlignBottom,
  IconLayoutAlignMiddle,
  IconLayoutAlignTop,
  IconLink,
  IconList,
  IconLoader2,
  IconMail,
  IconMaximize,
  IconMessageDots,
  IconMinimize,
  IconMinus,
  IconMoodSmile,
  IconPencil,
  IconPlayerPlay,
  IconPlayerPlayFilled,
  IconPlayerTrackNextFilled,
  IconPlayerTrackPrevFilled,
  IconPlus,
  IconQuestionMark,
  IconRefresh,
  IconRepeat,
  IconRepeatOff,
  IconReportSearch,
  IconRestore,
  IconRotate,
  IconRotateClockwise,
  IconRowInsertBottom,
  IconRowInsertTop,
  IconRowRemove,
  IconRuler3,
  IconSearch,
  IconSend,
  IconSendOff,
  IconSettings,
  IconShieldCheck,
  IconSourceCode,
  IconSquare,
  IconSquareFilled,
  IconStarFilled,
  IconTable,
  IconTableDown,
  IconTableImport,
  IconTag,
  IconTextCaption,
  IconTextResize,
  IconTool,
  IconTrash,
  IconTriangle,
  IconTypography,
  IconUpload,
  IconUser,
  IconUserEdit,
  IconUsersGroup,
  IconWorld,
  IconWorldUpload,
  IconX,
  IconZoomIn,
  IconZoomOut,
  IconZoomScan
} from '@tabler/icons-react';
import { Icon } from './icon.tsx';
import type { IconProps } from './icon.tsx';
import LineIconComponent from './svgs/line-icon-component.jsx';

export type AppIconProps = Omit<IconProps, 'component'>;

type TablerIconOptions = {
  // Default 1em
  size?: string;
  // Default 2
  stroke?: number;
  // Fills an outline icon with the text color
  filled?: boolean;
};

type CombinedTablerIconOptions = {
  filled?: boolean;
  scaleOuter?: number;
  scaleInner?: number;
};

function createIconFromSvgComponent(SvgComponent: React.ComponentType) {
  function SvgIcon(props: AppIconProps) {
    return <Icon component={SvgComponent} {...props} />;
  }
  return SvgIcon;
}

// Tabler's default stroke; close to the weight of Ant Design's outlined icons, which these replaced
const DEFAULT_STROKE = 2;

// The SVG is hidden from assistive technology, as antd's was: the icon's span is the image.
function createIconFromTablerIconComponent(
  TablerIcon: TablerIconComponent,
  { size = '1em', stroke = DEFAULT_STROKE, filled = false }: TablerIconOptions = {}
) {
  function TablerSvg() {
    return <TablerIcon size={size} stroke={stroke} aria-hidden {...(filled ? { fill: 'currentColor' } : {})} />;
  }
  return createIconFromSvgComponent(TablerSvg);
}

function createIconFromTablerIconComponents(
  TablerIconOuter: TablerIconComponent,
  TablerIconInner: TablerIconComponent,
  { filled = false, scaleOuter = 1, scaleInner = 1 }: CombinedTablerIconOptions = {}
) {
  const fill = filled ? { fill: 'currentColor' } : {};
  const layer = (scale: number): CSSProperties => ({ gridRow: 1, gridColumn: 1, transform: `scale(${scale})` });
  function TablerSvg() {
    return (
      <div style={{ display: 'grid' }} aria-hidden>
        <TablerIconOuter size="1em" stroke={DEFAULT_STROKE} style={layer(scaleOuter)} {...fill} />
        <TablerIconInner size="1em" stroke={DEFAULT_STROKE} style={layer(scaleInner)} {...fill} />
      </div>
    );
  }
  return createIconFromSvgComponent(TablerSvg);
}

export const TagIcon = createIconFromTablerIconComponent(IconTag);
export const ToolIcon = createIconFromTablerIconComponent(IconTool);
export const LineIcon = createIconFromSvgComponent(LineIconComponent);
export const ClickIcon = createIconFromTablerIconComponent(IconClick);
export const SpinIcon = createIconFromTablerIconComponent(IconLoader2);
export const SelectIcon = createIconFromTablerIconComponent(IconClick);
export const CircleIcon = createIconFromTablerIconComponent(IconCircle);
export const EraserIcon = createIconFromTablerIconComponent(IconEraser);
export const RepeatIcon = createIconFromTablerIconComponent(IconRepeat);
export const SquareIcon = createIconFromTablerIconComponent(IconSquare);
export const FavoriteIcon = createIconFromTablerIconComponent(IconHeart);
export const InfoIcon = createIconFromTablerIconComponent(IconInfoCircle);
export const InfoCircleFilledIcon = createIconFromTablerIconComponent(IconInfoCircleFilled);
export const StarIcon = createIconFromTablerIconComponent(IconStarFilled);
export const TextIcon = createIconFromTablerIconComponent(IconTypography);
export const RestoreIcon = createIconFromTablerIconComponent(IconRestore);
export const ContactUserIcon = createIconFromTablerIconComponent(IconSend);
export const ArrowIcon = createIconFromTablerIconComponent(IconArrowRight);
export const CalendarIcon = createIconFromTablerIconComponent(IconCalendar);
export const FileIcon = createIconFromTablerIconComponent(IconFile);
export const FreeDrawIcon = createIconFromTablerIconComponent(IconBallpen);
export const RectangleIcon = createIconFromTablerIconComponent(IconSquare);
export const DownloadIcon = createIconFromTablerIconComponent(IconDownload);
export const ResetIcon = createIconFromTablerIconComponent(IconArrowBackUp);
export const StopIcon = createIconFromTablerIconComponent(IconSquareFilled);
export const StrokeColorIcon = createIconFromTablerIconComponent(IconBrush);
export const TriangleIcon = createIconFromTablerIconComponent(IconTriangle);
export const SettingsIcon = createIconFromTablerIconComponent(IconSettings);
export const InputsIcon = createIconFromTablerIconComponent(IconTextCaption);
export const ShapeIcon = createIconFromTablerIconComponent(IconCircleSquare);
export const CategoryIcon = createIconFromTablerIconComponent(IconCategory2);
export const StrokeWidthIcon = createIconFromTablerIconComponent(IconRuler3);
export const FontSizeIcon = createIconFromTablerIconComponent(IconTextResize);
export const RepeatOffIcon = createIconFromTablerIconComponent(IconRepeatOff);
export const SourceCodeIcon = createIconFromTablerIconComponent(IconSourceCode);
export const TableExportIcon = createIconFromTablerIconComponent(IconTableDown);
export const StatisticsIcon = createIconFromTablerIconComponent(IconReportSearch);
export const ExitFullscreenIcon = createIconFromTablerIconComponent(IconMinimize);
export const FillColorIcon = createIconFromTablerIconComponent(IconBucketDroplet);
export const ChevronLeftIcon = createIconFromTablerIconComponent(IconChevronLeft);
export const TableImportIcon = createIconFromTablerIconComponent(IconTableImport);
export const EnterFullscreenIcon = createIconFromTablerIconComponent(IconMaximize);
export const ArrowsDownUpIcon = createIconFromTablerIconComponent(IconArrowsDownUp);
export const ChevronRightIcon = createIconFromTablerIconComponent(IconChevronRight);
export const ChevronsLeftIcon = createIconFromTablerIconComponent(IconChevronsLeft);
export const ChevronsRightIcon = createIconFromTablerIconComponent(IconChevronsRight);
export const MediaLibraryIcon = createIconFromTablerIconComponent(IconBuildingBank);
export const ExternalLinkIcon = createIconFromTablerIconComponent(IconExternalLink);
export const CircleFilledIcon = createIconFromTablerIconComponent(IconCircleFilled);
export const ContentManagementIcon = createIconFromTablerIconComponent(IconZoomScan);
export const UserContributionsIcon = createIconFromTablerIconComponent(IconUserEdit);
export const PlaybackRateIcon = createIconFromTablerIconComponent(IconBrandSpeedtest);
export const ContactUserNotAllowedIcon = createIconFromTablerIconComponent(IconSendOff);
export const ChevronLeftPipeIcon = createIconFromTablerIconComponent(IconChevronLeftPipe);
export const FavoriteIconFilled = createIconFromTablerIconComponent(IconHeart, { filled: true });
export const PublishDocumentIcon = createIconFromTablerIconComponent(IconWorldUpload, { size: '1.1em', stroke: 1 });
// The play button over a video: a circle (styled by the player) with a filled triangle
export const PlayCircleIcon = createIconFromTablerIconComponents(IconCircle, IconPlayerPlayFilled, {
  scaleOuter: 1.33,
  scaleInner: 0.55
});
export const LoadMusicIcon = createIconFromTablerIconComponents(IconCircleDashed, IconPlayerPlay, {
  scaleOuter: 1.5,
  scaleInner: 0.7
});

// In place of Ant Design's icons (Phase 5, D-053). Where one gave a control its accessible name, the control passes
// antd's name for it as `aria-label` (for example "plus").
export const AlertCircleFilledIcon = createIconFromTablerIconComponent(IconAlertCircleFilled);
export const AlertCircleIcon = createIconFromTablerIconComponent(IconAlertCircle);
export const AlertTriangleIcon = createIconFromTablerIconComponent(IconAlertTriangle);
export const AlignCenterIcon = createIconFromTablerIconComponent(IconAlignCenter);
export const AlignLeftIcon = createIconFromTablerIconComponent(IconAlignLeft);
export const AlignRightIcon = createIconFromTablerIconComponent(IconAlignRight);
export const ArrowAutofitHeightIcon = createIconFromTablerIconComponent(IconArrowAutofitHeight);
export const ArrowAutofitWidthIcon = createIconFromTablerIconComponent(IconArrowAutofitWidth);
export const ArrowDownIcon = createIconFromTablerIconComponent(IconArrowDown);
export const ArrowLeftIcon = createIconFromTablerIconComponent(IconArrowLeft);
export const ArrowRightIcon = createIconFromTablerIconComponent(IconArrowRight);
export const ArrowsJoinIcon = createIconFromTablerIconComponent(IconArrowsJoin2);
export const ArrowsLeftRightIcon = createIconFromTablerIconComponent(IconArrowsLeftRight);
export const ArrowsMaximizeIcon = createIconFromTablerIconComponent(IconArrowsMaximize);
export const ArrowsSplitIcon = createIconFromTablerIconComponent(IconArrowsSplit2);
export const ArrowUpIcon = createIconFromTablerIconComponent(IconArrowUp);
export const BanIcon = createIconFromTablerIconComponent(IconBan);
export const BellIcon = createIconFromTablerIconComponent(IconBell);
export const BrandYoutubeIcon = createIconFromTablerIconComponent(IconBrandYoutube);
export const CaretLeftIcon = createIconFromTablerIconComponent(IconCaretLeftFilled);
export const CaretRightIcon = createIconFromTablerIconComponent(IconCaretRightFilled);
export const CheckMarkIcon = createIconFromTablerIconComponent(IconCheck);
export const ChevronDownIcon = createIconFromTablerIconComponent(IconChevronDown);
export const ChevronUpIcon = createIconFromTablerIconComponent(IconChevronUp);
export const CircleCheckIcon = createIconFromTablerIconComponent(IconCircleCheck);
export const CircleCheckFilledIcon = createIconFromTablerIconComponent(IconCircleCheckFilled);
export const CopyIcon = createIconFromTablerIconComponent(IconCopy);
export const CircleXFilledIcon = createIconFromTablerIconComponent(IconCircleXFilled);
export const CircleXIcon = createIconFromTablerIconComponent(IconCircleX);
export const ClipboardTextIcon = createIconFromTablerIconComponent(IconClipboardText);
export const CloudIcon = createIconFromTablerIconComponent(IconCloud);
export const CloudUploadIcon = createIconFromTablerIconComponent(IconCloudUpload);
export const CodeIcon = createIconFromTablerIconComponent(IconCode);
export const ColumnInsertLeftIcon = createIconFromTablerIconComponent(IconColumnInsertLeft);
export const ColumnInsertRightIcon = createIconFromTablerIconComponent(IconColumnInsertRight);
export const ColumnRemoveIcon = createIconFromTablerIconComponent(IconColumnRemove);
export const DeviceFloppyIcon = createIconFromTablerIconComponent(IconDeviceFloppy);
export const EyeIcon = createIconFromTablerIconComponent(IconEye);
export const EyeOffIcon = createIconFromTablerIconComponent(IconEyeOff);
export const FileSearchIcon = createIconFromTablerIconComponent(IconFileSearch);
export const GripVerticalIcon = createIconFromTablerIconComponent(IconGripVertical);
export const HelpCircleIcon = createIconFromTablerIconComponent(IconHelpCircle);
export const HouseIcon = createIconFromTablerIconComponent(IconHome);
export const InboxIcon = createIconFromTablerIconComponent(IconInbox);
export const KeyIcon = createIconFromTablerIconComponent(IconKey);
export const LayoutAlignBottomIcon = createIconFromTablerIconComponent(IconLayoutAlignBottom);
export const LayoutAlignMiddleIcon = createIconFromTablerIconComponent(IconLayoutAlignMiddle);
export const LayoutAlignTopIcon = createIconFromTablerIconComponent(IconLayoutAlignTop);
export const LinkIcon = createIconFromTablerIconComponent(IconLink);
export const ListIcon = createIconFromTablerIconComponent(IconList);
export const MailIcon = createIconFromTablerIconComponent(IconMail);
export const MessageDotsIcon = createIconFromTablerIconComponent(IconMessageDots);
export const MinusIcon = createIconFromTablerIconComponent(IconMinus);
export const MoodSmileIcon = createIconFromTablerIconComponent(IconMoodSmile);
export const PencilIcon = createIconFromTablerIconComponent(IconPencil);
export const PlayerTrackNextIcon = createIconFromTablerIconComponent(IconPlayerTrackNextFilled);
export const PlayerTrackPrevIcon = createIconFromTablerIconComponent(IconPlayerTrackPrevFilled);
export const PlusIcon = createIconFromTablerIconComponent(IconPlus);
export const QuestionMarkIcon = createIconFromTablerIconComponent(IconQuestionMark);
export const RedoIcon = createIconFromTablerIconComponent(IconArrowForwardUp);
export const RefreshIcon = createIconFromTablerIconComponent(IconRefresh);
export const RotateLeftIcon = createIconFromTablerIconComponent(IconRotate);
export const RotateRightIcon = createIconFromTablerIconComponent(IconRotateClockwise);
export const RowInsertBottomIcon = createIconFromTablerIconComponent(IconRowInsertBottom);
export const RowInsertTopIcon = createIconFromTablerIconComponent(IconRowInsertTop);
export const RowRemoveIcon = createIconFromTablerIconComponent(IconRowRemove);
export const SearchIcon = createIconFromTablerIconComponent(IconSearch);
export const ShieldCheckIcon = createIconFromTablerIconComponent(IconShieldCheck);
export const TableIcon = createIconFromTablerIconComponent(IconTable);
export const TrashIcon = createIconFromTablerIconComponent(IconTrash);
export const UndoIcon = createIconFromTablerIconComponent(IconArrowBackUp);
export const UploadTrayIcon = createIconFromTablerIconComponent(IconUpload);
export const UserIcon = createIconFromTablerIconComponent(IconUser);
export const UsersGroupIcon = createIconFromTablerIconComponent(IconUsersGroup);
export const WorldIcon = createIconFromTablerIconComponent(IconWorld);
export const XIcon = createIconFromTablerIconComponent(IconX);
export const ZoomInIcon = createIconFromTablerIconComponent(IconZoomIn);
export const ZoomOutIcon = createIconFromTablerIconComponent(IconZoomOut);
