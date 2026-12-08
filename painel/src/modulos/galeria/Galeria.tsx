import { ALBUNS_E_FOTOS } from "../registro";
import { TelaRecurso } from "../recursos/TelaRecurso";
import { EnvioMultiplo } from "./EnvioMultiplo";

export function Galeria() {
  return (
    <div className="space-y-6">
      <TelaRecurso titulo="Galeria" configs={ALBUNS_E_FOTOS} />
      <EnvioMultiplo />
    </div>
  );
}
