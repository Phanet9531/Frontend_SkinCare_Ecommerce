import { QRCodeSVG } from 'qrcode.react';
import { useTranslation } from '../../i18n/LanguageContext';
import { adminChatUrl, adminTelegram } from '../../utils/support';

export default function TelegramQR() {
  const { t } = useTranslation();
  return (
    <div className="relative mx-auto my-3 w-fit rounded-2xl bg-white shadow-xs">
      <QRCodeSVG value={adminChatUrl} size={185} level="H" marginSize={4}
        title={`${t('support.scan')} · @${adminTelegram}`} />
      <svg aria-hidden="true" viewBox="0 0 32 32" width="32" height="32"
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        <circle cx="16" cy="16" r="15" fill="black" stroke="white" strokeWidth="2" />
        <path fill="white" d="M6.7 15.5 24 8.8q1.6-.6 1.2 1.4L22.4 23q-.3 1.4-1.7.5l-6-4.5q-.8-.6.1-1.5l6.1-5.6-8.7 5.4q-.6.4-1.5.1l-4-1.2q-.9-.3 0-.7Z" />
      </svg>
    </div>
  );
}
