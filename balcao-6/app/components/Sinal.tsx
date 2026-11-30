import { lugaresLivres, temLugar, totalDeLugares } from "@/lib/balcao";

/** O vermelho só aparece aqui quando o balcão está no último lugar. */
export function Sinal() {
  if (!temLugar) {
    return <span className="sinal sinal--cheio">balcão cheio hoje</span>;
  }
  if (lugaresLivres <= 2) {
    return (
      <span className="sinal sinal--ultimo">
        {lugaresLivres === 1 ? "último lugar" : `últimos ${lugaresLivres} lugares`}
      </span>
    );
  }
  return <span className="sinal sinal--livre">{lugaresLivres} de {totalDeLugares} livres</span>;
}
