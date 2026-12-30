import modelTemplates from './model-templates.ts';
import cloneDeep from '../../utils/clone-deep.js';
import { getDefaultContent } from './default-content.ts';
import type { ModelTemplate } from './progression-models-types.ts';
import type { ProgressionModelsContent } from './progression-models-info.tsx';

// Update model templates with new properties
const updateModelTemplates = (dbContentModelTemplates: ModelTemplate[]) => {
  return dbContentModelTemplates.map(dbClonedContentTemplate => {
    const newTemplate = modelTemplates.getModelTemplate(dbClonedContentTemplate.name);

    const newProps: Record<string, unknown> = newTemplate.addProps;
    const dbProps: Record<string, unknown> = dbClonedContentTemplate.addProps;

    // Delete obsolete props from dbClonedContentTemplate addProps
    const keptProps = Object.fromEntries(Object.entries(dbProps).filter(([key]) => key in newProps));

    // Merge dbClonedContentTemplate addProps with new addProps
    dbClonedContentTemplate.addProps = {
      ...keptProps,
      ...Object.fromEntries(Object.entries(newProps).filter(([key]) => !(key in keptProps)))
    } as ModelTemplate['addProps'];

    return dbClonedContentTemplate;
  });
};

// Validate content after updates
const validateContentAfterUpdates = (dbContent: ProgressionModelsContent): Required<ProgressionModelsContent> => {
  const updatedContent: Record<string, unknown> = getDefaultContent();
  const dbClonedContent = cloneDeep(dbContent) as Record<string, unknown>;
  for (const key in updatedContent) {
    if (key !== 'modelTemplates') {
      if (!Object.hasOwn(dbClonedContent, key)) {
        dbClonedContent[key] = updatedContent[key];
      }
    }
  }
  for (const key in dbClonedContent) {
    if (key !== 'modelTemplates') {
      if (!Object.hasOwn(updatedContent, key)) {
        delete dbClonedContent[key];
      }
    }
  }
  const updatedModelTemplates = updateModelTemplates(dbClonedContent.modelTemplates as ModelTemplate[]);
  dbClonedContent.modelTemplates = updatedModelTemplates;
  return dbClonedContent as Required<ProgressionModelsContent>;
};

const UpdateValidator = {
  validateContentAfterUpdates
};

export default UpdateValidator;
