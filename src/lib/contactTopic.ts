/** Names the project or service a message is about in the address of the contact page. */
export const CONTACT_TOPIC_PARAM = 'par';

/** The contact page for someone who has just looked at this project or service. */
export const contactsAbout = (slug: string) => `/contacts?${CONTACT_TOPIC_PARAM}=${slug}`;
