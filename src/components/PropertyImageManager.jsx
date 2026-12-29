import React, { useEffect, useRef, useState } from "react";
import {
  UploadCloud, Star, ChevronLeft, ChevronRight, Trash2, RefreshCw, GripVertical,
} from "lucide-react";
import toast from "react-hot-toast";

export const MAX_IMAGES = 5;
export const MAX_IMAGE_SIZE_MB = 5;
const MAX_IMAGE_BYTES = MAX_IMAGE_SIZE_MB * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

const makeId = () => `img_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

export function validateImageFile(file) {
  if (!file) return "No file selected.";
  if (!ALLOWED_TYPES.includes(file.type)) {
    return `"${file.name}" is not a supported format. Use JPG, PNG, or WebP.`;
  }
  if (file.size > MAX_IMAGE_BYTES) {
    const mb = (file.size / (1024 * 1024)).toFixed(1);
    return `"${file.name}" is ${mb} MB. Max allowed size is ${MAX_IMAGE_SIZE_MB} MB.`;
  }
  return null;
}

/**
 * Controlled image manager for AddRoom & EditRoom.
 * items: Array<{ id: string, kind: "existing", url: string } | { id: string, kind: "new", file: File, previewUrl: string }>
 * Index 0 is always the primary/cover image.
 */
export default function PropertyImageManager({ items, onChange, max = MAX_IMAGES }) {
  const [dragIndex, setDragIndex] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);
  const replaceInputRef = useRef(null);
  const replaceTargetIdRef = useRef(null);
  const createdUrlsRef = useRef(new Set());

  useEffect(() => {
    const urls = createdUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  const toNewItem = (file) => {
    const previewUrl = URL.createObjectURL(file);
    createdUrlsRef.current.add(previewUrl);
    return { id: makeId(), kind: "new", file, previewUrl };
  };

  const revokeIfOwned = (item) => {
    if (item?.kind === "new" && item.previewUrl && createdUrlsRef.current.has(item.previewUrl)) {
      URL.revokeObjectURL(item.previewUrl);
      createdUrlsRef.current.delete(item.previewUrl);
    }
  };

  const handleAddFiles = (e) => {
    const selected = Array.from(e.target.files || []);
    e.target.value = "";
    if (!selected.length) return;

    const remaining = max - items.length;
    if (remaining <= 0) {
      toast.error(`Maximum ${max} images allowed.`);
      return;
    }

    const valid = [];
    for (const file of selected) {
      const err = validateImageFile(file);
      if (err) {
        toast.error(err);
        continue;
      }
      if (valid.length >= remaining) {
        toast.error(`Only ${remaining} more image${remaining === 1 ? "" : "s"} can be added (max ${max}).`);
        break;
      }
      valid.push(toNewItem(file));
    }
    if (valid.length) onChange([...items, ...valid]);
  };

  const triggerReplace = (id) => {
    replaceTargetIdRef.current = id;
    replaceInputRef.current?.click();
  };

  const handleReplaceFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    const targetId = replaceTargetIdRef.current;
    replaceTargetIdRef.current = null;
    if (!file || !targetId) return;

    const err = validateImageFile(file);
    if (err) {
      toast.error(err);
      return;
    }

    onChange(
      items.map((item) => {
        if (item.id !== targetId) return item;
        revokeIfOwned(item);
        return toNewItem(file);
      })
    );
    toast.success("Image replaced");
  };

  const removeItem = (index) => {
    const target = items[index];
    revokeIfOwned(target);
    onChange(items.filter((_, i) => i !== index));
  };

  const setAsCover = (index) => {
    if (index <= 0 || index >= items.length) return;
    const next = [...items];
    const [picked] = next.splice(index, 1);
    next.unshift(picked);
    onChange(next);
    toast.success("Cover image updated");
  };

  const moveItem = (from, to) => {
    if (from === to || to < 0 || to >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="label !mb-0">
          Property Images ({items.length}/{max})
        </label>
        <span className="text-xs text-slate-500">
          JPG, PNG, or WebP · max {MAX_IMAGE_SIZE_MB} MB each · drag or use arrows to reorder
        </span>
      </div>

      {items.length < max && (
        <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-slate-200 rounded-xl p-6 cursor-pointer hover:border-slate-400 hover:bg-slate-50 transition">
          <UploadCloud size={26} className="text-accent" />
          <span className="text-sm font-semibold text-slate-700">Click to add photos</span>
          <span className="text-xs text-slate-400">
            {max - items.length} slot{max - items.length === 1 ? "" : "s"} remaining · first image is the cover photo
          </span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={handleAddFiles}
            className="hidden"
          />
        </label>
      )}

      <input
        ref={replaceInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleReplaceFile}
        className="hidden"
      />

      {items.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {items.map((item, i) => {
            const src = item.kind === "existing" ? item.url : item.previewUrl;
            const isCover = i === 0;
            const isOver = dragOverIndex === i && dragIndex !== i;

            return (
              <div
                key={item.id}
                draggable
                onDragStart={() => setDragIndex(i)}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverIndex(i);
                }}
                onDragLeave={() => setDragOverIndex(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragIndex !== null && dragIndex !== i) moveItem(dragIndex, i);
                  setDragIndex(null);
                  setDragOverIndex(null);
                }}
                onDragEnd={() => {
                  setDragIndex(null);
                  setDragOverIndex(null);
                }}
                className={`rounded-xl overflow-hidden border bg-white transition ${
                  isCover
                    ? "border-accent ring-2 ring-accent/20"
                    : isOver
                      ? "border-dashed border-accent bg-blue-50/40"
                      : "border-slate-200"
                }`}
              >
                <div className="relative h-28 bg-slate-100">
                  <img src={src} alt={`property-${i + 1}`} className="w-full h-full object-cover" />
                  <div className="absolute top-1.5 left-1.5 flex items-center gap-1">
                    {isCover ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-ink text-white text-[10px] font-bold shadow">
                        <Star size={10} className="fill-amber-400 text-amber-400" /> Cover
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-white/90 text-slate-700 text-[10px] font-bold shadow">
                        <GripVertical size={10} /> #{i + 1}
                      </span>
                    )}
                  </div>
                  {item.kind === "new" && (
                    <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold shadow">
                      New
                    </span>
                  )}
                </div>

                <div className="p-2 flex items-center justify-between gap-1 bg-slate-50 border-t border-slate-100">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveItem(i, i - 1)}
                      disabled={i === 0}
                      title="Move left"
                      className="p-1 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-ink disabled:opacity-30"
                    >
                      <ChevronLeft size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveItem(i, i + 1)}
                      disabled={i === items.length - 1}
                      title="Move right"
                      className="p-1 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-ink disabled:opacity-30"
                    >
                      <ChevronRight size={13} />
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    {!isCover && (
                      <button
                        type="button"
                        onClick={() => setAsCover(i)}
                        title="Set as cover image"
                        className="p-1 rounded-lg border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100"
                      >
                        <Star size={13} />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => triggerReplace(item.id)}
                      title="Replace image"
                      className="p-1 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-accent"
                    >
                      <RefreshCw size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(i)}
                      title="Remove image"
                      className="p-1 rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
