import { useIsMounted } from '../ui/hooks.ts';
import React, { useEffect, useRef } from 'react';
import { useService } from './container-context.ts';
import HttpClient from '../api-clients/http-client.ts';
import OpenSheetMusicDisplayExport from 'opensheetmusicdisplay';

const { OpenSheetMusicDisplay } = OpenSheetMusicDisplayExport;

const osmdOptions = {
  autoResize: true,
  drawTitle: true
};

type MusicXmlDocumentProps = {
  url?: string | null;
  zoom?: number;
};

function MusicXmlDocument({ url = null, zoom = 1 }: MusicXmlDocumentProps) {
  const osmd = useRef<InstanceType<typeof OpenSheetMusicDisplay> | null>(null);
  const divRef = useRef<HTMLDivElement>(null);
  const isMounted = useIsMounted();
  const lastLoadedUrl = useRef<string | null>(null);
  const httpClient = useService(HttpClient) as HttpClient;
  const hasRenderedAtLeastOnce = useRef(false);

  useEffect(() => {
    (async () => {
      let currentOsmd = osmd.current;
      if (!currentOsmd) {
        currentOsmd = new OpenSheetMusicDisplay(divRef.current as HTMLDivElement, osmdOptions);
        osmd.current = currentOsmd;
      }

      if (url) {
        if (url !== lastLoadedUrl.current) {
          lastLoadedUrl.current = url;

          const res = await httpClient.get(url, { responseType: 'blob', withCredentials: true });
          const blob = res.data;

          const fileHeader = await blob.slice(0, 2).text();
          const isCompressed = fileHeader === 'PK';

          const xmlDoc = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = () => reject(reader.error);
            isCompressed ? reader.readAsBinaryString(blob) : reader.readAsText(blob);
          });

          try {
            await currentOsmd.load(xmlDoc);
          } catch (error) {
            // Another score was loaded in the meantime, which is rendered by its own call
            if ((error as Error).name === 'AbortError') {
              return;
            }
            throw error;
          }
        }
        if (isMounted.current) {
          currentOsmd.zoom = zoom;
          currentOsmd.render();
          hasRenderedAtLeastOnce.current = true;
        }
      } else if (hasRenderedAtLeastOnce.current && isMounted.current) {
        currentOsmd.clear();
      }
    })();
  }, [url, zoom, osmd, httpClient, isMounted]);

  return <div ref={divRef} />;
}

export default MusicXmlDocument;
