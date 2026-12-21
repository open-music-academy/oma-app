import { cn } from 'cn';
import dayjs from 'dayjs';
import type { Matcher } from 'react-day-picker';
import { de } from 'react-day-picker/locale/de';
import { enUS } from 'react-day-picker/locale/en-US';
import React, { useRef, useState } from 'react';
import { Calendar } from './ui/calendar.tsx';
import { useDateFormat, useLocale } from './locale-context.jsx';
import { Popover, PopoverAnchor, PopoverContent } from './ui/popover.tsx';
import { ArrowIcon, CalendarIcon, CircleXFilledIcon } from './icons/icons.tsx';

export type DateRange = [Date | null, Date | null];

type DateRangeFieldProps = {
  value?: DateRange;
  // Receives the chosen days as they were picked (midnight local time); either end may be null
  onChange?: (value: DateRange) => void;
  // Days that cannot be picked, for example the future
  disabledDate?: (date: Date) => boolean;
  placeholder?: [string, string];
  allowClear?: boolean;
  disabled?: boolean;
  className?: string;
};

type Half = 'from' | 'until';

const FIRST_SELECTABLE_MONTH = new Date(2000, 0, 1);
const EMPTY_RANGE: DateRange = [null, null];
const NO_PLACEHOLDER: [string, string] = ['', ''];

/*
 * A date range in one field, in the look of antd's RangePicker, which it replaces (Phase 5, step 13): two halves,
 * "from" and "until", each opening a one-month calendar (shadcn/ui's Calendar on react-day-picker) below the field.
 * Either end may stay empty. After a "from" day is picked, the "until" calendar opens if that end is still empty.
 * Days after "until" cannot be the start, days before "from" cannot be the end. The dates are shown in the
 * application's date format; they are picked, not typed.
 */
export function DateRangeField({
  value = EMPTY_RANGE,
  onChange,
  disabledDate,
  placeholder = NO_PLACEHOLDER,
  allowClear = false,
  disabled = false,
  className
}: DateRangeFieldProps) {
  const { uiLanguage } = useLocale();
  const { dateFormat } = useDateFormat();
  const [activeHalf, setActiveHalf] = useState<Half | null>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const fromButtonRef = useRef<HTMLButtonElement>(null);
  const untilButtonRef = useRef<HTMLButtonElement>(null);

  const [from, until] = value;
  const hasValue = !!from || !!until;
  const isOpen = !disabled && activeHalf !== null;

  const focusHalf = (half: Half) => (half === 'from' ? fromButtonRef : untilButtonRef).current?.focus();

  const handleHalfClick = (half: Half) => {
    setActiveHalf(current => (current === half ? null : half));
  };

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setActiveHalf(null);
    }
  };

  const handleSelect = (date: Date | undefined) => {
    if (!activeHalf) {
      return;
    }
    const day = date ?? null;
    if (activeHalf === 'from') {
      onChange?.([day, until]);
      if (day && !until) {
        setActiveHalf('until');
        focusHalf('until');
        return;
      }
    } else {
      onChange?.([from, day]);
    }
    setActiveHalf(null);
  };

  // Clicks on and focus moves to the field's own halves switch or close the calendar there, not through Radix
  const keepOpenForFieldEvents = (event: { target: EventTarget | null; preventDefault: () => void }) => {
    if (event.target instanceof Node && fieldRef.current?.contains(event.target)) {
      event.preventDefault();
    }
  };

  const handleClear = (event: React.MouseEvent) => {
    event.stopPropagation();
    setActiveHalf(null);
    onChange?.([null, null]);
  };

  const disabledDays: Matcher[] = [];
  if (disabledDate) {
    disabledDays.push(disabledDate);
  }
  if (activeHalf === 'from' && until) {
    disabledDays.push({ after: until });
  }
  if (activeHalf === 'until' && from) {
    disabledDays.push({ before: from });
  }

  const selectedDay = (activeHalf === 'from' ? from : until) ?? undefined;
  const otherDay = (activeHalf === 'from' ? until : from) ?? undefined;
  const today = new Date();
  const lastSelectableMonth = new Date(today.getFullYear(), 11, 1);

  const renderHalf = (half: Half) => {
    const date = half === 'from' ? from : until;
    const halfPlaceholder = half === 'from' ? placeholder[0] : placeholder[1];
    const isActive = isOpen && activeHalf === half;
    return (
      <button
        ref={half === 'from' ? fromButtonRef : untilButtonRef}
        type="button"
        disabled={disabled}
        aria-label={halfPlaceholder || undefined}
        aria-haspopup="dialog"
        aria-expanded={isActive}
        data-active={isActive || undefined}
        className={cn(
          'relative flex h-full min-w-0 flex-1 cursor-pointer items-center truncate text-start outline-none disabled:cursor-not-allowed',
          'after:absolute after:inset-x-0 after:bottom-[-1px] after:h-0.5 after:bg-primary after:opacity-0 after:transition-opacity data-active:after:opacity-100'
        )}
        onClick={() => handleHalfClick(half)}
      >
        {date ? (
          dayjs(date).format(dateFormat)
        ) : (
          <span className={cn('truncate', disabled ? 'text-disabled' : 'text-placeholder')}>{halfPlaceholder}</span>
        )}
      </button>
    );
  };

  return (
    <Popover open={isOpen} onOpenChange={handleOpenChange}>
      <PopoverAnchor asChild>
        <div
          ref={fieldRef}
          data-slot="date-range-field"
          data-disabled={disabled || undefined}
          className={cn(
            'group/date-range relative inline-flex h-8 w-full min-w-0 items-center gap-2 rounded-md border border-input bg-background px-[11px] text-sm text-foreground transition-all',
            'not-data-disabled:hover:border-primary-hover has-[button[data-active]]:border-primary has-[button[data-active]]:ring-2 has-[button[data-active]]:ring-primary-outline has-focus-visible:border-primary has-focus-visible:ring-2 has-focus-visible:ring-primary-outline',
            'data-disabled:cursor-not-allowed data-disabled:text-disabled',
            className
          )}
        >
          {renderHalf('from')}
          {/* The color on a wrapper: an unlayered rule on the icon's .anticon class beats a Tailwind class on it */}
          <span className="flex shrink-0 items-center text-placeholder">
            <ArrowIcon />
          </span>
          {renderHalf('until')}
          <span className="relative flex shrink-0 items-center text-placeholder">
            <CalendarIcon className={cn(allowClear && hasValue && !disabled && 'group-hover/date-range:opacity-0')} />
            {!!allowClear && hasValue && !disabled && (
              <button
                type="button"
                tabIndex={-1}
                aria-label="close-circle"
                className="absolute inset-0 flex cursor-pointer items-center bg-background opacity-0 group-hover/date-range:opacity-100 hover:text-black/45"
                onClick={handleClear}
              >
                <CircleXFilledIcon />
              </button>
            )}
          </span>
        </div>
      </PopoverAnchor>
      <PopoverContent
        side="bottom"
        align="start"
        className="max-w-none p-1"
        onOpenAutoFocus={event => event.preventDefault()}
        onCloseAutoFocus={event => event.preventDefault()}
        onInteractOutside={keepOpenForFieldEvents}
      >
        {isOpen && (
          <Calendar
            mode="single"
            autoFocus
            captionLayout="dropdown"
            locale={uiLanguage === 'de' ? de : enUS}
            startMonth={FIRST_SELECTABLE_MONTH}
            endMonth={lastSelectableMonth}
            defaultMonth={selectedDay ?? otherDay}
            selected={selectedDay}
            disabled={disabledDays}
            modifiers={otherDay ? { otherEnd: otherDay } : undefined}
            modifiersClassNames={{ otherEnd: '[&>button]:bg-primary-background' }}
            onSelect={handleSelect}
          />
        )}
      </PopoverContent>
    </Popover>
  );
}
