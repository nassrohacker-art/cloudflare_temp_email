import { Context } from 'hono';

import { newAddress } from '../common';
import { HonoCustomType } from '../types';
import { getDefaultDomains, getDomains, includesDomain } from '../utils';

/**
 * Create the default mailbox for a newly registered user and bind it to the
 * user, so mail sent to name@email2pas.cv lands in the user's inbox.
 *
 * Registration used to create only the user account: incoming mail was still
 * stored in raw_mails, but the inbox query joins users_address, so the user
 * never saw it. The mailbox name comes from the account email (the part
 * before "@"); the domain is the account email's domain when it is one of
 * the configured domains, otherwise the first default domain.
 *
 * The normal address-creation checks still apply (reserved names such as
 * admin/support/abuse are rejected, the name must be free), and a failure
 * never breaks registration: this returns null and the caller continues.
 */
export const createDefaultMailboxForUser = async (
  c: Context<HonoCustomType>, userId: number, userEmail: string
): Promise<string | null> => {
  try {
    const existing = await c.env.DB.prepare(
      `SELECT a.name AS name FROM users_address ua
      JOIN address a ON a.id = ua.address_id
      WHERE ua.user_id = ? LIMIT 1`
    ).bind(userId).first<string>("name");
    if (existing) {
      return existing;
    }
    const atIndex = userEmail.lastIndexOf("@");
    if (atIndex <= 0) {
      return null;
    }
    const mailboxName = userEmail.slice(0, atIndex).trim().toLowerCase();
    const emailDomain = userEmail.slice(atIndex + 1).trim().toLowerCase();
    if (!mailboxName || !emailDomain) {
      return null;
    }
    const domain = includesDomain(getDomains(c), emailDomain)
      ? emailDomain
      : getDefaultDomains(c)[0];
    if (!domain) {
      return null;
    }
    const { address, address_id } = await newAddress(c, {
      name: mailboxName,
      domain,
      enablePrefix: false,
      checkLengthByConfig: true,
      sourceMeta: "register",
    });
    await c.env.DB.prepare(
      `INSERT INTO users_address (user_id, address_id) VALUES (?, ?)`
    ).bind(userId, address_id).run();
    return address;
  } catch (e) {
    console.warn(`Failed to create default mailbox for user ${userId}:`, e);
    return null;
  }
};

/**
 * Make sure a registered user has a mailbox, creating and binding the
 * default one when the user has none (e.g. accounts registered before
 * registration started creating one). Only ever touches the signed-in user's
 * own account and mailbox.
 */
export const ensureDefaultMailboxForUser = async (
  c: Context<HonoCustomType>, userId: number
): Promise<string | null> => {
  const existing = await c.env.DB.prepare(
    `SELECT a.name AS name FROM users_address ua
    JOIN address a ON a.id = ua.address_id
    WHERE ua.user_id = ? LIMIT 1`
  ).bind(userId).first<string>("name");
  if (existing) {
    return existing;
  }
  const userEmail = await c.env.DB.prepare(
    `SELECT user_email FROM users WHERE id = ?`
  ).bind(userId).first<string>("user_email");
  if (!userEmail) {
    return null;
  }
  return createDefaultMailboxForUser(c, userId, userEmail);
};
