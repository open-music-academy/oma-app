import React from 'react';
import Markdown from './markdown.jsx';
import { useModal } from './confirm.tsx';
import { Tooltip } from './tooltip.tsx';
import { useTranslation } from 'react-i18next';
import { useService } from './container-context.js';
import ClientConfig from '../bootstrap/client-config.js';
import { HelpCircleIcon } from './icons/icons.tsx';

function UserRoleInfo() {
  const { t } = useTranslation('userRoleInfo');
  const clientConfig = useService(ClientConfig);
  const [modal, contextHolder] = useModal();

  const handleInfoIconClick = event => {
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
    <div className="UserRoleInfo">
      {contextHolder}
      <Tooltip title={t('common:openHelp')}>
        <HelpCircleIcon
          aria-label="question-circle"
          className="cursor-pointer! text-secondary-dark!"
          onClick={handleInfoIconClick}
        />
      </Tooltip>
    </div>
  );
}

export default UserRoleInfo;
