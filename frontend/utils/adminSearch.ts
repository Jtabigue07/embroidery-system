import type { Design } from '../services/designService';
import type { ManagedUser } from '../services/userService';

const matchesQuery = (
  values: (string | number | null | undefined)[],
  query: string
) =>
  values.some((value) =>
    String(value ?? '')
      .toLowerCase()
      .includes(query)
  );

export const filterDesigns = (designs: Design[], query: string): Design[] => {
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) return designs;

  return designs.filter((design) =>
    matchesQuery(
      [
        design.title,
        design.notes,
        design.stitchCount,
        design.width,
        design.height,
        ...design.colorGuide.flatMap((color) => [
          color.colorName,
          color.code,
          color.hexCode,
        ]),
      ],
      normalizedQuery
    )
  );
};

export const filterUsers = (
  users: ManagedUser[],
  query: string
): ManagedUser[] => {
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) return users;

  return users.filter((user) =>
    matchesQuery(
      [
        user.email,
        user.role,
        user.isActive ? 'active' : 'inactive',
      ],
      normalizedQuery
    )
  );
};
