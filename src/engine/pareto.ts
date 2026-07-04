// Pareto front — generic dominance filter, maximising both axes.

export function paretoFront<T>(
  items: T[],
  x: (t: T) => number,
  y: (t: T) => number,
): T[] {
  return items.filter(candidate =>
    !items.some(
      other =>
        other !== candidate &&
        x(other) >= x(candidate) &&
        y(other) >= y(candidate) &&
        (x(other) > x(candidate) || y(other) > y(candidate)),
    ),
  );
}
