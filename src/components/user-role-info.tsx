import React from 'react';
import type { MouseEvent } from 'react';
import Markdown from './markdown.tsx';
import { useModal } from './confirm.tsx';
import { Tooltip } from './tooltip.tsx';
import { useTranslation } from 'react-i18next';
import { useService } from './container-context.js';
import ClientConfig from '../bootstrap/client-config.js';
import { IconHelpCircle } from './icons/icons.tsx';

// A help icon that opens a dialog explaining the user roles. The dialog's Markdown is styled in user-role-info.css.

function UserRoleInfo() {
  const { t } = useTranslation('userRoleInfo');
  const clientConfig = useService(ClientConfig);
  const [modal, contextHolder] = useModal();

  const handleInfoIconClick = (event: MouseEvent<SVGSVGElement>) => {
    event.stopPropagation();
    modal.info({
      width: '70vw',
      title: t('modalTitle', { appName: clientConfig.appName }),
      content: (
        <Markdown className="UserRoleInfo-modalContent">
          {t('modalContentMarkdown', { appName: clientConfig.appName })}
        </Markdown>
      )
    });
  };

  return (
    <div>
      {contextHolder}
      <Tooltip title={t('common:openHelp')}>
        <IconHelpCircle
          aria-label="Help"
          className="cursor-pointer text-secondary-dark"
          onClick={handleInfoIconClick}
        />
      </Tooltip>
    </div>
  );
}

export default UserRoleInfo;
