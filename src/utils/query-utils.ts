import escapeStringRegexp from 'escape-string-regexp';
import type { Filter } from 'mongodb';
import { tokenizeForSearch } from './string-utils.ts';
import { PARTIAL_SEARCH_THRESHOLD } from '../domain/constants.ts';

const createTokenSearchRegex = (token: string) => {
  const escapedToken = escapeStringRegexp(token);
  const needsExactMatch = token.length < PARTIAL_SEARCH_THRESHOLD;
  const regexString = needsExactMatch ? `^${escapedToken}$` : `.*${escapedToken}.*`;
  return { $regex: regexString, $options: 'i' };
};

export function combineQueryConditions<T>(
  operator: '$and' | '$or',
  conditions: Filter<T>[],
  allowEmpty?: false
): Filter<T>;
export function combineQueryConditions<T>(
  operator: '$and' | '$or',
  conditions: Filter<T>[],
  allowEmpty: boolean
): Filter<T> | null;
export function combineQueryConditions<T>(operator: '$and' | '$or', conditions: Filter<T>[], allowEmpty = false) {
  switch (conditions.length) {
    case 0:
      if (!allowEmpty) {
        throw new Error('Empty query conditions are not allowed');
      }
      return null;
    case 1:
      return conditions[0];
    default:
      return { [operator]: conditions } as Filter<T>;
  }
}

export function createTextSearchQuery(searchExpression: string | null | undefined, key: string) {
  const { positiveTokens, negativeTokens } = tokenizeForSearch(searchExpression);

  const queryConditions = positiveTokens.size
    ? [
        ...[...positiveTokens].map(token => ({ [key]: createTokenSearchRegex(token) })),
        ...[...negativeTokens].map(token => ({ [key]: { $not: createTokenSearchRegex(token) } }))
      ]
    : [];

  const query = combineQueryConditions('$and', queryConditions, true);

  return {
    isValid: !!query,
    query,
    positiveTokens,
    negativeTokens
  };
}

export function createTagsPipelineQuery(searchString = '', tagsKey = 'tags') {
  if (!searchString) {
    return {
      isValid: false,
      query: null
    };
  }

  return {
    isValid: true,
    query: [
      { $unwind: `$${tagsKey}` },
      { $match: { [tagsKey]: { $regex: `.*${escapeStringRegexp(searchString)}.*`, $options: 'i' } } },
      { $group: { _id: null, uniqueTags: { $push: `$${tagsKey}` } } },
      {
        $project: {
          _id: 0,
          uniqueTags: {
            $reduce: {
              input: '$uniqueTags',
              initialValue: [],
              in: {
                $let: {
                  vars: { elem: { $concatArrays: [['$$this'], '$$value'] } },
                  in: { $setUnion: '$$elem' }
                }
              }
            }
          }
        }
      }
    ]
  };
}
