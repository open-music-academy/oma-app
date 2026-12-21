import React, { useRef } from 'react';
import type { ComponentProps, ReactNode } from 'react';
import { Button } from './ui/button.tsx';

type FileButtonProps = Omit<ComponentProps<typeof Button>, 'onClick' | 'onChange'> & {
  // The file types the browser's file chooser offers, as in the input's accept attribute
  accept?: string;
  multiple?: boolean;
  // Receives the chosen files (none when the chooser was cancelled is not reported)
  onFiles: (files: File[]) => void;
  children: ReactNode;
};

/*
 * A button that opens the browser's file chooser and hands the chosen files over, without uploading them; it replaces
 * antd's Upload where that only wrapped a button (Phase 5, step 13). The input is reset after each choice, so that the
 * same file can be chosen again, as with antd. Other props go to the button.
 */
export function FileButton({ accept, multiple = false, disabled, onFiles, children, ...buttonProps }: FileButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (files.length) {
      onFiles(files);
    }
  };

  // In an inline-block wrapper, as antd's Upload had: in a flex column the button keeps its own width
  return (
    <span data-slot="file-button" className="inline-block">
      <input
        ref={inputRef}
        type="file"
        hidden
        tabIndex={-1}
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        onChange={handleChange}
      />
      <Button variant="outline" disabled={disabled} {...buttonProps} onClick={() => inputRef.current?.click()}>
        {children}
      </Button>
    </span>
  );
}
