/** RespuestaTexto: muestra el texto del asistente con negritas, listas y tablas. */

import { memo } from "react";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

const COMPONENTES: Components = {
  p: ({ children }) => <p className="whitespace-pre-line">{children}</p>,
  ul: ({ children }) => (
    <ul className="list-disc space-y-1 pl-5 marker:text-ink-faint">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="list-decimal space-y-1 pl-5 marker:text-ink-soft">{children}</ol>
  ),
  h1: ({ children }) => <h3 className="font-semibold">{children}</h3>,
  h2: ({ children }) => <h3 className="font-semibold">{children}</h3>,
  h3: ({ children }) => <h3 className="font-semibold">{children}</h3>,
  strong: ({ children }) => <strong className="font-semibold text-ink">{children}</strong>,
  blockquote: ({ children }) => (
    <blockquote className="space-y-2 rounded-xl bg-paper px-3.5 py-3">{children}</blockquote>
  ),
  pre: ({ children }) => (
    <pre className="whitespace-pre-wrap rounded-xl bg-paper px-3.5 py-3 font-sans">{children}</pre>
  ),
  code: ({ children }) => <code className="font-sans">{children}</code>,
  hr: () => <hr className="border-line" />,
  table: ({ children }) => (
    <div className="overflow-x-auto rounded-xl border border-line">
      <table className="w-full text-left text-[13px] tabular-nums">{children}</table>
    </div>
  ),
  thead: ({ children }) => <thead className="bg-paper text-xs text-ink-soft">{children}</thead>,
  th: ({ children, style }) => (
    <th style={style} className="px-3 py-2 font-medium">
      {children}
    </th>
  ),
  td: ({ children, style }) => (
    <td
      style={style}
      // Las cifras van a la derecha: "S/ 380.00" no debe partirse en dos líneas.
      className={`border-t border-line px-3 py-2 align-top ${style?.textAlign === "right" ? "whitespace-nowrap" : ""}`}
    >
      {children}
    </td>
  ),
};

export const RespuestaTexto = memo(function RespuestaTexto({ texto }: { texto: string }) {
  return (
    <div className="space-y-2.5 break-words text-sm leading-relaxed">
      {/* Sin enlaces ni imágenes: el asistente solo habla del negocio. */}
      <Markdown
        remarkPlugins={[remarkGfm]}
        components={COMPONENTES}
        disallowedElements={["img", "a"]}
        unwrapDisallowed
      >
        {texto}
      </Markdown>
    </div>
  );
});
