import Info from '../../components/info.tsx';
import { useTranslation } from 'react-i18next';
import { Modal } from '../../components/modal.tsx';
import { Spin } from '../../components/spin.tsx';
import { Button } from '../../components/ui/button.tsx';
import { useLocale } from '../../components/locale-context.jsx';
import ObjectWidthSlider from '../../components/object-width-slider.tsx';
import React, { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { Form, FormItem } from '../../components/form.tsx';
import type { SectionEditorProps } from '../plugin-types.ts';
import type { DiagramNetContent } from './diagram-net-info.tsx';
import type { CSSProperties } from 'react';

const createEmbeddedEditorUrl = (lang: string) =>
  [
    'https://embed.diagrams.net/',
    '?embed=1',
    '&ui=atlas',
    '&modified=unsavedChanges',
    '&noSaveBtn=1',
    '&proto=json',
    `&lang=${lang}`
  ].join('');

const modalBodyStyle: CSSProperties = {
  position: 'relative',
  height: 'calc(100vh - 120px)',
  width: 'calc(100vw - 120px)',
  overflow: 'hidden',
  margin: 0,
  padding: 0
};

const iframeStyle: CSSProperties = {
  position: 'absolute',
  height: '100%',
  width: '100%',
  border: 'none',
  top: 0,
  right: 0,
  bottom: 0,
  left: 0
};

const iframeOverlayStyle: CSSProperties = {
  ...iframeStyle,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  backgroundColor: '#fff'
};

function DiagramNetEditor({ content, onContentChanged }: SectionEditorProps<DiagramNetContent>) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const { uiLanguage } = useLocale();
  const { t } = useTranslation('diagramNet');

  const { image, width } = content;

  const [iframeUrl, setIframeUrl] = useState<string | null>(null);
  const [isEditorReady, setIsEditorReady] = useState(false);

  const changeContent = useCallback(
    (newContentValues: Partial<DiagramNetContent>) => {
      onContentChanged({ ...content, ...newContentValues });
    },
    [content, onContentChanged]
  );

  const handleDiagramChanged = useCallback(
    (xml: string, data: string) => {
      changeContent({ xml, image: data });
    },
    [changeContent]
  );

  const handleMessage = useCallback(
    (event: MessageEvent) => {
      const currentIframe = iframeRef.current;

      if (!currentIframe || event.source !== currentIframe.contentWindow || !event.data.length) {
        return;
      }

      const message = JSON.parse(event.data);
      const receiver = currentIframe.contentWindow as Window;

      switch (message.event) {
        case 'init':
          // Received when the editor is ready
          receiver.postMessage(JSON.stringify({ action: 'load', xml: content.xml }), '*');
          setIsEditorReady(true);
          break;
        case 'load':
          // Received when the document is loaded
          setIsEditorReady(true);
          break;
        case 'save':
          // Received when the user clicks save
          receiver.postMessage(JSON.stringify({ action: 'export', format: 'svg' }), '*');
          break;
        case 'export':
          // Received when the export request was processed
          handleDiagramChanged(message.xml, message.data);
          setIsEditorReady(false);
          setIframeUrl(null);
          break;
        case 'exit':
          // Received when the user clicks exit or after export
          setIsEditorReady(false);
          setIframeUrl(null);
          break;
        default:
          break;
      }
    },
    [handleDiagramChanged, content]
  );

  const handleEditClick = () => {
    setIsEditorReady(false);
    setIframeUrl(createEmbeddedEditorUrl(uiLanguage));
  };

  const handleWidthChange = (value: number) => {
    changeContent({ width: value });
  };

  useEffect(() => {
    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
    };
  }, [handleMessage]);

  return (
    <div>
      <Form layout="horizontal" labelAlign="left">
        {!!image && (
          <FormItem label={t('name')} columns="editor">
            <img className="max-h-[80px] max-w-[400px] [border:1px_solid_var(--oma-border)]" src={image} />
          </FormItem>
        )}
        <FormItem label={image ? '\u00A0' : t('name')} columns="editor" colon={!image}>
          <Button onClick={handleEditClick}>{t('common:edit')}</Button>
        </FormItem>
        <FormItem label={<Info tooltip={t('common:widthInfo')}>{t('common:width')}</Info>} columns="editor">
          <ObjectWidthSlider value={width} onChange={handleWidthChange} />
        </FormItem>
      </Form>
      <Modal
        title={null}
        footer={null}
        closable={false}
        open={!!iframeUrl}
        width={modalBodyStyle.width}
        styles={{ body: modalBodyStyle }}
        destroyOnClose
        centered
        flush
      >
        {!!iframeUrl && (
          <Fragment>
            <iframe ref={iframeRef} src={iframeUrl} style={iframeStyle} />
            {isEditorReady || (
              <div style={iframeOverlayStyle}>
                <Spin size="large" />
              </div>
            )}
          </Fragment>
        )}
      </Modal>
    </div>
  );
}

export default DiagramNetEditor;
