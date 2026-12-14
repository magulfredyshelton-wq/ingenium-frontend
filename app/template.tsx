/**
 * O Next volta a montar o template a cada navegação:
 * assim cada página entra com uma transição suave.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}