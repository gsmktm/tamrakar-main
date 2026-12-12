import { Link } from "react-router-dom";

export function BrandLogo() {
  return (
    <Link to="/" className="market-brand" aria-label="Tamrakar Complex home">
      <svg viewBox="0 0 46 44" fill="none" aria-hidden="true">
        <path d="M4 5 36 2 44 7 12 10Z" fill="#FF681D" />
        <path
          d="M3 8 11 12 20 11 20 38 25 42 25 10 42 8 35 13 29 14 29 35 23 42 16 37 16 14 7 15 2 12Z"
          fill="#FF681D"
        />
        <path d="m19 12 4-1v26l-4-3Z" fill="#FF9B56" />
      </svg>
      <span>
        <strong>TAMRAKAR</strong>
        <small>COMPLEX</small>
      </span>
    </Link>
  );
}
