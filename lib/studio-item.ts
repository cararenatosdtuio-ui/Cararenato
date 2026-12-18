const hex = (value: any, def: any) =>
  typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? value : def;
export function readItem(item: any) {
  if (
    item?.version !== 1 ||
    typeof item.name !== "string" ||
    !item.name.trim() ||
    item.name.length > 32 ||
    !Array.isArray(item.layers) ||
    !item.layers.length ||
    item.layers.length > 12
  )
    throw Error("잘못된 아이템 파일입니다.");
  const layers = item.layers.map(
    ({ anchor, shape, color, xyz, size, angle }: any) => {
      const vec = (v: any, min: number, max: number) =>
        Array.isArray(v) &&
        v.length === 3 &&
        v.every((n) => Number.isFinite(n) && n >= min && n <= max);
      if (
        !["head", "face", "back", "chest"].includes(anchor) ||
        !["box", "disc", "gem", "cone", "round"].includes(shape) ||
        !hex(color, null) ||
        !vec(xyz, -1.5, 1.5) ||
        !vec(size, 0.02, 2) ||
        !Number.isFinite(angle) ||
        Math.abs(angle) > 180
      )
        throw Error("아이템 부품의 크기와 위치를 확인하세요.");
      return { anchor, shape, color, xyz, size, angle };
    },
  );
  return { version: 1, name: item.name.trim(), layers };
}
