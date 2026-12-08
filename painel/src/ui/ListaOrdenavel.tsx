import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { ReactNode } from "react";

type Item = { id: number };

type Props<T extends Item> = {
  itens: T[];
  /** Recebe a nova ordem (lista de ids) quando a pessoa solta um item. */
  aoReordenar: (ids: number[]) => void;
  rotuloDe: (item: T) => string;
  /** `alca` é o botão de arrastar; o item decide onde colocá-lo. */
  renderItem: (item: T, alca: ReactNode) => ReactNode;
};

const textos = {
  screenReaderInstructions: {
    draggable:
      "Para mudar a ordem, aperte espaço, use as setas para cima e para baixo e aperte espaço de novo para soltar. Esc cancela.",
  },
  announcements: {
    onDragStart: ({ active }: { active: { id: string | number } }) => `Item ${active.id} pego.`,
    onDragOver: ({ over }: { over: { id: string | number } | null }) =>
      over ? `Passando por cima do item ${over.id}.` : "Fora da lista.",
    onDragEnd: ({ over }: { over: { id: string | number } | null }) =>
      over ? `Item solto na posição do item ${over.id}.` : "Item solto no lugar de origem.",
    onDragCancel: () => "Movimento cancelado.",
  },
};

function Linha<T extends Item>({
  item,
  rotulo,
  renderItem,
}: {
  item: T;
  rotulo: string;
  renderItem: Props<T>["renderItem"];
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });
  const alca = (
    <button
      ref={setActivatorNodeRef}
      type="button"
      aria-label={`Arrastar para mudar a ordem: ${rotulo}`}
      className="cursor-grab touch-none rounded p-2 text-suave hover:bg-linha active:cursor-grabbing"
      {...attributes}
      {...listeners}
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden="true">
        <circle cx="9" cy="6" r="1.6" />
        <circle cx="15" cy="6" r="1.6" />
        <circle cx="9" cy="12" r="1.6" />
        <circle cx="15" cy="12" r="1.6" />
        <circle cx="9" cy="18" r="1.6" />
        <circle cx="15" cy="18" r="1.6" />
      </svg>
    </button>
  );
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={isDragging ? "relative z-10 opacity-80 shadow-lg" : ""}
    >
      {renderItem(item, alca)}
    </li>
  );
}

/** Lista em que cada item se arrasta (mouse, dedo ou teclado) para mudar a ordem. */
export function ListaOrdenavel<T extends Item>({
  itens,
  aoReordenar,
  rotuloDe,
  renderItem,
}: Props<T>) {
  const sensores = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const aoSoltar = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const ids = itens.map((i) => i.id);
    aoReordenar(arrayMove(ids, ids.indexOf(Number(active.id)), ids.indexOf(Number(over.id))));
  };

  return (
    <DndContext
      sensors={sensores}
      collisionDetection={closestCenter}
      onDragEnd={aoSoltar}
      accessibility={textos}
    >
      <SortableContext items={itens.map((i) => i.id)} strategy={verticalListSortingStrategy}>
        <ul className="space-y-2">
          {itens.map((item) => (
            <Linha key={item.id} item={item} rotulo={rotuloDe(item)} renderItem={renderItem} />
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}
