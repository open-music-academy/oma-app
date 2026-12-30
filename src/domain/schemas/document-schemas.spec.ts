import { validate } from '../validation.ts';
import { describe, expect, it } from 'vitest';
import uniqueId from '../../utils/unique-id.ts';
import { documentSectionDBSchema } from './document-schemas.ts';

describe('documentSectionDBSchema', () => {
  const validSection = {
    revision: uniqueId.create(),
    key: uniqueId.create(),
    deletedOn: new Date(),
    deletedBy: uniqueId.create(),
    deletedBecause: 'Some reason',
    type: 'plugin-type',
    content: null
  };
  const testCases = [
    { description: 'when valid section', section: validSection, shouldSucceed: true },
    {
      description: 'when invalid due to no key is provided',
      section: () => {
        const invalidSection: Partial<typeof validSection> = { ...validSection };
        delete invalidSection.key;
        return invalidSection;
      },
      shouldSucceed: false
    },
    {
      description: 'when invalid due to an invalid key is provided',
      section: () => {
        const invalidSection: Partial<typeof validSection> = { ...validSection };
        invalidSection.key = 'invalid key';
        return invalidSection;
      },
      shouldSucceed: false
    },
    {
      description: 'when invalid due to no revision is provided',
      section: () => {
        const invalidSection: Partial<typeof validSection> = { ...validSection };
        delete invalidSection.revision;
        return invalidSection;
      },
      shouldSucceed: false
    },
    {
      description: 'when invalid due to an invalid revision is provided',
      section: () => {
        const invalidSection: Partial<typeof validSection> = { ...validSection };
        invalidSection.revision = 'invalid revision key';
        return invalidSection;
      },
      shouldSucceed: false
    },
    {
      description: 'when invalid due to no type is provided',
      section: () => {
        const invalidSection: Partial<typeof validSection> = { ...validSection };
        delete invalidSection.type;
        return invalidSection;
      },
      shouldSucceed: false
    },
    {
      description: 'when invalid due to invalid date on deletedOn',
      section: () => {
        const invalidSection: Partial<typeof validSection> = { ...validSection };
        invalidSection.deletedOn = 'not a date' as never;
        return invalidSection;
      },
      shouldSucceed: false
    },
    {
      description: 'when invalid due to invalid user id on deletedBy',
      section: () => {
        const invalidSection: Partial<typeof validSection> = { ...validSection };
        invalidSection.deletedBy = 'not a user id';
        return invalidSection;
      },
      shouldSucceed: false
    }
  ];

  testCases.forEach(({ description, section, shouldSucceed }) => {
    describe(description, () => {
      it(`should ${shouldSucceed ? 'not throw' : 'throw'}`, () => {
        if (shouldSucceed) {
          expect(() => validate(section, documentSectionDBSchema)).not.toThrow();
        } else {
          expect(() => validate(section, documentSectionDBSchema)).toThrow();
        }
      });
    });
  });
});
