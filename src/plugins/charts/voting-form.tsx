import { useTranslation } from 'react-i18next';
import React, { useState, useEffect } from 'react';
import { Checkbox } from '../../components/checkbox.tsx';
import { Radio } from '../../components/radio.tsx';
import { Alert } from '../../components/alert.tsx';
import { useUser } from '../../components/user-context.tsx';
import type { RadioChangeEvent } from '../../components/radio.tsx';
import type { SectionDisplayProps } from '../plugin-types.ts';
import type { VotingContent, VotingInput } from './charts-info.tsx';

type VotingFormProps = Pick<
  SectionDisplayProps<VotingContent, VotingInput>,
  'content' | 'input' | 'canModifyInput' | 'onInputChanged'
>;

export default function VotingForm({ content, input, canModifyInput, onInputChanged }: VotingFormProps) {
  const { t } = useTranslation('musikisum/educandu-plugin-charts');
  const user = useUser();
  const savedData = input?.data?.[content.votingId] || {};
  const hasVoteData = Object.keys(savedData).length > 0;
  const isOwner = user?._id && user._id === content.ownerUserId;
  const ownerExcluded = isOwner && content.ownerVotes === false;
  const storageKey = user?._id ? `ep-charts-vote-${user._id}-${content.votingId}` : null;
  const submittedFlagKey = user?._id ? `ep-charts-submitted-${user._id}-${content.votingId}` : null;

  const [localVotes, setLocalVotes] = useState(savedData);
  const [hasBeenSubmitted, setHasBeenSubmitted] = useState(() => {
    if (!submittedFlagKey) {
      return false;
    }
    try {
      return !!window.sessionStorage.getItem(submittedFlagKey);
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const votes = input?.data?.[content.votingId];
    if (votes && typeof votes === 'object' && Object.keys(votes).length > 0) {
      setLocalVotes(votes);
      return;
    }
    if (!storageKey || !canModifyInput || hasBeenSubmitted) {
      return;
    }
    try {
      const stored = window.localStorage.getItem(storageKey);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
          setLocalVotes(parsed);
          if (onInputChanged) {
            onInputChanged({ [content.votingId]: parsed });
          }
        }
      }
    } catch {
      // storage unavailable
    }
  }, [input, content.votingId, storageKey, onInputChanged, canModifyInput, hasBeenSubmitted]);

  useEffect(() => {
    if (!storageKey) {
      return;
    }
    if (!content.isLocked && canModifyInput && !hasBeenSubmitted) {
      return;
    }
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      // storage unavailable
    }
  }, [content.isLocked, canModifyInput, storageKey, hasBeenSubmitted]);

  useEffect(() => {
    if (hasBeenSubmitted || !submittedFlagKey) {
      return;
    }
    if (!canModifyInput && hasVoteData) {
      setHasBeenSubmitted(true);
      try {
        window.sessionStorage.setItem(submittedFlagKey, '1');
      } catch {
        // storage unavailable
      }
    }
  }, [canModifyInput, hasVoteData, submittedFlagKey, hasBeenSubmitted]);

  if (content.isLocked) {
    return <Alert type="info" showIcon message={t('votingWasClosed')} />;
  }

  if (hasBeenSubmitted || (!canModifyInput && hasVoteData)) {
    const displayData = hasVoteData ? savedData : localVotes;
    return (
      <div className="inline-flex flex-col gap-6" style={{ width: '100%' }}>
        <Alert type="success" showIcon message={t('votingSubmittedHint')} />
        {content.questions.map(question => (
          <div key={question.key}>
            <div className="mb-[6px] font-bold">{question.text}</div>
            {(question.multipleChoice ?? false) ? (
              <Checkbox.Group value={(displayData[question.key] as string[]) || []} disabled>
                <div className="inline-flex flex-col gap-2">
                  {question.options.map(option => (
                    <Checkbox key={option.key} value={option.key}>
                      {option.text}
                    </Checkbox>
                  ))}
                </div>
              </Checkbox.Group>
            ) : (
              <Radio.Group value={(displayData[question.key] as string) || null} disabled>
                <div className="inline-flex flex-col gap-2">
                  {question.options.map(option => (
                    <Radio key={option.key} value={option.key}>
                      {option.text}
                    </Radio>
                  ))}
                </div>
              </Radio.Group>
            )}
          </div>
        ))}
      </div>
    );
  }

  if (!canModifyInput) {
    return <Alert type="warning" showIcon message={t('votingNotAvailable')} />;
  }

  if (ownerExcluded) {
    return <Alert type="info" showIcon message={t('votingOwnerExcluded')} />;
  }

  const handleVote = (questionKey: string, optionKey: string) => {
    if (content.isLocked) {
      return;
    }
    const newVotes = { ...localVotes, [questionKey]: optionKey };
    setLocalVotes(newVotes);
    onInputChanged({ [content.votingId]: newVotes });
    if (storageKey) {
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(newVotes));
      } catch {
        // storage unavailable
      }
    }
  };

  const handleCheckboxVote = (questionKey: string, checkedValues: string[]) => {
    if (content.isLocked) {
      return;
    }
    const newVotes = { ...localVotes, [questionKey]: checkedValues };
    setLocalVotes(newVotes);
    onInputChanged({ [content.votingId]: newVotes });
    if (storageKey) {
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(newVotes));
      } catch {
        // storage unavailable
      }
    }
  };

  return (
    <div className="inline-flex flex-col gap-6" style={{ width: '100%' }}>
      {content.questions.map(question => {
        const isMultiple = question.multipleChoice ?? false;
        const currentValues = (localVotes[question.key] || []) as string[];
        const maxReached =
          isMultiple && typeof question.maxSelections === 'number' && currentValues.length >= question.maxSelections;

        return (
          <div key={question.key}>
            <div className="mb-[6px] font-bold">{question.text}</div>
            {isMultiple ? (
              <Checkbox.Group
                value={currentValues}
                onChange={values => handleCheckboxVote(question.key, values as string[])}
              >
                <div className="inline-flex flex-col gap-2">
                  {question.options.map(option => (
                    <Checkbox
                      key={option.key}
                      value={option.key}
                      disabled={maxReached && !currentValues.includes(option.key)}
                    >
                      {option.text}
                    </Checkbox>
                  ))}
                </div>
              </Checkbox.Group>
            ) : (
              <Radio.Group
                value={(localVotes[question.key] as string) || null}
                onChange={(e: RadioChangeEvent<string>) => handleVote(question.key, e.target.value)}
              >
                <div className="inline-flex flex-col gap-2">
                  {question.options.map(option => (
                    <Radio key={option.key} value={option.key}>
                      {option.text}
                    </Radio>
                  ))}
                </div>
              </Radio.Group>
            )}
          </div>
        );
      })}
    </div>
  );
}
