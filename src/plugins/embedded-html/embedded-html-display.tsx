import React, { useEffect, useRef, useState } from 'react';
import { contentWidthClassName } from '../../components/utility-classes.ts';
import type { SectionDisplayProps } from '../plugin-types.ts';
import type { EmbeddedHtmlContent } from './embedded-html-info.tsx';

const RESIZE_SCRIPT = [
  '<script>',
  '(function(){',
  '  var obs=null;',
  '  function report(){',
  '    if(obs)obs.disconnect();',
  '    document.body.style.zoom="1";',
  '    var sw=document.body.scrollWidth,cw=document.documentElement.clientWidth;',
  '    if(sw>cw)document.body.style.zoom=String(cw/sw);',
  '    window.parent.postMessage({iframeAutoResize:true,height:document.documentElement.scrollHeight},"*");',
  '    setTimeout(function(){if(obs)obs.observe(document.body);},50);',
  '  }',
  '  window.addEventListener("load",function(){requestAnimationFrame(report);});',
  '  window.addEventListener("resize",function(){requestAnimationFrame(report);});',
  '  window.addEventListener("message",function(e){if(e.data&&e.data.iframeRequestHeight){requestAnimationFrame(report);}});',
  '  if(typeof ResizeObserver!=="undefined"){',
  '    obs=new ResizeObserver(function(){requestAnimationFrame(report);});',
  '    obs.observe(document.body);',
  '  }',
  '})();',
  '</script>'
].join('');

export default function EmbeddedHtmlDisplay({ content }: SectionDisplayProps<EmbeddedHtmlContent>) {
  const { html, css, js, width, height } = content;
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [autoHeight, setAutoHeight] = useState<number | null>(null);

  useEffect(() => {
    const iframe = iframeRef.current;

    const handleMessage = (event: MessageEvent) => {
      if (event.source === iframe?.contentWindow && event.data?.iframeAutoResize) {
        const h = event.data.height;
        if (typeof h === 'number' && Number.isFinite(h) && h > 0) {
          setAutoHeight(h);
        }
      }
    };
    window.addEventListener('message', handleMessage);

    const requestHeight = () => {
      iframe?.contentWindow?.postMessage({ iframeRequestHeight: true }, '*');
    };

    // Immediately request height in case the iframe already loaded before this effect ran (SSR)
    requestHeight();
    iframe?.addEventListener('load', requestHeight);

    return () => {
      window.removeEventListener('message', handleMessage);
      iframe?.removeEventListener('load', requestHeight);
    };
  }, []);

  useEffect(() => {
    setAutoHeight(null);
  }, [html, css, js]);

  const srcDoc = `<!DOCTYPE html><html><head><style>html,body{overflow-x:hidden;}${css}</style></head><body>${html}<script>${js}</script>${RESIZE_SCRIPT}</body></html>`;

  return (
    <div>
      <div className={`mx-auto my-0 ${contentWidthClassName(width)}`}>
        <iframe
          ref={iframeRef}
          className="block w-full [border:none]"
          sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
          srcDoc={srcDoc}
          style={{ height: `${autoHeight ?? height ?? 600}px` }}
        />
      </div>
    </div>
  );
}
