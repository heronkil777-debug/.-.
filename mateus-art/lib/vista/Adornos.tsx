/* Enfeites do visual B (colagem). São SVGs leves, sem imagem externa:
   coração, margarida, laço, estrela e o "brilho" de 4 pontas. */

type Props = { className?: string; tamanho?: number };

export function Coracao({ className = "", tamanho = 16 }: Props) {
  return (
    <svg className={className} width={tamanho} height={tamanho} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 20.5c-.4 0-.8-.15-1.1-.43C6.4 16.2 3 13.2 3 9.6 3 6.9 5.1 4.8 7.8 4.8c1.5 0 3 .7 4.2 1.9 1.2-1.2 2.7-1.9 4.2-1.9 2.7 0 4.8 2.1 4.8 4.8 0 3.6-3.4 6.6-7.9 10.5-.3.27-.7.43-1.1.43Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function Margarida({ className = "", tamanho = 22 }: Props) {
  return (
    <svg className={className} width={tamanho} height={tamanho} viewBox="0 0 24 24" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <ellipse key={a} cx="12" cy="6.6" rx="2.5" ry="3.9" transform={`rotate(${a} 12 12)`} />
        ))}
        <circle cx="12" cy="12" r="2.1" strokeDasharray="1 1.6" />
      </g>
    </svg>
  );
}

export function Laco({ className = "", tamanho = 40 }: Props) {
  return (
    <svg className={className} width={tamanho} height={tamanho * 0.55} viewBox="0 0 40 22" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 7c-2.6-3.4-6-4.6-9.4-4.2C7.4 3.2 5 5.2 5 7.6c0 2.6 2.7 4.4 6.3 4.4 3.2 0 6-1.6 8.7-5Z" />
        <path d="M20 7c2.6-3.4 6-4.6 9.4-4.2 3.2.4 5.6 2.4 5.6 4.8 0 2.6-2.7 4.4-6.3 4.4-3.2 0-6-1.6-8.7-5Z" />
        <path d="M20 7.4v2.2" />
        <path d="M18.6 9.6 15 20M21.4 9.6 25 20" />
      </g>
    </svg>
  );
}

export function Estrela({ className = "", tamanho = 14 }: Props) {
  return (
    <svg className={className} width={tamanho} height={tamanho} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 1.6c.9 5.3 4.1 8.5 9.4 9.4-5.3.9-8.5 4.1-9.4 9.4-.9-5.3-4.1-8.5-9.4-9.4 5.3-.9 8.5-4.1 9.4-9.4Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function Brilho({ className = "", tamanho = 18 }: Props) {
  return (
    <svg className={className} width={tamanho} height={tamanho} viewBox="0 0 24 24" aria-hidden="true">
      <g fill="currentColor">
        <path d="M12 2c.5 4.6 1.4 5.5 6 6-4.6.5-5.5 1.4-6 6-.5-4.6-1.4-5.5-6-6 4.6-.5 5.5-1.4 6-6Z" />
        <path d="M18.6 14.4c.3 2.3.7 2.7 3 3-2.3.3-2.7.7-3 3-.3-2.3-.7-2.7-3-3 2.3-.3 2.7-.7 3-3Z" opacity=".75" />
      </g>
    </svg>
  );
}
