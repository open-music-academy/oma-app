import Card from './card.tsx';
import { Button } from '../../components/ui/button.tsx';
import XarrowImport from 'react-xarrows';
import { useTranslation } from 'react-i18next';
import React, { useLayoutEffect, useRef, useState, useMemo } from 'react';
import type { SectionDisplayProps } from '../plugin-types.ts';
import type { KeyboardEvent, SVGProps } from 'react';
import type { MusicMappingContent, MusicMappingElement } from './music-mapping-info.tsx';

// The library is a CommonJS module, whose default export arrives wrapped in some environments
const Arrow = (XarrowImport as unknown as { default?: typeof XarrowImport }).default ?? XarrowImport;

type KeyPair = [questionKey: string, answerKey: string];

const ARROW_PROPS = {
  strokeWidth: 2.5,
  showHead: true,
  startAnchor: 'right',
  endAnchor: 'left'
} as const;

const getCardId = (key: string) => `card-${key}`;

// Fisher-Yates shuffle for unbiased randomization
function shuffleArray<T>(array: T[]): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export default function MusicMappingDisplay({ content }: SectionDisplayProps<MusicMappingContent>) {
  const { elements = [], answers = [] } = content ?? {};
  const { t } = useTranslation('benewagner/educandu-plugin-music-mapping');

  const [shuffledElements, setShuffledElements] = useState<MusicMappingElement[] | null>(null);
  const [userAnswers, setUserAnswers] = useState<KeyPair[]>([]);
  const arrowIdentifiers = useRef(new Set<string>()); // 'questionKey::answerKey'
  const drawNewArrowRef = useRef<{ question?: string; answer?: string }>({});
  const [selectedKeys, setSelectedKeys] = useState<{ question: string | null; answer: string | null }>({
    question: null,
    answer: null
  });

  const correctPairsRef = useRef<KeyPair[]>([]);
  const correctIdsRef = useRef(new Set<string>()); // 'questionKey::answerKey'
  const [isCheck, setIsCheck] = useState(false);

  // Build a map from element key to label for ARIA descriptions
  const elementLabelMap = useMemo(() => {
    const map = new Map<string, string>();
    (elements ?? []).forEach(el => {
      map.set(el.key, el.label || el.text || el.key);
    });
    return map;
  }, [elements]);

  const handleArrowClick = (qKey: string, aKey: string) => {
    const id = `${qKey}::${aKey}`;
    arrowIdentifiers.current.delete(id);
    setUserAnswers(prev => prev.filter(([q, a]) => !(q === qKey && a === aKey)));
    setIsCheck(false);
  };

  const renderArrows = () => {
    const getArrowColor = (qKey: string, aKey: string) => {
      if (!isCheck) {
        return '#c4c4c4';
      }
      const id = `${qKey}::${aKey}`;
      return correctIdsRef.current.has(id) ? '#4CAF50' : '#E57373';
    };

    const isUserAnswer = (qKey: string, aKey: string) => arrowIdentifiers.current.has(`${qKey}::${aKey}`);

    const hitAreaProps = (q: string, a: string): SVGProps<SVGPathElement> => ({
      'onClick': () => handleArrowClick(q, a),
      'onKeyDown': (e: KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleArrowClick(q, a);
        }
      },
      'style': { cursor: 'pointer', pointerEvents: 'auto' },
      'className': 'outline-none focus:[outline:2px_solid_#E57373] active:[outline:2px_solid_#E57373]',
      'tabIndex': 0,
      'role': 'button',
      'aria-label': t('ariaConnectionRemove', {
        question: elementLabelMap.get(q),
        answer: elementLabelMap.get(a)
      })
    });

    return (
      <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
        {userAnswers.map(([q, a]) => (
          <React.Fragment key={`ua-${q}-${a}`}>
            {/* Invisible hit area with larger stroke width */}
            <Arrow
              start={getCardId(q)}
              end={getCardId(a)}
              color="transparent"
              strokeWidth={20}
              showHead={false}
              startAnchor="right"
              endAnchor="left"
              passProps={hitAreaProps(q, a)}
            />
            {/* Visible arrow */}
            <Arrow
              start={getCardId(q)}
              end={getCardId(a)}
              color={getArrowColor(q, a)}
              {...ARROW_PROPS}
              passProps={{ style: { pointerEvents: 'none' } }}
            />
          </React.Fragment>
        ))}
        {isCheck
          ? correctPairsRef.current.map(([q, a]) =>
              isUserAnswer(q, a) ? null : (
                <Arrow key={`ca-${q}-${a}`} start={getCardId(q)} end={getCardId(a)} color="#2196F3" {...ARROW_PROPS} />
              )
            )
          : null}
      </div>
    );
  };

  const handleCardClick = (elem: MusicMappingElement) => {
    const oldQ = drawNewArrowRef.current.question;
    const oldA = drawNewArrowRef.current.answer;

    if (elem.type === 'question') {
      // Clicking the same question again deselects it
      if (oldQ === elem.key) {
        delete drawNewArrowRef.current.question;
        setSelectedKeys(prev => ({ ...prev, question: null }));
        setIsCheck(false);
        return;
      }

      drawNewArrowRef.current.question = elem.key;

      if (oldA) {
        const id = `${elem.key}::${oldA}`;
        if (!arrowIdentifiers.current.has(id)) {
          arrowIdentifiers.current.add(id);
          setUserAnswers(prev => [...prev, [elem.key, oldA]]);
        } else {
          arrowIdentifiers.current.delete(id);
          setUserAnswers(prev => prev.filter(([q, a]) => !(q === elem.key && a === oldA)));
        }
        drawNewArrowRef.current = {};
        setSelectedKeys({ question: null, answer: null });
      } else {
        setSelectedKeys(prev => ({ ...prev, question: elem.key }));
      }
    } else {
      // Clicking the same answer again deselects it
      if (oldA === elem.key) {
        delete drawNewArrowRef.current.answer;
        setSelectedKeys(prev => ({ ...prev, answer: null }));
        setIsCheck(false);
        return;
      }

      drawNewArrowRef.current.answer = elem.key;

      if (oldQ) {
        const id = `${oldQ}::${elem.key}`;
        if (!arrowIdentifiers.current.has(id)) {
          arrowIdentifiers.current.add(id);
          setUserAnswers(prev => [...prev, [oldQ, elem.key]]);
        } else {
          arrowIdentifiers.current.delete(id);
          setUserAnswers(prev => prev.filter(([q, a]) => !(q === oldQ && a === elem.key)));
        }
        drawNewArrowRef.current = {};
        setSelectedKeys({ question: null, answer: null });
      } else {
        setSelectedKeys(prev => ({ ...prev, answer: elem.key }));
      }
    }

    setIsCheck(false);
  };

  useLayoutEffect(() => {
    const elems = shuffleArray(elements);

    // Baue die Menge korrekter Paare aus Question.answers (Antwort-KEYS) und answers (Key→Label)
    const answerKeySet = new Set((answers ?? []).map(a => a?.[0]));
    const pairs: KeyPair[] = [];
    const idSet = new Set<string>();

    elems
      .filter(el => el?.type === 'question')
      .forEach(el => {
        const qKey = el.key;
        (el.answers ?? [])
          .filter(aKey => aKey && answerKeySet.has(aKey))
          .forEach(aKey => {
            pairs.push([qKey, aKey]);
            idSet.add(`${qKey}::${aKey}`);
          });
      });

    correctPairsRef.current = pairs;
    correctIdsRef.current = idSet;
    setShuffledElements(elems);
  }, [elements, answers]);

  if (!shuffledElements) {
    return null;
  }

  const questions = shuffledElements.filter(el => el.type === 'question');
  const questionCount = questions.length;
  const isSingleQuestion = questionCount <= 1;
  const hasQuestionWithoutAnswer = questions.some(el => !el.answers || el.answers.length === 0);

  // Build media number map: assign sequential numbers to all audio and video cards
  const mediaNumberMap = new Map<string, number>();
  let mediaCounter = 1;
  shuffledElements.forEach(el => {
    if (el.cardType === 'audio' || el.cardType === 'video') {
      mediaNumberMap.set(el.key, mediaCounter);
      mediaCounter += 1;
    }
  });

  return (
    <div className="w-full" role="region" aria-label={t('ariaExerciseRegion')}>
      <div
        style={{
          display: 'flex',
          flexDirection: 'row',
          justifyContent: 'space-between',
          width: '100%',
          position: 'relative'
        }}
      >
        <div
          style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}
          role="group"
          aria-label={t('ariaQuestionsRegion')}
        >
          {shuffledElements.map(el =>
            el.type === 'question' ? (
              <Card
                key={el.key}
                elem={el}
                mediaNumber={mediaNumberMap.get(el.key)}
                onClick={() => handleCardClick(el)}
                isSelected={selectedKeys.question === el.key}
              />
            ) : null
          )}
        </div>

        <div
          style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}
          role="group"
          aria-label={t('ariaAnswersRegion')}
        >
          {shuffledElements.map(el =>
            el.type === 'answer' ? (
              <Card
                key={el.key}
                elem={el}
                mediaNumber={mediaNumberMap.get(el.key)}
                onClick={() => handleCardClick(el)}
                isSelected={selectedKeys.answer === el.key}
              />
            ) : null
          )}
        </div>

        {renderArrows()}
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1.5rem' }}>
        <Button
          variant="outline"
          disabled={isSingleQuestion || hasQuestionWithoutAnswer}
          onClick={() => setIsCheck(prev => !prev)}
        >
          {t('check')}
        </Button>
        <Button
          variant="outline"
          disabled={isSingleQuestion || hasQuestionWithoutAnswer}
          onClick={() => {
            arrowIdentifiers.current.clear();
            drawNewArrowRef.current = {};
            setSelectedKeys({ question: null, answer: null });
            setUserAnswers([]);
            setIsCheck(false);
          }}
        >
          {t('reset')}
        </Button>
      </div>
    </div>
  );
}
