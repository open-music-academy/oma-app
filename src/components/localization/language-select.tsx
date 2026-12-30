import { firstBy as by } from 'thenby';
import { Select, type SelectProps } from '../select.tsx';
import { useLocale } from '../locale-context.tsx';
import React, { useState, useEffect } from 'react';
import { useService } from '../container-context.ts';
import LanguageDataProvider, { type LanguageData } from '../../localization/language-data-provider.ts';

const Option = Select.Option;

type LanguageSelectProps = Omit<SelectProps, 'onChange'> & {
  // The language's code, or the codes with `multi`
  // biome-ignore lint/suspicious/noExplicitAny: see above
  onChange?: (value: any) => void;
  languages?: string[] | null;
  multi?: boolean;
};

function LanguageSelect({ multi = false, languages = null, ...rest }: LanguageSelectProps) {
  const { uiLanguage } = useLocale();
  const [languageList, setLanguageList] = useState<LanguageData[]>([]);
  const languageDataProvider = useService(LanguageDataProvider);

  useEffect(() => {
    const allData = languageDataProvider.getAllLanguageData(uiLanguage);
    const relevantLanguages = Object.values(allData)
      .filter(({ code }) => !languages || languages.includes(code))
      .sort(by(x => x.name, { ignoreCase: true }));

    setLanguageList(relevantLanguages);
  }, [languageDataProvider, uiLanguage, languages]);

  return (
    <Select
      showSearch
      autoComplete="none"
      optionFilterProp="title"
      style={{ width: '100%' }}
      mode={multi ? 'multiple' : null}
      {...rest}
    >
      {languageList.map(ln => (
        <Option key={ln.code} value={ln.code} title={ln.name}>
          <span>
            {ln.name} ({ln.code})
          </span>
        </Option>
      ))}
    </Select>
  );
}

export default LanguageSelect;
