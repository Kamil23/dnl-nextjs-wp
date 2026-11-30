import Link from "next/link";
import { FormEvent, useEffect, useRef, useState } from "react";
import { DragDropContext, Draggable, Droppable, type DropResult } from "@hello-pangea/dnd";
import { type ListOp, type ShoppingItem } from "../../lib/shopping-list-ops";
import { newItemId } from "../../lib/shopping-list";
import { AllDoneBanner, CheckCircle, ItemText, TypingDots, useFlip } from "./item-visuals";

// Full-featured list editor ported from the old freshlist app, restyled
// after iOS Reminders: round checks, hairline rows, the input as the next
// row, checked items sink into "W koszyku" at the bottom (FLIP-animated),
// drag & drop reordering, a quiet progress bar and confetti when the whole
// list is in the basket. Used by both the local and the shared (live) list
// page - `dispatch` decides where ops go.
export default function ListEditor({
  items,
  dispatch,
  onTyping,
  typingActive = false,
}: {
  items: ShoppingItem[];
  dispatch: (op: ListOp) => void;
  onTyping?: (typing: boolean) => void;
  typingActive?: boolean;
}) {
  const unchecked = items.filter((i) => !i.checked);
  const checked = items.filter((i) => i.checked);
  const allDone = items.length > 0 && checked.length === items.length;

  const [toDelete, setToDelete] = useState<ShoppingItem | null>(null);

  const skipFlip = useRef(false);
  const listRef = useFlip<HTMLDivElement>(items, skipFlip);

  // Dragging covers the unchecked section only - checked items are done,
  // reordering them is pointless. The reorder op appends unlisted (checked)
  // ids at the end, preserving their order.
  function handleDragEnd(result: DropResult) {
    if (!result.destination || result.source.index === result.destination.index) return;
    // dnd already plays its own drop animation - don't double it with FLIP
    skipFlip.current = true;
    const next = [...unchecked];
    const [moved] = next.splice(result.source.index, 1);
    next.splice(result.destination.index, 0, moved);
    dispatch({ op: "reorder", ids: next.map((i) => i.id) });
  }

  return (
    <div ref={listRef} className={items.length ? "min-h-[320px]" : ""}>
      {allDone && <AllDoneBanner />}

      <DragDropContext onDragEnd={handleDragEnd}>
        <Droppable droppableId="shopping-list">
          {(provided) => (
            <ul ref={provided.innerRef} {...provided.droppableProps}>
              {unchecked.map((item, index) => (
                <Draggable draggableId={item.id} key={item.id} index={index}>
                  {(dragProvided, dragSnapshot) => (
                    <li
                      ref={dragProvided.innerRef}
                      {...dragProvided.draggableProps}
                      {...dragProvided.dragHandleProps}
                      data-flip-id={item.id}
                      className={`rounded-2xl cursor-grab active:cursor-grabbing ${
                        dragSnapshot.isDragging ? "bg-white shadow-lift" : ""
                      }`}
                    >
                      <ItemRow
                        item={item}
                        onToggle={() => dispatch({ op: "toggleItem", id: item.id, checked: !item.checked })}
                        onEdit={(title) => dispatch({ op: "updateItem", id: item.id, title })}
                        onDelete={() => setToDelete(item)}
                      />
                    </li>
                  )}
                </Draggable>
              ))}
              {provided.placeholder}
            </ul>
          )}
        </Droppable>
      </DragDropContext>

      {/* Notes-style: the input IS the next row of the list, always right
          below the last unchecked item - new items land where it points */}
      {typingActive && <TypingDots />}
      <AddInput
        onAdd={(title) => dispatch({ op: "addItems", items: [{ id: newItemId(), title }] })}
        onTyping={onTyping}
      />

      {checked.length > 0 && (
        <>
          <p className="mt-8 mb-1 text-[13px] font-medium text-gray-500">W koszyku · {checked.length}</p>
          <ul>
            {checked.map((item) => (
              <li key={item.id} data-flip-id={item.id} className="rounded-2xl">
                <ItemRow
                  item={item}
                  onToggle={() => dispatch({ op: "toggleItem", id: item.id, checked: false })}
                  onEdit={(title) => dispatch({ op: "updateItem", id: item.id, title })}
                  onDelete={() => setToDelete(item)}
                />
              </li>
            ))}
          </ul>
        </>
      )}

      {checked.length > 0 && !allDone && <ProgressBar total={items.length} checked={checked.length} />}
      {allDone && <Confetti />}

      {toDelete && (
        <ConfirmDeleteModal
          item={toDelete}
          onCancel={() => setToDelete(null)}
          onConfirm={() => {
            dispatch({ op: "removeItem", id: toDelete.id });
            setToDelete(null);
          }}
        />
      )}
    </div>
  );
}

function ItemRow({
  item,
  onToggle,
  onEdit,
  onDelete,
}: {
  item: ShoppingItem;
  onToggle: () => void;
  onEdit: (title: string) => void;
  onDelete: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(item.title);

  useEffect(() => setTitle(item.title), [item.title]);

  function confirmEdit() {
    const trimmed = title.trim();
    if (trimmed && trimmed !== item.title) onEdit(trimmed);
    else setTitle(item.title);
    setEditing(false);
  }

  return (
    <div className="group flex items-start gap-3 py-3 border-b border-gray-100">
      <label className="relative mt-[1px] cursor-pointer">
        <input
          type="checkbox"
          checked={item.checked}
          onChange={onToggle}
          className="peer sr-only"
          aria-label={item.checked ? `Odznacz ${item.title}` : `Odhacz ${item.title}`}
        />
        <CheckCircle
          checked={item.checked}
          className="peer-focus-visible:ring-2 peer-focus-visible:ring-brand-500 peer-focus-visible:ring-offset-2"
        />
      </label>
      {editing && !item.checked ? (
        <div className="flex-1 flex items-center gap-3">
          <input
            type="text"
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") confirmEdit();
              if (e.key === "Escape") {
                setTitle(item.title);
                setEditing(false);
              }
            }}
            onBlur={confirmEdit}
            className="flex-1 min-w-0 bg-transparent text-[17px] leading-snug text-gray-900 focus:outline-none"
          />
          <button onMouseDown={(e) => e.preventDefault()} onClick={confirmEdit} className="text-[15px] font-semibold text-brand-700">
            Gotowe
          </button>
        </div>
      ) : (
        <>
          <div
            className="flex-1 min-w-0"
            onClick={() => {
              if (!item.checked) setEditing(true);
            }}
          >
            <ItemText
              item={item}
              recipeLink={(children) =>
                item.recipe ? (
                  <Link href={item.recipe.uri} onClick={(e) => e.stopPropagation()} className="hover:text-gray-900 hover:underline underline-offset-2">
                    {children}
                  </Link>
                ) : (
                  children
                )
              }
            />
          </div>
          <button
            onClick={onDelete}
            aria-label={`Usuń ${item.title}`}
            className="w-7 h-7 -mr-1 shrink-0 inline-flex items-center justify-center rounded-full text-gray-300 hover:text-red-500 hover:bg-red-50 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </>
      )}
    </div>
  );
}

// The next row of the list: a "+" circle and a placeholder that invites
// typing right away
function AddInput({ onAdd, onTyping }: { onAdd: (title: string) => void; onTyping?: (typing: boolean) => void }) {
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  function submit(e: FormEvent) {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) return;
    onAdd(trimmed);
    setValue("");
    onTyping?.(false);
    inputRef.current?.focus();
  }

  return (
    <form onSubmit={submit} className="flex items-center gap-3 py-3 border-b border-gray-100">
      <span className="w-[22px] h-[22px] shrink-0 rounded-full bg-gray-100 text-gray-500 flex items-center justify-center" aria-hidden>
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <path d="M12 5v14M5 12h14" />
        </svg>
      </span>
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          if (e.target.value) onTyping?.(true);
        }}
        placeholder="Dodaj produkt"
        aria-label="Dodaj produkt"
        enterKeyHint="next"
        className="flex-1 min-w-0 bg-transparent text-[17px] text-gray-900 placeholder:text-gray-400 focus:outline-none"
      />
      {value.trim() && (
        <button type="submit" className="text-[15px] font-semibold text-brand-700 shrink-0">
          Dodaj
        </button>
      )}
    </form>
  );
}

// Quiet glass bar pinned to the bottom while shopping
function ProgressBar({ total, checked }: { total: number; checked: number }) {
  const pct = Math.round((checked / total) * 100);
  return (
    <div className="fixed bottom-0 inset-x-0 z-10 glass border-t border-black/5 px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] print:hidden">
      <div className="mx-auto max-w-xl">
        <div className="flex items-baseline justify-between text-[13px] mb-2">
          <span className="text-gray-600">
            W koszyku <span className="font-semibold text-gray-900 tabular-nums">{checked} z {total}</span>
          </span>
          <span className="font-semibold text-gray-900 tabular-nums">{pct}%</span>
        </div>
        <div className="h-1 w-full rounded-full bg-gray-200 overflow-hidden">
          <div style={{ width: `${pct}%` }} className="h-full rounded-full bg-brand-600 transition-[width] duration-500 ease-apple" />
        </div>
      </div>
    </div>
  );
}

// Lightweight CSS confetti burst when the whole list is checked off
function Confetti() {
  const pieces = Array.from({ length: 40 });
  const colors = ["#EC6A1E", "#FB8B46", "#FFD3B3", "#34d399", "#1D1D1F"];
  return (
    <div className="pointer-events-none fixed inset-0 z-30 overflow-hidden print:hidden" aria-hidden>
      {pieces.map((_, i) => (
        <span
          key={i}
          className="confetti-piece"
          style={{
            left: `${(i * 97) % 100}%`,
            backgroundColor: colors[i % colors.length],
            animationDelay: `${(i % 10) * 0.12}s`,
            animationDuration: `${2 + ((i * 31) % 10) / 6}s`,
          }}
        />
      ))}
      <style jsx>{`
        .confetti-piece {
          position: absolute;
          top: -12px;
          width: 8px;
          height: 12px;
          border-radius: 2px;
          animation-name: dnl-confetti-fall;
          animation-timing-function: ease-in;
          animation-iteration-count: 1;
          animation-fill-mode: forwards;
        }
        @keyframes dnl-confetti-fall {
          0% {
            transform: translateY(0) rotate(0deg);
            opacity: 1;
          }
          100% {
            transform: translateY(105vh) rotate(540deg);
            opacity: 0.7;
          }
        }
      `}</style>
    </div>
  );
}

function ConfirmDeleteModal({
  item,
  onCancel,
  onConfirm,
}: {
  item: ShoppingItem;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="fixed inset-0 z-[60] bg-black/30 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in" onClick={onCancel}>
      <div
        className="bg-white rounded-[28px] shadow-lift p-6 max-w-sm w-full text-center animate-scale-in"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <p className="text-[19px] font-semibold tracking-[-0.02em] text-gray-900">Usunąć z listy?</p>
        <p className="mt-1 text-[15px] text-gray-500 break-words">„{item.title}”</p>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button onClick={onCancel} className="btn btn-secondary">
            Anuluj
          </button>
          <button onClick={onConfirm} className="btn bg-red-500 text-white hover:bg-red-600">
            Usuń
          </button>
        </div>
      </div>
    </div>
  );
}
