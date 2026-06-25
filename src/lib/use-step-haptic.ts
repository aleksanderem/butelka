import { useRef } from "react";

import { hapticSelection } from "@/lib/haptics";

/**
 * Zwraca callback do podpięcia pod Slider.onChange: odpala tyk haptyczny TYLKO gdy wartość
 * kroku faktycznie się zmieni (a nie przy każdym pikselu przeciągania). Ref unika podwójnych
 * tyknięć i nieaktualnego domknięcia.
 */
export function useStepHaptic(initial: number): (value: number) => void {
  const last = useRef(initial);
  return (value: number) => {
    if (value !== last.current) {
      last.current = value;
      hapticSelection();
    }
  };
}
