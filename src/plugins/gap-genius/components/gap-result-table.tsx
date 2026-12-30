import { Switch } from '../../../components/switch.tsx';
import React, { useState } from 'react';
import CheckIcon from '../images/check.tsx';
import CrossIcon from '../images/cross.tsx';
import { useTranslation } from 'react-i18next';
import { IconEye, IconEyeOff } from '../../../components/icons/icons.tsx';
import type { GapResult, GapTester } from '../gap-manager.ts';

function GapResultTable({ tester, results }: { tester: GapTester; results: GapResult[] }) {
  const { t } = useTranslation('musikisum/educandu-plugin-gap-genius');

  const [hideResult, setHideResult] = useState(true);

  const tableRed = {
    backgroundColor: 'rgba(255, 161, 161, 0.5)'
  };
  const tableGreen = {
    backgroundColor: 'rgba(222, 233, 191, 0.5)'
  };
  const tableYellow = {
    backgroundColor: 'rgba(249, 236, 185, 0.5)'
  };

  const evaluatColor = (result: NonNullable<GapResult>) => {
    if (result.isRight && result.match === result.input) {
      return tableGreen;
    } else if (result.isRight) {
      return tableYellow;
    }
    return tableRed;
  };

  return (
    <table className="w-full">
      <thead>
        <tr style={{ backgroundColor: '#6d8bb1', color: 'white' }}>
          <th scope="col" className="w-[33%] px-1.5 py-0.5 text-left [border-bottom:1px_solid_gray]">
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              {t('searchTerm')}
              <Switch
                checked={hideResult}
                onChange={() => setHideResult(!hideResult)}
                checkedChildren={<IconEye />}
                unCheckedChildren={<IconEyeOff />}
              />
            </div>
          </th>
          <th scope="col" className="w-[33%] px-1.5 py-0.5 text-left [border-bottom:1px_solid_gray]">
            {t('yourInput')}
          </th>
          <th scope="col" className="w-[33%] px-1.5 py-0.5 text-left [border-bottom:1px_solid_gray]">
            {t('yourResult')}
          </th>
        </tr>
      </thead>
      <tbody>
        {results.map((result, index) => {
          if (result) {
            return (
              <tr key={index} style={evaluatColor(result)}>
                <td className="px-1.5 py-0.5">{hideResult ? '' : tester[index].expression}</td>
                <td className="px-1.5 py-0.5">{result.input}</td>
                {result.isRight ? (
                  <td className="flex items-center gap-3 px-1.5 py-0.5">
                    <div>{`${t('checkText')} `}</div>
                    <CheckIcon />
                  </td>
                ) : null}
                {!result.isRight ? (
                  <td className="flex items-center gap-3 px-1.5 py-0.5">
                    <div>{`${t('crossText')} `}</div>
                    <CrossIcon />
                  </td>
                ) : null}
              </tr>
            );
          }
          return (
            <tr key={index} style={tableRed}>
              <td className="px-1.5 py-0.5">{hideResult ? '' : tester[index].expression}</td>
              <td className="px-1.5 py-0.5">{tester[index].gapInput}</td>
              <td className="flex items-center gap-3 px-1.5 py-0.5">
                <div>{`${t('crossText')} `}</div>
                <CrossIcon />
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export default GapResultTable;
