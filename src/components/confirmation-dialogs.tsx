import type { AnyFormApi } from '@tanstack/react-form';
import type { TFunction } from 'i18next';
import type { ChangeEvent } from 'react';
import type { CheckboxChangeEvent } from './checkbox.tsx';
import type { ConfirmConfig, ConfirmHandle, ModalApi } from './confirm.tsx';
import LoginForm from './login-form.tsx';
import React, { createRef } from 'react';
import { confirm } from './confirm.tsx';
import { Form, FormItem, submitForm } from './form.tsx';
import { Checkbox } from './checkbox.tsx';
import NeverScrollingTextArea from './never-scrolling-text-area.tsx';
import { maxDocumentRevisionCreatedBecauseLength } from '../domain/validation-constants.ts';

export function confirmDiscardUnsavedChanges(t: TFunction, onOk: () => unknown, onCancel: () => unknown = () => {}) {
  confirm({
    title: t('confirmationDialogs:areYouSure'),
    content: t('confirmationDialogs:discardUnsavedChanges'),
    okText: t('common:ok'),
    okType: 'danger',
    cancelText: t('common:cancel'),
    onOk,
    onCancel
  });
}

export function confirmSectionDelete(t: TFunction, onOk: () => unknown, onCancel: () => unknown = () => {}) {
  confirm({
    title: t('confirmationDialogs:areYouSure'),
    content: t('confirmationDialogs:deleteSectionConfirmation'),
    okText: t('common:yes'),
    okType: 'danger',
    cancelText: t('common:no'),
    onOk,
    onCancel
  });
}

export function confirmDocumentDelete(
  t: TFunction,
  documentTitle: string,
  onOk: () => unknown,
  onCancel: () => unknown = () => {}
) {
  confirm({
    title: t('confirmationDialogs:areYouSure'),
    content: t('confirmationDialogs:deleteDocumentConfirmation', { title: documentTitle }),
    okText: t('common:yes'),
    okType: 'danger',
    cancelText: t('common:no'),
    onOk,
    onCancel
  });
}

export function confirmDocumentInputDelete(
  t: TFunction,
  timestamp: string,
  onOk: () => unknown,
  onCancel: () => unknown = () => {}
) {
  confirm({
    title: t('confirmationDialogs:areYouSure'),
    content: t('confirmationDialogs:deleteDocumentInputConfirmation', { timestamp }),
    okText: t('common:yes'),
    okType: 'danger',
    cancelText: t('common:no'),
    onOk,
    onCancel
  });
}

export function confirmDocumentCategoryDelete(
  t: TFunction,
  documentCategoryName: string,
  onOk: () => unknown,
  onCancel: () => unknown = () => {}
) {
  confirm({
    title: t('confirmationDialogs:areYouSure'),
    content: t('confirmationDialogs:deleteDocumentCategoryConfirmation', { name: documentCategoryName }),
    okText: t('common:yes'),
    okType: 'danger',
    cancelText: t('common:no'),
    onOk,
    onCancel
  });
}

export function confirmAllOwnedRoomsDelete(
  t: TFunction,
  ownerName: string,
  onOk: () => unknown,
  onCancel: () => unknown = () => {}
) {
  confirm({
    title: t('confirmationDialogs:areYouSure'),
    content: t('confirmationDialogs:deleteAllOwnedRoomsConfirmation', { ownerName }),
    okText: t('common:yes'),
    okType: 'danger',
    cancelText: t('common:no'),
    onOk,
    onCancel
  });
}

export function confirmRoomDelete(
  t: TFunction,
  roomName: string,
  onOk: () => unknown,
  onCancel: () => unknown = () => {}
) {
  confirm({
    title: t('confirmationDialogs:areYouSure'),
    content: t('confirmationDialogs:deleteRoomConfirmation', { roomName }),
    okText: t('common:yes'),
    okType: 'danger',
    cancelText: t('common:no'),
    onOk,
    onCancel
  });
}

export function confirmRoomMemberDelete(
  t: TFunction,
  memberDisplayName: string,
  onOk: () => unknown,
  onCancel: () => unknown = () => {}
) {
  confirm({
    title: t('confirmationDialogs:areYouSure'),
    content: t('confirmationDialogs:deleteRoomMemberConfirmation', { memberDisplayName }),
    okText: t('common:yes'),
    okType: 'danger',
    cancelText: t('common:no'),
    onOk,
    onCancel
  });
}

export function confirmRoomInvitationDelete(
  t: TFunction,
  invitationEmail: string,
  onOk: () => unknown,
  onCancel: () => unknown = () => {}
) {
  confirm({
    title: t('confirmationDialogs:areYouSure'),
    content: t('confirmationDialogs:deleteRoomInvitationConfirmation', { invitationEmail }),
    okText: t('common:yes'),
    okType: 'danger',
    cancelText: t('common:no'),
    onOk,
    onCancel
  });
}

export function confirmRoomMessageDelete(
  t: TFunction,
  timestamp: string,
  onOk: () => unknown,
  onCancel: () => unknown = () => {}
) {
  confirm({
    title: t('confirmationDialogs:areYouSure'),
    content: t('confirmationDialogs:deleteRoomMessageConfirmation', { timestamp }),
    okText: t('common:yes'),
    okType: 'danger',
    cancelText: t('common:no'),
    onOk,
    onCancel
  });
}

export function confirmDelete(t: TFunction, title: string, onOk: () => unknown, onCancel: () => unknown = () => {}) {
  confirm({
    title: t('confirmationDialogs:areYouSure'),
    content: t('confirmationDialogs:genericDeleteConfirmation', { title }),
    okText: t('common:yes'),
    okType: 'danger',
    cancelText: t('common:no'),
    onOk,
    onCancel
  });
}

export function confirmLeaveRoom(
  t: TFunction,
  roomName: string,
  onOk: () => unknown,
  onCancel: () => unknown = () => {}
) {
  confirm({
    title: t('confirmationDialogs:areYouSure'),
    content: t('confirmationDialogs:leaveRoomConfirmation', { roomName }),
    okText: t('common:yes'),
    okType: 'danger',
    cancelText: t('common:no'),
    onOk,
    onCancel
  });
}

export function confirmMediaFileSoftDelete(
  t: TFunction,
  fileNameOrFileNames: string | string[],
  onOk: () => unknown,
  onCancel: () => unknown = () => {}
) {
  const fileNames = Array.isArray(fileNameOrFileNames) ? fileNameOrFileNames : [fileNameOrFileNames];
  confirm({
    title: t('confirmationDialogs:areYouSure'),
    content:
      fileNames.length === 1
        ? t('confirmationDialogs:softDeleteMediaFileConfirmation', { fileName: fileNames[0] })
        : t('confirmationDialogs:bulkSoftDeleteMediaFileConfirmation', { count: fileNames.length }),
    okText: t('common:yes'),
    okType: 'danger',
    cancelText: t('common:no'),
    onOk,
    onCancel
  });
}

export function confirmMediaFileHardDelete(
  t: TFunction,
  fileNameOrFileNames: string | string[],
  onOk: () => unknown,
  onCancel: () => unknown = () => {}
) {
  const fileNames = Array.isArray(fileNameOrFileNames) ? fileNameOrFileNames : [fileNameOrFileNames];
  confirm({
    title: t('confirmationDialogs:areYouSure'),
    content:
      fileNames.length === 1
        ? t('confirmationDialogs:hardDeleteMediaFileConfirmation', { fileName: fileNames[0] })
        : t('confirmationDialogs:bulkHardDeleteMediaFileConfirmation', { count: fileNames.length }),
    okText: t('common:yes'),
    okType: 'danger',
    cancelText: t('common:no'),
    onOk,
    onCancel
  });
}

export function confirmMediaFileRestore(
  t: TFunction,
  fileNameOrFileNames: string | string[],
  onOk: () => unknown,
  onCancel: () => unknown = () => {}
) {
  const fileNames = Array.isArray(fileNameOrFileNames) ? fileNameOrFileNames : [fileNameOrFileNames];
  confirm({
    title: t('confirmationDialogs:areYouSure'),
    content:
      fileNames.length === 1
        ? t('confirmationDialogs:restoreMediaFileConfirmation', { fileName: fileNames[0] })
        : t('confirmationDialogs:bulkRestoreMediaFileConfirmation', { count: fileNames.length }),
    okText: t('common:yes'),
    okType: 'primary',
    cancelText: t('common:no'),
    onOk,
    onCancel
  });
}

export function confirmSectionHardDelete(
  t: TFunction,
  onOk: (params: { reason: string; deleteAllRevisions?: boolean }) => void,
  onCancel: () => unknown = () => {}
) {
  let dialog: ConfirmHandle | null = null;
  let createDialogProps: () => ConfirmConfig;
  const values: { reason: string; deleteAllRevisions: boolean; deleteAllVersions?: boolean } = {
    reason: '',
    deleteAllRevisions: false
  };

  const handleOk = () => {
    // The checkbox's value is read under another name, so it is always undefined (I-029, kept as it was)
    const { reason, deleteAllVersions: deleteAllRevisions } = values;
    onOk({ reason, deleteAllRevisions });
  };

  const updateDialog = () => {
    dialog!.update(createDialogProps());
  };

  const handleReasonChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    values.reason = event.target.value;
    updateDialog();
  };

  const handleDeleteAllRevisionsChange = (event: CheckboxChangeEvent) => {
    values.deleteAllRevisions = event.target.checked;
  };

  function createContent() {
    return (
      <div>
        {t('confirmationDialogs:deleteSectionConfirmation')}
        <br />
        <b className="text-destructive">{t('confirmationDialogs:thisActionIsIrreversible')}</b>
        <br />
        <br />
        <span>{t('confirmationDialogs:pleaseSpecifyAReason')}:</span>
        <br />
        <Form>
          <FormItem>
            <NeverScrollingTextArea defaultValue="" onChange={handleReasonChange} />
          </FormItem>
          <br />
          <br />
          <FormItem>
            <Checkbox defaultChecked={false} onChange={handleDeleteAllRevisionsChange}>
              {t('confirmationDialogs:deleteAllVersions')}
            </Checkbox>
          </FormItem>
        </Form>
      </div>
    );
  }

  createDialogProps = () => {
    const isOkDisabled = values.reason.length < 3;

    return {
      title: t('confirmationDialogs:areYouSure'),
      content: createContent(),
      okText: t('common:yes'),
      okType: 'danger',
      cancelText: t('common:no'),
      onOk: handleOk,
      onCancel,
      okButtonProps: {
        disabled: isOkDisabled
      }
    };
  };

  dialog = confirm(createDialogProps());
}

export function confirmDocumentRevisionRestoration(
  t: TFunction,
  revision: { _id: string } | null,
  onOk: (params: { revisionRestoredBecause: string }) => void,
  onCancel: () => unknown = () => {}
) {
  let dialog: ConfirmHandle | null = null;
  let createDialogProps: () => ConfirmConfig;
  const values = { revisionRestoredBecause: '' };

  const handleOk = () => {
    onOk({ revisionRestoredBecause: values.revisionRestoredBecause });
  };

  const updateDialog = () => {
    dialog!.update(createDialogProps());
  };

  const handleRevisionRestoredBecauseChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    values.revisionRestoredBecause = event.target.value;
    updateDialog();
  };

  function createContent() {
    return (
      <div>
        {t('confirmationDialogs:restoreDocumentVersionConfirmation', { id: revision!._id })}
        <br />
        <br />
        <Form layout="vertical">
          <FormItem
            htmlFor="revisionRestoredBecause"
            label={`${t('confirmationDialogs:restoreDocumentVersionInputLabel')}:`}
          >
            <NeverScrollingTextArea
              id="revisionRestoredBecause"
              defaultValue=""
              onChange={handleRevisionRestoredBecauseChange}
              maxLength={maxDocumentRevisionCreatedBecauseLength}
            />
          </FormItem>
        </Form>
      </div>
    );
  }

  createDialogProps = () => {
    return {
      title: t('confirmationDialogs:areYouSure'),
      content: createContent(),
      okText: t('common:yes'),
      okType: 'danger',
      cancelText: t('common:no'),
      onOk: handleOk,
      onCancel
    };
  };

  dialog = confirm(createDialogProps());
}

export function confirmStoragePlanDeletion(
  t: TFunction,
  storagePlan: { name: string },
  onOk: () => Promise<unknown>,
  onCancel: () => unknown = () => {}
) {
  let dialog: ConfirmHandle | null = null;
  let isDeleting = false;
  let createDialogProps: () => ConfirmConfig;

  const handleOkClick = () => {
    isDeleting = true;
    dialog!.update(createDialogProps());

    onOk()
      .then(() => {
        isDeleting = false;
        dialog!.update(createDialogProps());
        dialog!.destroy();
        dialog = null;
      })
      .catch(() => {
        isDeleting = false;
        dialog!.update(createDialogProps());
      });

    return true;
  };

  createDialogProps = () => ({
    title: t('confirmationDialogs:areYouSure'),
    content: t('confirmationDialogs:deleteStoragePlanConfirmation', {
      storagePlanName: storagePlan.name
    }),
    okText: t('common:yes'),
    okType: 'danger',
    cancelText: t('common:no'),
    onOk: handleOkClick,
    onCancel,
    okButtonProps: {
      loading: isDeleting
    }
  });

  dialog = confirm(createDialogProps());
}

export function reloginAfterSessionExpired(
  modal: ModalApi,
  t: TFunction,
  onOk: () => unknown,
  onCancel: () => unknown
) {
  const formRef = createRef<AnyFormApi>();

  let dialog: ConfirmHandle | null = null;
  let isLoggingIn = false;
  let isLoginBlocked = false;
  let createDialogProps: () => ConfirmConfig;

  const handleLoginStarted = () => {
    isLoggingIn = true;
    dialog!.update(createDialogProps());
  };

  const handleLoginSucceeded = () => {
    isLoggingIn = false;
    dialog!.update(createDialogProps());
    dialog!.destroy();
    dialog = null;
    onOk();
  };

  const handleLoginFailed = () => {
    isLoggingIn = false;
    dialog!.update(createDialogProps());
  };

  const handleLoginBlocked = () => {
    isLoginBlocked = true;
    dialog!.update(createDialogProps());
  };

  const handleOkClick = () => {
    submitForm(formRef.current!);
    return true;
  };

  function createContent() {
    return (
      <div>
        <p>{t('confirmationDialogs:sessionExpiredDescription')}</p>
        <LoginForm
          formRef={formRef}
          name="session-expired-login-form"
          onLoginFailed={handleLoginFailed}
          onLoginStarted={handleLoginStarted}
          onLoginSucceeded={handleLoginSucceeded}
          onLoginBlocked={handleLoginBlocked}
        />
      </div>
    );
  }

  createDialogProps = () => ({
    title: t('confirmationDialogs:sessionExpiredTitle'),
    content: createContent(),
    okText: t('common:logIn'),
    cancelText: t('common:cancel'),
    onOk: handleOkClick,
    onCancel,
    okButtonProps: {
      loading: isLoggingIn,
      disabled: isLoginBlocked
    }
  });

  dialog = modal.confirm(createDialogProps());
}

export function confirmWithPassword(
  modal: ModalApi,
  t: TFunction,
  email: string,
  onOk: () => unknown,
  onCancel: () => unknown = () => {}
) {
  const formRef = createRef<AnyFormApi>();

  let dialog: ConfirmHandle | null = null;
  let isLoggingIn = false;
  let isLoginBlocked = false;
  let createDialogProps: () => ConfirmConfig;

  const handleLoginStarted = () => {
    isLoggingIn = true;
    dialog!.update(createDialogProps());
  };

  const handleLoginSucceeded = () => {
    isLoggingIn = false;
    dialog!.update(createDialogProps());
    dialog!.destroy();
    dialog = null;
    onOk();
  };

  const handleLoginFailed = () => {
    isLoggingIn = false;
    dialog!.update(createDialogProps());
  };

  const handleLoginBlocked = () => {
    isLoginBlocked = true;
    dialog!.update(createDialogProps());
  };

  const handleOkClick = () => {
    submitForm(formRef.current!);
    return true;
  };

  const createContent = () => (
    <div>
      <p>{t('confirmationDialogs:confirmWithPasswordDescription')}</p>
      <LoginForm
        formRef={formRef}
        fixedEmail={email}
        name="confirmation-login-form"
        onLoginFailed={handleLoginFailed}
        onLoginStarted={handleLoginStarted}
        onLoginSucceeded={handleLoginSucceeded}
        onLoginBlocked={handleLoginBlocked}
      />
    </div>
  );

  createDialogProps = () => ({
    title: t('confirmationDialogs:confirmWithPasswordTitle'),
    content: createContent(),
    cancelText: t('common:cancel'),
    onCancel,
    onOk: handleOkClick,
    okText: t('common:confirm'),
    okButtonProps: {
      loading: isLoggingIn,
      disabled: isLoginBlocked
    }
  });

  dialog = modal.confirm(createDialogProps());
}

export function confirmDeleteItem(t: TFunction, name: string, onOk: () => unknown, onCancel: () => unknown = () => {}) {
  confirm({
    title: t('confirmationDialogs:areYouSure'),
    content: t('confirmationDialogs:deleteItemConfirmation', { name }),
    okText: t('common:yes'),
    okType: 'danger',
    cancelText: t('common:no'),
    onOk,
    onCancel
  });
}

export function confirmPublicUploadLiability(t: TFunction, onOk: () => unknown, onCancel: () => unknown = () => {}) {
  confirm({
    title: t('confirmationDialogs:attention'),
    content: t('confirmationDialogs:confirmPublicUploadLiability'),
    okText: t('common:ok'),
    okType: 'danger',
    cancelText: t('common:cancel'),
    onOk,
    onCancel
  });
}

export function confirmCloseAccount(t: TFunction, onOk: () => unknown, onCancel: () => unknown = () => {}) {
  confirm({
    title: t('confirmationDialogs:areYouSure'),
    content: t('confirmationDialogs:closeAccountConfirmation'),
    okText: t('common:yes'),
    okType: 'danger',
    cancelText: t('common:no'),
    onOk,
    onCancel
  });
}

export function confirmExitFileEditor(t: TFunction, onOk: () => unknown, onCancel: () => unknown = () => {}) {
  confirm({
    title: t('confirmationDialogs:areYouSure'),
    content: t('confirmationDialogs:exitFileEditor'),
    okText: t('common:yes'),
    okType: 'danger',
    cancelText: t('common:no'),
    onOk,
    onCancel
  });
}

export function confirmDocumentCommentDelete(
  t: TFunction,
  author: string,
  timestamp: string,
  onOk: () => unknown,
  onCancel: () => unknown = () => {}
) {
  confirm({
    title: t('confirmationDialogs:areYouSure'),
    content: t('confirmationDialogs:deleteDocumentCommentConfirmation', { author, timestamp }),
    okText: t('common:yes'),
    okType: 'danger',
    cancelText: t('common:no'),
    onOk,
    onCancel
  });
}

export function confirmDocumentInputSectionCommentDelete(
  t: TFunction,
  timestamp: string,
  onOk: () => unknown,
  onCancel: () => unknown = () => {}
) {
  confirm({
    title: t('confirmationDialogs:areYouSure'),
    content: t('confirmationDialogs:deleteDocumentInputSectionCommentConfirmation', { timestamp }),
    okText: t('common:yes'),
    okType: 'danger',
    cancelText: t('common:no'),
    onOk,
    onCancel
  });
}

export function confirmWhiteboardReset(t: TFunction, onOk: () => unknown, onCancel: () => unknown = () => {}) {
  confirm({
    title: t('confirmationDialogs:areYouSure'),
    content: t('confirmationDialogs:whiteboardResetConfirmation'),
    okText: t('common:yes'),
    okType: 'danger',
    cancelText: t('common:no'),
    onOk,
    onCancel
  });
}
