import dayjs from 'dayjs';
import Logger from '../common/logger.ts';
import uniqueId from '../utils/unique-id.ts';
import ContactRequestStore from '../stores/contact-request-store.ts';
import { CONTACT_REQUEST_EXPIRATION_IN_DAYS } from '../domain/constants.ts';

const logger = new Logger(import.meta.url);

class ContactRequestService {
  static dependencies = [ContactRequestStore];

  contactRequestStore: ContactRequestStore;

  constructor(contactRequestStore: ContactRequestStore) {
    this.contactRequestStore = contactRequestStore;
  }

  getContactRequestFromUserToUser({ fromUserId, toUserId }: { fromUserId: string; toUserId: string }) {
    return this.contactRequestStore.getContactRequestFromUserToUser({ fromUserId, toUserId });
  }

  async createContactRequest({
    fromUserId,
    toUserId,
    contactEmailAddress
  }: {
    fromUserId: string;
    toUserId: string;
    contactEmailAddress: string;
  }) {
    const existingContactRequest = await this.contactRequestStore.getContactRequestFromUserToUser({
      fromUserId,
      toUserId
    });
    if (existingContactRequest) {
      throw new Error(`Contact request from user ${fromUserId} to user ${toUserId} already exists!`);
    }

    const now = new Date();
    const contactRequest = {
      _id: uniqueId.create(),
      fromUserId,
      toUserId,
      contactEmailAddress,
      createdOn: now,
      expiresOn: dayjs(now).add(CONTACT_REQUEST_EXPIRATION_IN_DAYS, 'days').toDate()
    };

    logger.info(`Creating new contact request with _id ${contactRequest._id} `);

    await this.contactRequestStore.saveContactRequest(contactRequest);

    return contactRequest;
  }
}

export default ContactRequestService;
