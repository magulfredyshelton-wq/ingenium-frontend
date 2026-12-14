/**
 * Símbolo do Ingenium (o "i" com a asa), redesenhado em vector a partir do logótipo original (mesmas proporções e cores).
 * É SVG dentro do código: não depende de ficheiros de imagem e fica nítido em qualquer tamanho.
 *  - tone "color": "i" azul-escuro (fundos claros)
 *  - tone "light": "i" branco (fundos escuros)
 */
const I_PATH =
  "M23.3 263.3C20.4 263.0 21.2 260.7 24.7 259.4C31.3 256.9 35.7 251.6 37.7 243.8C38.6 240.1 38.5 105.9 37.5 101.9C35.8 94.5 32.0 89.9 24.6 86.4C22.2 85.2 21.8 84.8 21.8 83.6C21.8 82.1 20.0 82.2 59.2 82.2C78.8 82.3 95.0 82.4 95.3 82.5C97.3 83.2 96.7 84.4 93.9 85.7C84.3 90.3 80.5 96.7 80.0 109.2C79.7 116.5 80.0 239.1 80.3 241.8C81.2 250.2 85.1 255.5 93.1 259.3C97.3 261.2 97.6 262.7 94.0 263.1C92.6 263.3 24.8 263.4 23.3 263.3ZM82 33.5 A22.5 22.5 0 1 1 37 33.5 A22.5 22.5 0 1 1 82 33.5 Z";

const WING_PATH =
  "M113 130 C118 108 140 84 172 82 L205 81 C228 79 248 66 258 50 C261 46 263 51 262 58 C260 90 245 118 218 130 C212 133 205 133 200 133 L118 133 C114 133 112 132 113 130 Z M112 152 H208 C213 152 214 156 212 162 C207 177 198 188 182 188 H112 C108 188 106 186 106 182 V158 C106 154 108 152 112 152 Z M112 208 H174 C179 208 180 212 178 216 C174 228 166 238 154 238 H112 C108 238 106 236 106 232 V214 C106 210 108 208 112 208 Z";

export default function Logo({
  className = "size-10",
  tone = "color",
  title = "Ingenium",
}: {
  className?: string;
  tone?: "color" | "light";
  title?: string;
}) {
  return (
    <svg viewBox="10 10 260 260" className={className} role="img" aria-label={title}>
      <title>{title}</title>
      <path d={I_PATH} fill={tone === "light" ? "#FFFFFF" : "#121645"} />
      <path d={WING_PATH} fill="#6572D3" />
    </svg>
  );
}