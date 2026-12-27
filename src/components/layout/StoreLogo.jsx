import { useId } from 'react';
import { Link } from 'react-router-dom';

export default function StoreLogo({ onClick }) {
  const gradient = useId();
  return (
    <Link to="/" onClick={onClick} className="store-logo" aria-label="Élixir Botanique - Clinical Skincare">
      <svg viewBox="0 0 55 51" aria-hidden="true">
        <defs>
          <linearGradient id={gradient} x2="0.8" y2="1">
            <stop stopColor="#a2ce56" /><stop offset="1" stopColor="#267422" />
          </linearGradient>
        </defs>
        <path fill={`url(#${gradient})`} d="M23 48C18 21 35 14 53 3 46 19 48 34 25 43L43 16Q27 33 23 48M1 24Q22 24 21 45L9 32 19 46Q6 43 1 24M15 13Q12 4 23 2Q25 11 18 13L20 7Z" />
        <path d="M16 10Q24 20 23 49" stroke="#518d37" fill="none" />
      </svg>
      <div>ÉLIXIR BOTANIQUE<small>CLINICAL SKINCARE</small></div>
    </Link>
  );
}
