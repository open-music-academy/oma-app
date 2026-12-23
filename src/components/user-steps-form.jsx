import PropTypes from 'prop-types';
import classNames from 'classnames';
import Markdown from './markdown.jsx';
import routes from './../utils/routes.js';
import Logger from './../common/logger.js';
import { useTranslation } from 'react-i18next';
import { useStableCallback } from '../ui/hooks.js';
import React, { useEffect, useState } from 'react';
import { useDateFormat } from './locale-context.jsx';
import { HTTP_STATUS } from './../domain/constants.js';
import { handleApiError } from './../ui/error-helper.js';
import { requiredText } from './form-schemas.ts';
import { submitForm, useAppForm } from './form.tsx';
import { Steps } from './steps.tsx';
import { Result } from './result.tsx';
import { Input } from './input.tsx';
import { Button } from './ui/button.tsx';
import { memoAndTransformProps } from '../ui/react-helper.jsx';
import { IconLoader2, IconMoodSmile, IconClipboardText, IconUser } from './icons/icons.tsx';
import { noop } from '../utils/noop.ts';
import { panelClassName } from './utility-classes.ts';

const logger = new Logger(import.meta.url);

const STEP = {
  enterData: 'enterData',
  enterCode: 'enterCode',
  completed: 'completed'
};

const STEP_STATE = {
  wait: 'wait',
  process: 'process',
  finish: 'finish',
  error: 'error'
};

const createDefaultSteps = () => [
  {
    key: STEP.enterData,
    status: STEP_STATE.wait,
    icon: <IconUser aria-label="user" />,
    translationKey: 'step_enterData'
  },
  {
    key: STEP.enterCode,
    status: STEP_STATE.wait,
    icon: <IconClipboardText aria-label="solution" />,
    translationKey: 'step_enterCode'
  },
  {
    key: STEP.completed,
    status: STEP_STATE.wait,
    icon: <IconMoodSmile aria-label="smile" />,
    translationKey: 'step_completed'
  }
];

const setStepError = (steps, key) =>
  steps.map(step => (step.key === key ? { ...step, status: STEP_STATE.error } : step));
const setStepSuccess = (steps, key) =>
  steps.map(step => (step.key === key ? { ...step, status: STEP_STATE.finish } : step));
const setStepProcess = (steps, key) =>
  steps.map(step => (step.key === key ? { ...step, status: STEP_STATE.process } : step));

function UserStepsForm({
  title,
  enterDataFormDefaultValues,
  renderEnterDataFormContent,
  enterDataFormButtonText,
  verificationMessageDisclaimer = null,
  codeExpirationInMinutes,
  completedMessageTitle,
  completedMessageSubtitle,
  onEnterDataStart = noop,
  onEnterDataFinish,
  onEnterCodeFinish
}) {
  const { formatDuration } = useDateFormat();
  const { t } = useTranslation('userStepsForm');

  const [isLoading, setIsLoading] = useState(false);
  const [steps, setSteps] = useState(createDefaultSteps());
  const [currentStepKey, setCurrentStepKey] = useState(STEP.enterData);
  const [invalidVerificationCodes, setInvalidVerificationCodes] = useState([]);

  const enterDataForm = useAppForm({
    formId: 'userStepsEnterData',
    defaultValues: enterDataFormDefaultValues,
    onSubmit: ({ value }) => handleEnterDataFinish(value)
  });

  const enterCodeForm = useAppForm({
    formId: 'userStepsEnterCode',
    defaultValues: { verificationCode: '' },
    onSubmit: ({ value }) => handleEnterCodeFinish(value)
  });

  // Validated after the render that passes the new list to the field's rule (a timeout can run before it in React 19)
  useEffect(() => {
    if (invalidVerificationCodes.length) {
      enterCodeForm.validateField('verificationCode', 'submit');
    }
  }, [invalidVerificationCodes, enterCodeForm]);

  useEffect(() => {
    if (currentStepKey === STEP.enterData) {
      onEnterDataStart();
      setInvalidVerificationCodes([]);
      setSteps(setStepProcess(createDefaultSteps(), currentStepKey));
    } else {
      setSteps(prev => setStepProcess(prev, currentStepKey));
    }
  }, [currentStepKey, onEnterDataStart]);

  const handleEnterDataButtonClick = () => {
    submitForm(enterDataForm);
  };

  const handleEnterCodeButtonClick = () => {
    submitForm(enterCodeForm);
  };

  const handleEnterDataFinish = async data => {
    try {
      setIsLoading(true);
      const isSuccessfull = await onEnterDataFinish(data, enterDataForm);
      if (isSuccessfull) {
        setCurrentStepKey(STEP.enterCode);
        setSteps(prev => setStepSuccess(prev, STEP.enterData));
      } else {
        setSteps(prev => setStepError(prev, STEP.enterData));
      }
    } catch (error) {
      handleApiError({ error, logger, t });
      setSteps(prev => setStepError(prev, STEP.enterData));
    } finally {
      setIsLoading(false);
    }
  };

  const handleEnterCodeFinish = async ({ verificationCode }) => {
    try {
      setIsLoading(true);
      await onEnterCodeFinish({ verificationCode });
      setCurrentStepKey(STEP.completed);
      setSteps(prev => setStepSuccess(prev, STEP.enterCode));
    } catch (error) {
      if (error.status === HTTP_STATUS.notFound) {
        setInvalidVerificationCodes(prevState => [...prevState, verificationCode]);
      } else {
        handleApiError({ error, logger, t });
      }
      setSteps(prev => setStepError(prev, STEP.enterCode));
    } finally {
      setIsLoading(false);
    }
  };

  const handleGotoDashboardClick = () => {
    window.location = routes.getDashboardUrl();
  };

  const renderEnterDataForm = () => {
    return (
      <div>
        <enterDataForm.AppForm>
          <enterDataForm.Form layout="vertical">{renderEnterDataFormContent(enterDataForm)}</enterDataForm.Form>
        </enterDataForm.AppForm>
        <div className="mt-(--oma-control-height)">
          <Button size="lg" onClick={handleEnterDataButtonClick} className="w-full">
            {enterDataFormButtonText}
          </Button>
        </div>
      </div>
    );
  };

  const renderEnterCodeForm = () => {
    const verificationCodeSchema = requiredText(t('enterVerificationCode')).refine(
      value => value === '' || !invalidVerificationCodes.includes(value),
      { message: t('verificationCodeIsInvalid') }
    );
    return (
      <div>
        <div className="mb-[50px]">
          <Markdown className="text-center">
            {t('verificationMessage', { validityInMinutes: formatDuration(codeExpirationInMinutes, 'minutes') })}
          </Markdown>
          {verificationMessageDisclaimer}
        </div>
        <enterCodeForm.AppForm>
          <enterCodeForm.Form layout="vertical">
            <enterCodeForm.AppField name="verificationCode" validators={{ onSubmit: verificationCodeSchema }}>
              {field => (
                <field.FormItem label={t('verificationCode')} required>
                  <Input />
                </field.FormItem>
              )}
            </enterCodeForm.AppField>
          </enterCodeForm.Form>
        </enterCodeForm.AppForm>
        <div className="mt-(--oma-control-height)">
          <Button size="lg" onClick={handleEnterCodeButtonClick} className="w-full">
            {t('common:confirm')}
          </Button>
        </div>
      </div>
    );
  };

  const renderCompletedMessage = () => (
    <Result
      className="p-0!"
      status="success"
      title={completedMessageTitle}
      subTitle={completedMessageSubtitle}
      extra={[
        <Button key="login" size="lg" onClick={handleGotoDashboardClick} className="w-full">
          {t('gotoDashboard')}
        </Button>
      ]}
    />
  );

  const renderStepTitel = step => (
    <span className={classNames('text-(length:--oma-font-size-sm)!', { 'font-bold': currentStepKey === step.key })}>
      {t(step.translationKey)}
    </span>
  );

  const renderStepIcon = step =>
    isLoading && currentStepKey === step.key ? <IconLoader2 spin aria-label="loading" /> : step.icon;

  const renderSteps = () => {
    const stepItems = steps.map(step => ({
      title: renderStepTitel(step),
      icon: renderStepIcon(step),
      status: step.status
    }));
    return (
      <div className="mb-[50px]">
        <Steps items={stepItems} labelPlacement="vertical" size="small" />
      </div>
    );
  };

  return (
    <div className={`UserStepsForm ${panelClassName}`}>
      <div className="mb-[30px] text-center">{title}</div>
      {renderSteps()}
      {currentStepKey === STEP.enterData && renderEnterDataForm()}
      {currentStepKey === STEP.enterCode && renderEnterCodeForm()}
      {currentStepKey === STEP.completed && renderCompletedMessage()}
    </div>
  );
}

UserStepsForm.propTypes = {
  title: PropTypes.string.isRequired,
  enterDataFormDefaultValues: PropTypes.object.isRequired,
  // Renders the fields of the first step; receives its form (made with `useAppForm`)
  renderEnterDataFormContent: PropTypes.func.isRequired,
  enterDataFormButtonText: PropTypes.string.isRequired,
  verificationMessageDisclaimer: PropTypes.node,
  codeExpirationInMinutes: PropTypes.number.isRequired,
  completedMessageTitle: PropTypes.string.isRequired,
  completedMessageSubtitle: PropTypes.string.isRequired,
  onEnterDataStart: PropTypes.func,
  onEnterDataFinish: PropTypes.func.isRequired,
  onEnterCodeFinish: PropTypes.func.isRequired
};

export default memoAndTransformProps(UserStepsForm, ({ onEnterDataStart, ...rest }) => ({
  onEnterDataStart: useStableCallback(onEnterDataStart),
  ...rest
}));
