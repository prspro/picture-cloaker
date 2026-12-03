import { useRef, useState, type ChangeEvent } from 'react';

/** Hidden file input + drag highlight state for DropZone. */
export function useDropZone(onFile: (file: File) => void) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isOver, setIsOver] = useState(false);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ''; // allow choosing the same file again
    if (file) onFile(file);
  };

  const openPicker = () => inputRef.current?.click();

  // Dropping itself is handled by the app root; these only drive the highlight.
  const dragHandlers = {
    onDragEnter: () => setIsOver(true),
    onDragLeave: () => setIsOver(false),
    onDrop: () => setIsOver(false),
  };

  return { inputRef, isOver, handleChange, openPicker, dragHandlers };
}
