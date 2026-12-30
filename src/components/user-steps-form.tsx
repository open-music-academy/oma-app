import type { ReactNode } from 'react';
import classNames from 'classnames';
import Markdown from './markdown.tsx';
import routes from './../utils/routes.ts';
import Logger from './../common/logger.ts';
import { useTranslation } from 'react-i18next';
import { useStableCallback } from '../ui/hooks.ts';
import React, { useEffect, useState } from 'react';
import { useDateFormat } from './locale-context.tsx';
import { HTTP_STATUS, type ValueOf } from './../domain/constants.ts';
import { handleApiError } from './../ui/error-helper.ts';
import { requiredText } from './form-schemas.ts';
import { submitForm, useAppForm, type AnyAppForm } from './form.tsx';
import { Steps } from './steps.tsx';
import { Result } from './result.tsx';
import { Input } from './input.tsx';
import { Button } from './ui/button.tsx';
import { memoAndTransformProps } from '../ui/react-helper.tsx';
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
} as const;

const createDefaultSteps = () => [
  {
    key: STEP.enterData,
    status: STEP_STATE.wait as ValueOf<typeof STEP_STATE>,
    icon: <IconUser />,
    translationKey: 'step_enterData'
  },
  {
    key: STEP.enterCode,
    status: STEP_STATE.wait as ValueOf<typeof STEP_STATE>,
    icon: <IconClipboardText />,
    translationKey: 'step_enterCode'
  },
  {
    key: STEP.completed,
    status: STEP_STATE.wait as ValueOf<typeof STEP_STATE>,
    icon: <IconMoodSmile />,
    translationKey: 'step_completed'
  }
];

type Step = ReturnType<typeof createDefaultSteps>[number];

const setStepError = (steps: Step[], key: string): Step[] =>
  steps.map(step => (step.key === key ? { ...step, status: STEP_STATE.error } : step));
const setStepSuccess = (steps: Step[], key: string): Step[] =>
  steps.map(step => (step.key === key ? { ...step, status: STEP_STATE.finish } : step));
const setStepProcess = (steps: Step[], key: string): Step[] =>
  steps.map(step => (step.key === key ? { ...step, status: STEP_STATE.process } : step));

type UserStepsFormProps<EnterData> = {
  title: string;
  enterDataFormDefaultValues: EnterData;
  renderEnterDataFormContent: (form: AnyAppForm) => ReactNode;
  enterDataFormButtonText: string;
  verificationMessageDisclaimer?: ReactNode | null;
  codeExpirationInMinutes: number;
  completedMessageTitle: string;
  completedMessageSubtitle: string;
  onEnterDataStart?: () => void;
  // Returns whether the data was accepted
  onEnterDataFinish: (data: EnterData, form: AnyAppForm) => Promise<boolean>;
  onEnterCodeFinish: (params: { verificationCode: string }) => Promise<void>;
};

function UserStepsForm<EnterData>({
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
}: UserStepsFormProps<EnterData>) {
  const { formatDuration } = useDateFormat();
  const { t } = useTranslation('userStepsForm');

  const [isLoading, setIsLoading] = useState(false);
  const [steps, setSteps] = useState<Step[]>(createDefaultSteps());
  const [currentStepKey, setCurrentStepKey] = useState(STEP.enterData);
  const [invalidVerificationCodes, setInvalidVerificationCodes] = useState<string[]>([]);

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

  const handleEnterDataFinish = async (data: EnterData) => {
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

  const handleEnterCodeFinish = async ({ verificationCode }: { verificationCode: string }) => {
    try {
      setIsLoading(true);
      await onEnterCodeFinish({ verificationCode });
      setCurrentStepKey(STEP.completed);
      setSteps(prev => setStepSuccess(prev, STEP.enterCode));
    } catch (error) {
      if ((error as { status?: number }).status === HTTP_STATUS.notFound) {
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
    window.location.href = routes.getDashboardUrl();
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
      className="p-0"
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

  const renderStepTitel = (step: Step) => (
    <span className={classNames('text-(length:--oma-font-size-sm)', { 'font-bold': currentStepKey === step.key })}>
      {t(step.translationKey)}
    </span>
  );

  const renderStepIcon = (step: Step) => (isLoading && currentStepKey === step.key ? <IconLoader2 spin /> : step.icon);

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

export default memoAndTransformProps(UserStepsForm, ({ onEnterDataStart, ...rest }) => ({
  onEnterDataStart: useStableCallback(onEnterDataStart),
  ...rest
})) as typeof UserStepsForm;
