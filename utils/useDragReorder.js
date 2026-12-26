'use client';

import { useState } from 'react';

export function useDragReorder() {
  const [draggedId, setDraggedId] = useState(null);
  const [dragOverId, setDragOverId] = useState(null);

  const handleDragStart = (e, id) => {
    setDraggedId(id);
    e.dataTransfer.effectAllowed = 'move';
    try {
      e.dataTransfer.setData('text/plain', String(id));
    } catch {
      // Ignore browsers that disallow setData in restricted contexts
    }
  };

  const handleDragOver = (e, id) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (id !== draggedId && id !== dragOverId) {
      setDragOverId(id);
    }
  };

  const handleDragLeave = () => {
    setDragOverId(null);
  };

  const handleDragEnd = () => {
    setDraggedId(null);
    setDragOverId(null);
  };

  /**
   * Reorders `order` (sort order) only — never modifies `homeOrder`.
   * When reordering a filtered subset, numbers sequentially from the lowest
   * existing `order` in that subset (or 1).
   */
  const computeReorder = (visibleList, allList, sourceId, targetId) => {
    const fromIdx = visibleList.findIndex((item) => String(item._id) === String(sourceId));
    const toIdx = visibleList.findIndex((item) => String(item._id) === String(targetId));
    if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return null;

    const reorderedVisible = [...visibleList];
    const [moved] = reorderedVisible.splice(fromIdx, 1);
    reorderedVisible.splice(toIdx, 0, moved);

    const isFullList = visibleList.length === allList.length;
    if (isFullList) {
      const updates = [];
      const nextAll = reorderedVisible.map((item, idx) => {
        const nextOrder = idx + 1;
        if (item.order !== nextOrder) {
          updates.push({ id: item._id, order: nextOrder });
        }
        return { ...item, order: nextOrder };
      });
      return { nextAll, updates };
    }

    const baseOrder = Math.max(
      1,
      Math.min(
        ...visibleList.map((item, idx) =>
          typeof item.order === 'number' && item.order > 0 ? item.order : idx + 1
        )
      )
    );
    const visibleIds = new Set(visibleList.map((v) => String(v._id)));
    const newOrderMap = new Map();
    const updates = [];

    reorderedVisible.forEach((item, idx) => {
      const nextOrder = baseOrder + idx;
      newOrderMap.set(String(item._id), nextOrder);
      if (item.order !== nextOrder) {
        updates.push({ id: item._id, order: nextOrder });
      }
    });

    let visCursor = 0;
    const nextAll = allList.map((item) => {
      if (visibleIds.has(String(item._id))) {
        const nextItem = reorderedVisible[visCursor++];
        return { ...item, ...nextItem, order: newOrderMap.get(String(nextItem._id)) ?? nextItem.order };
      }
      return item;
    });

    return { nextAll, updates };
  };

  return {
    draggedId,
    dragOverId,
    handleDragStart,
    handleDragOver,
    handleDragLeave,
    handleDragEnd,
    computeReorder,
  };
}
