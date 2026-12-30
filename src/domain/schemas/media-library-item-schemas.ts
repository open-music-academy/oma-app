import * as z from 'zod';
import spdxLicenseList from 'spdx-license-list';
import { MAX_SEARCH_QUERY_LENGTH } from '../constants.ts';
import { maxMediaLibraryItemShortDescriptionLength } from '../validation-constants.ts';
import { boolStringSchema, commonMediaItemProperties, idOrKeySchema, lowerCaseStringSchema } from './shared-schemas.ts';

const licenseSchema = z.enum(Object.keys(spdxLicenseList));

const mediaLibraryItemMetadataProperties = {
  shortDescription: z.string().max(maxMediaLibraryItemShortDescriptionLength),
  languages: z.array(lowerCaseStringSchema),
  allRightsReserved: z.boolean(),
  licenses: z.array(licenseSchema),
  tags: z.array(z.string().min(1)).min(1)
};

function createSchemaWithLicenses<Shape extends typeof mediaLibraryItemMetadataProperties & z.ZodRawShape>(
  properties: Shape
) {
  const hasLicensesOrAllRightsReserved = (item: unknown) => {
    const { allRightsReserved, licenses } = item as { allRightsReserved: boolean; licenses: string[] };
    return allRightsReserved === !licenses.length;
  };
  return z.strictObject(properties).refine(hasLicensesOrAllRightsReserved, {
    path: ['licenses'],
    error: 'Licenses are required, unless all rights are reserved'
  });
}

export const mediaLibraryItemDbSchema = createSchemaWithLicenses({
  ...commonMediaItemProperties,
  ...mediaLibraryItemMetadataProperties,
  searchTokens: z.array(z.string().min(1)).min(1),
  updatedOn: z.date(),
  updatedBy: idOrKeySchema
});

export const mediaLibraryItemMetadataUpdateDbSchema = createSchemaWithLicenses({
  ...mediaLibraryItemMetadataProperties,
  searchTokens: z.array(z.string().min(1)).min(1),
  updatedOn: z.date(),
  updatedBy: idOrKeySchema
});

export const mediaLibraryItemMetadataBodySchema = createSchemaWithLicenses({
  ...mediaLibraryItemMetadataProperties
});

export const mediaLibraryItemIdParamsSchema = z.strictObject({
  mediaLibraryItemId: idOrKeySchema
});

export const mediaLibraryItemNameParamsSchema = z.strictObject({
  mediaLibraryItemName: z.string().min(1)
});

export const mediaLibraryTagSearchQuerySchema = z.strictObject({
  query: z.string().min(1)
});

export const mediaLibrarySearchQuerySchema = z.strictObject({
  query: z.string().max(MAX_SEARCH_QUERY_LENGTH),
  resourceTypes: z.string().min(1)
});

export const mediaLibraryItemsFromTrashQuerySchema = z.strictObject({
  fromTrash: boolStringSchema
});

export const mediaLibraryFindParamsSchema = z.strictObject({
  url: z.string().min(1)
});

export type DbMediaLibraryItem = z.infer<typeof mediaLibraryItemDbSchema>;
export type DbMediaLibraryItemMetadata = z.infer<typeof mediaLibraryItemMetadataUpdateDbSchema>;
