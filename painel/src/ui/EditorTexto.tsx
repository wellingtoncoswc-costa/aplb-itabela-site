import Image from "@tiptap/extension-image";
import { type Editor, EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { enviarMidia, urlDaMidia } from "../api/midias";
import { redimensionarImagem } from "../util/redimensionar";
import { Botao } from "./Botao";
import { Campo } from "./Campo";
import { Modal } from "./Modal";

type Props = {
  rotulo: string;
  /** HTML atual (o mesmo formato que o site publica). */
  valor: string;
  aoMudar: (html: string) => void;
  ajuda?: string | undefined;
  erro?: string | undefined;
};

function Ferramenta({
  ativo,
  titulo,
  aoClicar,
  children,
}: {
  ativo?: boolean;
  titulo: string;
  aoClicar: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={titulo}
      aria-label={titulo}
      aria-pressed={ativo ?? false}
      onMouseDown={(e) => e.preventDefault()} // mantém a seleção do texto no editor
      onClick={aoClicar}
      className={`min-w-9 rounded px-2 py-1.5 text-sm font-semibold transition-colors ${
        ativo ? "bg-grafite text-white" : "hover:bg-linha"
      }`}
    >
      {children}
    </button>
  );
}

/**
 * Editor de texto simples: negrito, itálico, títulos, listas, citação, link e imagem.
 * Colar de Word ou de páginas da internet entra só como texto, sem a formatação de fora.
 */
export function EditorTexto({ rotulo, valor, aoMudar, ajuda, erro }: Props) {
  const id = useId();
  const referencia = useRef<Editor | null>(null);
  const entradaImagem = useRef<HTMLInputElement>(null);
  const [janela, setJanela] = useState<"link" | "imagem" | null>(null);
  const [endereco, setEndereco] = useState("");
  const [descricao, setDescricao] = useState("");
  const [arquivo, setArquivo] = useState<{ chave: string } | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [erroImagem, setErroImagem] = useState<string | null>(null);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: { openOnClick: false, autolink: true },
        code: false,
        codeBlock: false,
        strike: false,
        horizontalRule: false,
      }),
      Image,
    ],
    content: valor,
    editorProps: {
      attributes: {
        id,
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": rotulo,
        class: "texto-rico min-h-48 px-4 py-3 outline-none",
      },
      handlePaste: (_view, evento) => {
        const texto = evento.clipboardData?.getData("text/plain") ?? "";
        const linhas = texto.split(/\r?\n/);
        if (linhas.length <= 1) {
          if (texto) referencia.current?.commands.insertContent({ type: "text", text: texto });
        } else {
          referencia.current?.commands.insertContent(
            linhas.map((l) => ({
              type: "paragraph",
              content: l ? [{ type: "text", text: l }] : [],
            })),
          );
        }
        return true; // nunca deixa entrar a formatação do que foi copiado
      },
    },
    onUpdate: ({ editor: e }) => aoMudar(e.isEmpty ? "" : e.getHTML()),
  });
  referencia.current = editor;

  // Quando o valor muda por fora (descartar rascunho, recarregar), o editor acompanha.
  useEffect(() => {
    if (editor && valor !== (editor.isEmpty ? "" : editor.getHTML())) {
      editor.commands.setContent(valor, { emitUpdate: false });
    }
  }, [editor, valor]);

  if (!editor) return null;

  const fechar = () => {
    setJanela(null);
    setEndereco("");
    setDescricao("");
    setArquivo(null);
    setErroImagem(null);
  };

  const aplicarLink = () => {
    const url = endereco.trim();
    if (url === "") editor.chain().focus().extendMarkRange("link").unsetLink().run();
    else editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
    fechar();
  };

  const escolherImagem = async (f: File) => {
    setErroImagem(null);
    setEnviando(true);
    try {
      const blob = await redimensionarImagem(f);
      const midia = await enviarMidia(
        new File([blob], f.name.replace(/\.[^.]+$/, "") + ".webp", { type: blob.type }),
      );
      setArquivo({ chave: urlDaMidia(midia) });
    } catch (e) {
      setErroImagem(e instanceof Error ? e.message : "Não foi possível enviar a foto.");
    } finally {
      setEnviando(false);
    }
  };

  const inserirImagem = () => {
    if (!arquivo) return;
    editor.chain().focus().setImage({ src: arquivo.chave, alt: descricao.trim() }).run();
    fechar();
  };

  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block font-semibold">
        {rotulo}
      </label>
      <div className="overflow-hidden rounded-md border border-linha bg-white focus-within:border-grafite-2">
        <div
          role="toolbar"
          aria-label={`Formatação de ${rotulo}`}
          className="flex flex-wrap gap-1 border-b border-linha bg-papel p-1"
        >
          <Ferramenta
            titulo="Negrito"
            ativo={editor.isActive("bold")}
            aoClicar={() => editor.chain().focus().toggleBold().run()}
          >
            <b>N</b>
          </Ferramenta>
          <Ferramenta
            titulo="Itálico"
            ativo={editor.isActive("italic")}
            aoClicar={() => editor.chain().focus().toggleItalic().run()}
          >
            <i>I</i>
          </Ferramenta>
          <Ferramenta
            titulo="Título de seção"
            ativo={editor.isActive("heading", { level: 2 })}
            aoClicar={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          >
            Título
          </Ferramenta>
          <Ferramenta
            titulo="Subtítulo de seção"
            ativo={editor.isActive("heading", { level: 3 })}
            aoClicar={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          >
            Subtítulo
          </Ferramenta>
          <Ferramenta
            titulo="Lista com marcadores"
            ativo={editor.isActive("bulletList")}
            aoClicar={() => editor.chain().focus().toggleBulletList().run()}
          >
            • Lista
          </Ferramenta>
          <Ferramenta
            titulo="Lista numerada"
            ativo={editor.isActive("orderedList")}
            aoClicar={() => editor.chain().focus().toggleOrderedList().run()}
          >
            1. Lista
          </Ferramenta>
          <Ferramenta
            titulo="Citação"
            ativo={editor.isActive("blockquote")}
            aoClicar={() => editor.chain().focus().toggleBlockquote().run()}
          >
            “ ”
          </Ferramenta>
          <Ferramenta
            titulo="Link"
            ativo={editor.isActive("link")}
            aoClicar={() => {
              setEndereco((editor.getAttributes("link")["href"] as string | undefined) ?? "");
              setJanela("link");
            }}
          >
            Link
          </Ferramenta>
          <Ferramenta titulo="Imagem" aoClicar={() => setJanela("imagem")}>
            Imagem
          </Ferramenta>
        </div>
        <EditorContent editor={editor} />
      </div>
      {ajuda && <p className="text-sm text-suave">{ajuda}</p>}
      {erro && <p className="text-sm font-medium text-vermelho">{erro}</p>}

      <Modal
        aberto={janela === "link"}
        titulo="Colocar um link"
        onFechar={fechar}
        rodape={
          <>
            <Botao variante="fantasma" onClick={fechar}>
              Cancelar
            </Botao>
            <Botao onClick={aplicarLink}>
              {endereco.trim() === "" ? "Tirar o link" : "Colocar o link"}
            </Botao>
          </>
        }
      >
        <Campo
          rotulo="Endereço do link"
          type="url"
          placeholder="https://"
          value={endereco}
          onChange={(e) => setEndereco(e.target.value)}
          ajuda="Selecione antes o texto que vai virar link. Deixe vazio para tirar o link."
        />
      </Modal>

      <Modal
        aberto={janela === "imagem"}
        titulo="Colocar uma foto no texto"
        onFechar={fechar}
        rodape={
          <>
            <Botao variante="fantasma" onClick={fechar}>
              Cancelar
            </Botao>
            <Botao onClick={inserirImagem} disabled={!arquivo}>
              Colocar a foto
            </Botao>
          </>
        }
      >
        <input
          ref={entradaImagem}
          type="file"
          hidden
          accept="image/jpeg,image/png,image/webp"
          aria-label="Arquivo da foto"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void escolherImagem(f);
            e.target.value = "";
          }}
        />
        <Botao
          variante="secundario"
          carregando={enviando}
          onClick={() => entradaImagem.current?.click()}
        >
          {arquivo ? "Escolher outra foto" : "Escolher foto"}
        </Botao>
        {arquivo && <img src={arquivo.chave} alt="" className="max-h-40 rounded" />}
        {erroImagem && <p className="text-sm font-medium text-vermelho">{erroImagem}</p>}
        <Campo
          rotulo="Descreva a foto"
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          ajuda="Ajuda quem usa leitor de tela e aparece se a foto não carregar."
        />
      </Modal>
    </div>
  );
}
