// The part of page-flip's API the flipbook uses: the package ships no types
declare module 'page-flip' {
  type FlipSettings = {
    width: number;
    height: number;
    size: 'fixed' | 'stretch';
    minWidth: number;
    maxWidth: number;
    usePortrait: boolean;
    showCover: boolean;
    mobileScrollSupport: boolean;
  };

  export class PageFlip {
    constructor(element: HTMLElement, settings: Partial<FlipSettings>);
    loadFromHTML(pages: NodeListOf<HTMLElement> | HTMLElement[]): void;
    // `data` is the index of the new page
    on(eventName: 'flip', callback: (event: { data: number }) => void): void;
    flip(pageIndex: number): void;
    flipNext(): void;
    flipPrev(): void;
    destroy(): void;
  }

  const pageFlipModule: { PageFlip: typeof PageFlip };
  export default pageFlipModule;
}
