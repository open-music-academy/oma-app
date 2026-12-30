import React from 'react';
import { Checkbox } from '../../../components/checkbox.tsx';
import { InputNumber } from '../../../components/input-number.tsx';
import { useTranslation } from 'react-i18next';
import type { ProgressionModelsContent } from '../progression-models-info.tsx';
import type { FlagProperty, ModelTemplate, NumberProperty } from '../progression-models-types.ts';

type ModelPropertiesProps = {
  index: number;
  modelTemplates: ModelTemplate[];
  updateContent: (newContentValues: Partial<ProgressionModelsContent>) => void;
};

function ModelProperties({ index, modelTemplates, updateContent }: ModelPropertiesProps) {
  const { t } = useTranslation('musikisum/educandu-plugin-progression-models');
  const modelTemplate = modelTemplates[index];
  const properties = Object.entries(modelTemplate.addProps ?? {}) as [string, FlagProperty | NumberProperty][];

  const handleValueChange = (property: FlagProperty | NumberProperty, value: boolean | number | null) => {
    property[0] = value as boolean | number;
    updateContent({ modelTemplates });
  };

  return (
    <div>
      {properties.map(([key, property]) => {
        if (typeof property[0] === 'boolean') {
          return (
            <div key={key}>
              <Checkbox
                className="mt-[10px] min-w-[100px]"
                checked={property[0]}
                disabled={property[1] as boolean}
                onChange={event => handleValueChange(property, event.target.checked)}
              >
                {t(key)}
              </Checkbox>
            </div>
          );
        }
        return (
          <div key={key} className="mt-1.5">
            <span>{t(key)}</span>
            <InputNumber
              className="mt-[10px] min-w-[100px]"
              min={1}
              max={property[1] as number}
              value={property[0]}
              disabled={property[2]}
              onChange={value => handleValueChange(property, value)}
            />
          </div>
        );
      })}
    </div>
  );
}

export default ModelProperties;
