import React, { useState } from 'react';
import type { ReactNode } from 'react';
import { Input } from '../../input.tsx';
import { Button } from '../../ui/button.tsx';
import { Select } from '../../select.tsx';
import { Switch } from '../../switch.tsx';
import { InputNumber } from '../../input-number.tsx';

/*
 * The building blocks of a tab on the tests page (D-072): a sample shows one component in its common states side by
 * side (`SampleStates`, `SampleState`) and in a playground, in which its most important props are edited with the
 * application's own controls (`Playground`). The controls are declared with `text`, `number`, `boolean` and
 * `choice`; the render function receives their current values with matching types.
 */

type TextControl = { type: 'text'; defaultValue: string };
type NumberControl = { type: 'number'; defaultValue: number; min?: number; max?: number; step?: number };
type BooleanControl = { type: 'boolean'; defaultValue: boolean };
type ChoiceControl<T extends string = string> = { type: 'choice'; defaultValue: T; options: readonly T[] };

export type Control = TextControl | NumberControl | BooleanControl | ChoiceControl;

export const text = (defaultValue = ''): TextControl => ({ type: 'text', defaultValue });

export const number = (
  defaultValue: number,
  range: { min?: number; max?: number; step?: number } = {}
): NumberControl => ({
  type: 'number',
  defaultValue,
  ...range
});

export const boolean = (defaultValue = false): BooleanControl => ({ type: 'boolean', defaultValue });

export const choice = <const T extends string>(
  options: readonly T[],
  defaultValue: T = options[0]
): ChoiceControl<T> => ({
  type: 'choice',
  defaultValue,
  options
});

type ValueOf<C> =
  C extends ChoiceControl<infer T> ? T : C extends NumberControl ? number : C extends BooleanControl ? boolean : string;

export type ControlValues<C extends Record<string, Control>> = { [K in keyof C]: ValueOf<C[K]> };

type SampleProps = {
  title: string;
  // The component's file, relative to the repository root
  source: string;
  description?: ReactNode;
  children: ReactNode;
};

export function Sample({ title, source, description, children }: SampleProps) {
  return (
    <div className="TestsSample">
      <h2 className="mt-0 mb-1">{title}</h2>
      <p className="mb-6 text-foreground-secondary">
        <code>{source}</code>
        {description ? <> · {description}</> : null}
      </p>
      {children}
    </div>
  );
}

export function SampleSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-10">
      <h3 className="mb-3">{title}</h3>
      {children}
    </section>
  );
}

export function SampleStates({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4">{children}</div>;
}

export function SampleState({ label, children }: { label: string; children: ReactNode }) {
  return (
    <figure className="m-0 flex flex-col gap-2 rounded-lg border border-dashed border-border p-4">
      <figcaption className="text-xs text-foreground-secondary">{label}</figcaption>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </figure>
  );
}

type PlaygroundProps<C extends Record<string, Control>> = {
  controls: C;
  children: (values: ControlValues<C>) => ReactNode;
};

function defaultValuesOf<C extends Record<string, Control>>(controls: C) {
  return Object.fromEntries(
    Object.entries(controls).map(([name, control]) => [name, control.defaultValue])
  ) as ControlValues<C>;
}

function ControlInput({
  name,
  control,
  value,
  onChange
}: {
  name: string;
  control: Control;
  value: unknown;
  onChange: (value: unknown) => void;
}) {
  switch (control.type) {
    case 'boolean':
      return <Switch aria-label={name} checked={value as boolean} onChange={checked => onChange(checked)} />;
    case 'number':
      return (
        <InputNumber
          aria-label={name}
          value={value as number}
          min={control.min}
          max={control.max}
          step={control.step}
          onChange={newValue => onChange(newValue ?? control.defaultValue)}
        />
      );
    case 'choice':
      return (
        <Select
          aria-label={name}
          className="w-full"
          value={value as string}
          options={control.options.map(option => ({ value: option, label: option }))}
          onChange={newValue => onChange(newValue)}
        />
      );
    default:
      return <Input aria-label={name} value={value as string} onChange={event => onChange(event.target.value)} />;
  }
}

export function Playground<C extends Record<string, Control>>({ controls, children }: PlaygroundProps<C>) {
  const [values, setValues] = useState(() => defaultValuesOf(controls));
  // Reset also remounts the preview, so that state the component keeps itself (a closed alert) is reset too
  const [resetCount, setResetCount] = useState(0);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_280px] gap-6 phone:grid-cols-1">
      <div
        key={resetCount}
        className="flex min-h-32 flex-wrap items-center justify-center gap-3 rounded-lg border border-dashed border-border p-6"
      >
        {children(values)}
      </div>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] content-start items-center gap-x-3 gap-y-2">
        {Object.entries(controls).map(([name, control]) => (
          <React.Fragment key={name}>
            <code className="text-xs">{name}</code>
            <div>
              <ControlInput
                name={name}
                control={control}
                value={values[name]}
                onChange={newValue => setValues(previous => ({ ...previous, [name]: newValue }))}
              />
            </div>
          </React.Fragment>
        ))}
        <div />
        <div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setValues(defaultValuesOf(controls));
              setResetCount(count => count + 1);
            }}
          >
            Reset
          </Button>
        </div>
      </div>
    </div>
  );
}
