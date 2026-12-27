// Keep the floating chat and the Contact page pointed at the same account.
const handle = import.meta.env.VITE_ADMIN_TELEGRAM?.trim().replace(/^@/, '');
export const adminTelegram = /^[a-zA-Z0-9_]+$/.test(handle || '') ? handle : 'Phanet_3';
export const adminChatUrl = 'https://t.me/' + adminTelegram;
