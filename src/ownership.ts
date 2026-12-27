export const busy =
  "Station busy. Finish the current game or ask staff to recover the reserved seat.";
export function ownership() {
  let current: string | undefined;
  return {
    claim(id: string) {
      if (!id || current) throw Error(busy);
      current = id;
    },
    matches(id: string) {
      return !!id && current === id;
    },
    drop(id: string) {
      if (!id || current !== id) return false;
      current = undefined;
      return true;
    },
  };
}
