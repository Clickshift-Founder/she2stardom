export function Flash({ sp }: { sp: { msg?: string; err?: string } }) {
  if (sp.err) return <p role="alert" className="alert-bad mb-5">{sp.err}</p>;
  if (sp.msg) return <p role="status" className="alert-ok mb-5">{sp.msg}</p>;
  return null;
}
