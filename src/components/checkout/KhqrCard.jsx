import { QRCodeSVG } from 'qrcode.react';
import { Check, UserRound } from 'lucide-react';
import { useTranslation } from '../../i18n/LanguageContext';

function accountNumber(raw) {
  return String(raw).trim().replace(/^(\d{3})(\d{3})(\d{3})$/, '$1 $2 $3');
}

function BakongMark() {
  return (
    <svg className="khqr-mark" aria-hidden="true" viewBox="0 0 40 40">
      <circle cx="20" cy="20" r="19" fill="#e01b22" stroke="white" strokeWidth="2" />
      <g stroke="white" strokeWidth="1.35" strokeLinejoin="round" fill="none">
        <path d="M20 8 24 11H29V16L32 20 29 24V29H24L20 32 16 29H11V24L8 20 11 16V11H16Z" />
        <path d="M25 17 23 15H17L15 17V23L17 25H23L25 23M19 20H25" />
      </g>
    </svg>
  );
}

function BankName({ bank, aba }) {
  return aba ? <b>ABA<i aria-hidden="true" /> BANK</b> : <b>{bank || 'Bakong KHQR'}</b>;
}

export default function KhqrCard({ payment, amount }) {
  const { t } = useTranslation();
  const currency = payment.currency.toUpperCase();
  const accounts = payment.accounts || { [currency]: payment.account_number };
  const aba = /^ABA\b/i.test(payment.acquiring_bank || '');

  return (
    <section className="khqr-art" aria-label={t('khqr.scan')}>
      <div className="khqr-brand">
        <BankName bank={payment.acquiring_bank} aba={aba} />
        {aba && <small>
          <svg viewBox="0 0 24 20" aria-hidden="true" fill="#ed1728">
            <path d="M1 5h7V2h4v16H8v-3H1zM14 1h3v4h6v10h-6v3h-3z" />
          </svg>
          National Bank of Canada Group
        </small>}
      </div>
      <div className="khqr-slip">
        <div className="khqr-band" aria-label="KHQR">
          <svg viewBox="0 0 94 25" fill="none" stroke="currentColor" strokeWidth="3.2" aria-hidden="true">
            <path d="M3 2v21M4 13 18 2M8 10l11 13M25 2v21M25 12h15M40 2v21M66 22H51q-3 0-3-3V6q0-3 3-3h12q3 0 3 3v13M57 13l11 10M74 23V7q0-4 4-4h8a5 5 0 0 1 0 10h-4l10 10" />
          </svg>
        </div>
        <div className="khqr-ticket">
          <div className="khqr-merchant">
            <div className="khqr-avatar"><UserRound aria-hidden="true" fill="currentColor" /></div>
            <strong>{payment.merchant_name}</strong>
            <b>{amount}</b>
          </div>
          <div className="khqr-code">
            <QRCodeSVG value={payment.qr_string} size={416} level="M" marginSize={4}
                       title={t('khqr.scan')} bgColor="#fff" fgColor="#000" />
            <BakongMark />
          </div>
        </div>
        {Object.values(accounts).some(Boolean) && (
          <dl className="khqr-accounts">
            {['KHR', 'USD'].map(code => accounts[code] && (
              <div key={code} className={code === currency ? 'is-active' : ''} aria-current={code === currency}>
                <dt><span aria-hidden="true">{code === 'USD' ? '$' : '៛'}</span>{t('khqr.account', { code })}</dt>
                <dd>{code === currency && <Check size={16} aria-hidden="true" />}{accountNumber(accounts[code])}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      <div className="khqr-bank" aria-hidden="true">
        <BankName bank={payment.acquiring_bank} aba={aba} />
      </div>
    </section>
  );
}
