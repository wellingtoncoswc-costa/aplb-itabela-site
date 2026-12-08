const CAMINHOS = {
  inicio: "M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10",
  noticias: "M4 5h13v14H6a2 2 0 0 1-2-2V5zM17 8h3v9a2 2 0 0 1-2 2M7 9h7M7 13h7",
  agenda: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  documentos: "M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6",
  galeria: "M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6M15 9h.01",
  diretoria:
    "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M17 11a2.5 2.5 0 1 0 0-5M17 14c2.5.3 4 2.5 4 5",
  paginas: "M5 4h14v16H5zM8 8h8M8 12h8M8 16h5",
  banners: "M3 6h18v9H3zM8 19h8M12 15v4",
  menu: "M4 7h16M4 12h16M4 17h16",
  duvidas:
    "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01",
  mensagens: "M3 6h18v12H3zM3 7l9 7 9-7",
  usuarios: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4.4 3.6-8 8-8s8 3.6 8 8",
  config: "M4 7h10M18 7h2M4 17h2M10 17h10M16 4v6M8 14v6",
  lixeira: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6",
  externo: "M14 4h6v6M20 4l-9 9M18 14v6H4V6h6",
  sair: "M10 4H4v16h6M16 8l4 4-4 4M20 12H9",
} as const;

export type NomeIcone = keyof typeof CAMINHOS;

/** Ícone decorativo: o texto ao lado é quem descreve a ação para leitores de tela. */
export function Icone({ nome, className = "size-5" }: { nome: NomeIcone; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d={CAMINHOS[nome]} />
    </svg>
  );
}
