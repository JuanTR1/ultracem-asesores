/** #20 El contenido de cada sección entra subiendo 14 px, como una losa que se coloca (D-39). */
export default function Plantilla({ children }: { children: React.ReactNode }) {
  return <div className="an-losa flex flex-col gap-3.5">{children}</div>;
}
